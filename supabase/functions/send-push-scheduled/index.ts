// Varredura por tempo dos alertas ZFORCE:
//  - Post próximo do horário (25–35 min antes)
//  - Post atrasado (>=15 min depois sem "Publicado")
//  - Evento próximo (55–65 min antes)
//  - Gravação de podcast próxima (55–65 min antes)
//  - Item do Dia a Dia pendente (às 20h no fuso BR)
//
// Usa colunas push_*_sent_at para não repetir. Chama send-web-push por usuário
// com prefKey — o send-web-push aplica a preferência do usuário.

import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { isAuthorizedCronCall, unauthorizedResponse } from "../_shared/cron-auth.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// America/Sao_Paulo (sem DST)
const TZ_OFFSET_MIN = -180;

function scheduledUtc(date: string, time: string | null): Date | null {
  if (!time) return null;
  const t = time.length === 5 ? `${time}:00` : time;
  const ms = Date.parse(`${date}T${t}Z`);
  if (Number.isNaN(ms)) return null;
  return new Date(ms - TZ_OFFSET_MIN * 60_000);
}

function nowInBrHour(): number {
  const now = new Date();
  const brMs = now.getTime() + TZ_OFFSET_MIN * 60_000;
  return new Date(brMs).getUTCHours();
}

function brDateStr(d = new Date()): string {
  const brMs = d.getTime() + TZ_OFFSET_MIN * 60_000;
  return new Date(brMs).toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!isAuthorizedCronCall(req)) return unauthorizedResponse(corsHeaders);

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);
  const now = new Date();
  const summary: Record<string, number> = {
    post_upcoming: 0, post_late: 0, event_upcoming: 0,
    recording_upcoming: 0, daily_pending: 0,
  };

  const dispatch = async (payload: Record<string, unknown>) => {
    await fetch(`${SUPABASE_URL}/functions/v1/send-web-push`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${SERVICE_ROLE}`,
      },
      body: JSON.stringify(payload),
    }).catch((e) => console.error("dispatch fail", e));
  };

  // helper: resolve owner text -> user_id
  const ownerCache = new Map<string, string | null>();
  const resolveOwner = async (owner: string | null): Promise<string | null> => {
    if (!owner) return null;
    const key = owner.toLowerCase().trim();
    if (ownerCache.has(key)) return ownerCache.get(key)!;
    const { data } = await supabase
      .from("profiles")
      .select("id, display_name, email")
      .or(`display_name.ilike.${key},email.ilike.${key}`)
      .limit(1);
    const uid = data?.[0]?.id ?? null;
    ownerCache.set(key, uid);
    return uid;
  };

  // ---- 1) Posts próximos / atrasados ----
  const todayStr = brDateStr();
  const tmrStr = brDateStr(new Date(now.getTime() + 26 * 3600 * 1000));
  const { data: posts } = await supabase
    .from("posts")
    .select("id,title,date,time,status,owner,completed,push_upcoming_sent_at,push_late_sent_at")
    .gte("date", brDateStr(new Date(now.getTime() - 12 * 3600 * 1000)))
    .lte("date", tmrStr)
    .not("time", "is", null)
    .neq("status", "Publicado")
    .eq("completed", false);

  for (const p of posts ?? []) {
    const sched = scheduledUtc(p.date, p.time);
    if (!sched) continue;
    const diffMin = (sched.getTime() - now.getTime()) / 60_000;
    const uid = await resolveOwner(p.owner);
    if (!uid) continue;

    // Próximo: 25 <= diff <= 35
    if (!p.push_upcoming_sent_at && diffMin <= 35 && diffMin >= 25) {
      await dispatch({
        title: "Alerta ZFORCE",
        body: "Alerta ZFORCE: postagem próxima do horário.",
        url: "/",
        tag: `zforce-post-upcoming-${p.id}`,
        onlyUserId: uid,
        prefKey: "notify_post_upcoming",
      });
      await supabase.from("posts").update({ push_upcoming_sent_at: now.toISOString() }).eq("id", p.id);
      summary.post_upcoming++;
    }

    // Atrasado: passou >=15 min e status != Publicado
    if (!p.push_late_sent_at && diffMin <= -15 && diffMin >= -240) {
      await dispatch({
        title: "Alerta ZFORCE",
        body: "Alerta ZFORCE: conteúdo atrasado precisa de atenção.",
        url: "/",
        tag: `zforce-post-late-${p.id}`,
        onlyUserId: uid,
        prefKey: "notify_post_late",
      });
      await supabase.from("posts").update({ push_late_sent_at: now.toISOString() }).eq("id", p.id);
      summary.post_late++;
    }
  }

  // ---- 2) Eventos próximos (1h antes) — para todos aprovados ----
  const { data: events } = await supabase
    .from("events")
    .select("id,title,date,time,push_upcoming_sent_at")
    .gte("date", todayStr)
    .lte("date", tmrStr)
    .not("time", "is", null)
    .is("push_upcoming_sent_at", null);

  for (const e of events ?? []) {
    const sched = scheduledUtc(e.date, e.time);
    if (!sched) continue;
    const diffMin = (sched.getTime() - now.getTime()) / 60_000;
    if (diffMin >= 55 && diffMin <= 65) {
      // Enviar para todos os usuários aprovados
      const { data: users } = await supabase
        .from("profiles")
        .select("id")
        .eq("approved", true);
      for (const u of users ?? []) {
        await dispatch({
          title: "Alerta ZFORCE",
          body: "Alerta ZFORCE: evento chegando.",
          url: "/agenda",
          tag: `zforce-event-${e.id}`,
          onlyUserId: u.id,
          prefKey: "notify_event_upcoming",
        });
      }
      await supabase.from("events").update({ push_upcoming_sent_at: now.toISOString() }).eq("id", e.id);
      summary.event_upcoming++;
    }
  }

  // ---- 3) Gravação de podcast próxima (1h antes) ----
  const { data: pods } = await supabase
    .from("podcasts")
    .select("id,title,owner,record_date,record_time,push_recording_sent_at")
    .gte("record_date", todayStr)
    .lte("record_date", tmrStr)
    .not("record_time", "is", null)
    .is("push_recording_sent_at", null);

  for (const p of pods ?? []) {
    const sched = scheduledUtc(p.record_date, p.record_time);
    if (!sched) continue;
    const diffMin = (sched.getTime() - now.getTime()) / 60_000;
    if (diffMin >= 55 && diffMin <= 65) {
      const uid = await resolveOwner(p.owner);
      if (uid) {
        await dispatch({
          title: "Alerta ZFORCE",
          body: "Alerta ZFORCE: gravação chegando.",
          url: "/podcasts",
          tag: `zforce-recording-${p.id}`,
          onlyUserId: uid,
          prefKey: "notify_recording_upcoming",
        });
      }
      await supabase.from("podcasts").update({ push_recording_sent_at: now.toISOString() }).eq("id", p.id);
      summary.recording_upcoming++;
    }
  }

  // ---- 4) Dia a Dia pendente às 20h BR ----
  const brHour = nowInBrHour();
  if (brHour === 20) {
    const { data: items } = await supabase
      .from("daily_items")
      .select("id,title,owner_id,progress,completed,push_pending_sent_at")
      .eq("date", todayStr)
      .lt("progress", 100)
      .eq("completed", false)
      .is("push_pending_sent_at", null)
      .not("owner_id", "is", null);
    for (const it of items ?? []) {
      await dispatch({
        title: "Alerta ZFORCE",
        body: "Alerta ZFORCE: item do Dia a Dia pendente.",
        url: "/dia-a-dia",
        tag: `zforce-daily-${it.id}`,
        onlyUserId: it.owner_id,
        prefKey: "notify_daily_pending",
      });
      await supabase.from("daily_items").update({ push_pending_sent_at: now.toISOString() }).eq("id", it.id);
      summary.daily_pending++;
    }
  }

  return new Response(JSON.stringify({ ok: true, summary }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
