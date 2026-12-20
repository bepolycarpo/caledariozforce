import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { requireApprovedUser } from "../_shared/user-auth.ts";

const VAPID_PUBLIC = Deno.env.get("VAPID_PUBLIC_KEY")!;
const VAPID_PRIVATE = Deno.env.get("VAPID_PRIVATE_KEY")!;
const VAPID_SUBJECT = Deno.env.get("VAPID_SUBJECT") || "mailto:contato@agendazforce.com";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

interface Body {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
  postId?: string;
  date?: string;
  time?: string | null;
  excludeUserId?: string;
  onlyUserId?: string;
  /** chave em notification_preferences que precisa estar true; se não passar, envia para todos */
  prefKey?: string;
}

const ALLOWED_PREFS = new Set([
  "notify_chat_message","notify_task_assigned","notify_post_assigned",
  "notify_post_upcoming","notify_post_late","notify_event_upcoming",
  "notify_recording_upcoming","notify_daily_pending",
  "notify_review_submitted","notify_review_decided",
]);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const caller = await requireApprovedUser(req, corsHeaders, { allowService: true });
  if (caller instanceof Response) return caller;
  try {
    const payload = (await req.json()) as Body;
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

    let query = supabase.from("push_subscriptions").select("*");
    if (payload.onlyUserId) query = query.eq("user_id", payload.onlyUserId);
    else if (payload.excludeUserId) query = query.neq("user_id", payload.excludeUserId);
    const { data: subs, error } = await query;
    if (error) throw error;

    // Filtrar por preferência do usuário
    let filteredSubs = subs ?? [];
    if (payload.prefKey && ALLOWED_PREFS.has(payload.prefKey) && filteredSubs.length > 0) {
      const userIds = Array.from(new Set(filteredSubs.map((s) => s.user_id).filter(Boolean)));
      const { data: prefs } = await supabase
        .from("notification_preferences")
        .select(`user_id, ${payload.prefKey}`)
        .in("user_id", userIds);
      // Se usuário tem pref explícita como false, remove. Sem row = padrão true.
      const disabled = new Set(
        (prefs ?? [])
          .filter((p: Record<string, unknown>) => p[payload.prefKey!] === false)
          .map((p: Record<string, unknown>) => p.user_id as string),
      );
      filteredSubs = filteredSubs.filter((s) => !disabled.has(s.user_id));
    }

    const title = payload.title || (payload.postId ? "Nova postagem" : "ZForce");
    const bodyText = payload.body
      || (payload.postId
        ? `${payload.date ?? ""}${payload.time ? " • " + payload.time.slice(0, 5) : ""}`
        : "");
    const notif = {
      title,
      body: bodyText,
      url: payload.url || "/",
      tag: payload.tag || payload.postId || "zforce",
    };
    const notifJson = JSON.stringify(notif);

    let sent = 0, removed = 0, failed = 0;
    for (const s of filteredSubs) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          notifJson,
        );
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await supabase.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
          removed++;
        } else {
          failed++;
          console.error("push failed", status, (e as Error).message);
        }
      }
    }

    return new Response(JSON.stringify({ sent, removed, failed, total: filteredSubs.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("send-web-push error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
