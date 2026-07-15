import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_calendar/calendar/v3";
const CALENDAR_ID = "primary";
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const GOOGLE_CALENDAR_API_KEY = Deno.env.get("GOOGLE_CALENDAR_API_KEY");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function gwHeaders() {
  return {
    Authorization: `Bearer ${LOVABLE_API_KEY}`,
    "X-Connection-Api-Key": GOOGLE_CALENDAR_API_KEY!,
    "Content-Type": "application/json",
  };
}

interface GEvent {
  id: string;
  status?: string;
  summary?: string;
  description?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string };
  updated?: string;
  htmlLink?: string;
}

function extractDateTime(ev: GEvent): { date: string | null; time: string | null } {
  const s = ev.start;
  if (!s) return { date: null, time: null };
  if (s.date) return { date: s.date, time: null };
  if (s.dateTime) {
    const d = new Date(s.dateTime);
    // Convert to America/Sao_Paulo local date/time
    const fmt = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "America/Sao_Paulo",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    });
    const parts = fmt.formatToParts(d);
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
    const date = `${get("year")}-${get("month")}-${get("day")}`;
    const time = `${get("hour")}:${get("minute")}:${get("second")}`;
    return { date, time };
  }
  return { date: null, time: null };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    // AuthN + AuthZ: require approved authenticated user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const token = authHeader.replace('Bearer ', '');
    const authClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const adminCheck = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: approved } = await adminCheck.rpc('is_approved', { _user_id: claimsData.claims.sub });
    if (!approved) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!LOVABLE_API_KEY || !GOOGLE_CALENDAR_API_KEY) {
      throw new Error("Credenciais do Google Calendar não configuradas");
    }
    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);


    const { data: state } = await supabase
      .from("calendar_sync_state")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    let syncToken = state?.sync_token as string | null;
    const events: GEvent[] = [];
    let nextSyncToken: string | null = null;
    let pageToken: string | null = null;
    let resetSync = false;

    do {
      const qs = new URLSearchParams();
      qs.set("maxResults", "250");
      qs.set("showDeleted", "true");
      qs.set("singleEvents", "true");
      if (syncToken && !pageToken) qs.set("syncToken", syncToken);
      else if (!syncToken) {
        // Initial sync: only future events (last 7 days onward)
        const from = new Date();
        from.setDate(from.getDate() - 7);
        qs.set("timeMin", from.toISOString());
      }
      if (pageToken) qs.set("pageToken", pageToken);

      const r = await fetch(
        `${GATEWAY_URL}/calendars/${CALENDAR_ID}/events?${qs.toString()}`,
        { headers: gwHeaders() },
      );
      if (r.status === 410) {
        // syncToken invalidated — reset and do a full sync
        resetSync = true;
        syncToken = null;
        pageToken = null;
        events.length = 0;
        continue;
      }
      if (!r.ok) {
        const t = await r.text();
        throw new Error(`Google Calendar list failed (${r.status}): ${t}`);
      }
      const body = await r.json();
      for (const ev of body.items ?? []) events.push(ev as GEvent);
      pageToken = body.nextPageToken ?? null;
      if (!pageToken && body.nextSyncToken) nextSyncToken = body.nextSyncToken;
    } while (pageToken || resetSync && (resetSync = false));

    let imported = 0, updated = 0, deleted = 0, skipped = 0;

    for (const ev of events) {
      // Skip events originally created by our sync (they'll already have posts linked)
      const { data: existing } = await supabase
        .from("posts")
        .select("id, updated_at")
        .eq("google_event_id", ev.id)
        .maybeSingle();

      if (ev.status === "cancelled") {
        if (existing) {
          await supabase.from("posts").delete().eq("id", existing.id);
          deleted++;
        }
        continue;
      }

      const { date, time } = extractDateTime(ev);
      if (!date) { skipped++; continue; }

      const summary = ev.summary || "(sem título)";
      // Strip our own "[Tipo] " prefix if present
      const cleanTitle = summary.replace(/^\[[^\]]+\]\s*/, "");

      if (existing) {
        await supabase.from("posts")
          .update({
            title: cleanTitle,
            date,
            time,
            notes: ev.description ?? null,
          })
          .eq("id", existing.id);
        updated++;
      } else {
        const { error } = await supabase.from("posts").insert({
          title: cleanTitle,
          date,
          time,
          type: "Outro",
          status: "Agendado",
          owner: "Google Calendar",
          notes: ev.description ?? null,
          google_event_id: ev.id,
          platforms: [],
          drive_links: [],
        });
        if (!error) imported++;
      }
    }

    if (nextSyncToken) {
      await supabase.from("calendar_sync_state").upsert({
        id: 1,
        sync_token: nextSyncToken,
        last_import_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    return new Response(
      JSON.stringify({ ok: true, imported, updated, deleted, skipped, total: events.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("import-google-calendar error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
