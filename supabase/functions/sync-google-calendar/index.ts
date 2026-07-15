import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

const GATEWAY_URL = 'https://connector-gateway.lovable.dev/google_calendar/calendar/v3';
const CALENDAR_ID = 'primary';

const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
const GOOGLE_CALENDAR_API_KEY = Deno.env.get('GOOGLE_CALENDAR_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

function gatewayHeaders() {
  return {
    'Authorization': `Bearer ${LOVABLE_API_KEY}`,
    'X-Connection-Api-Key': GOOGLE_CALENDAR_API_KEY!,
    'Content-Type': 'application/json',
  };
}

interface Post {
  id: string;
  title: string;
  date: string;
  time: string | null;
  type: string;
  status: string;
  owner: string | null;
  campaign: string | null;
  caption: string | null;
  notes: string | null;
  google_event_id: string | null;
}

function buildEvent(post: Post, attendees: string[]) {
  const description = [
    `Tipo: ${post.type}`,
    `Status: ${post.status}`,
    post.owner ? `Responsável: ${post.owner}` : null,
    post.campaign ? `Campanha: ${post.campaign}` : null,
    post.caption ? `\nLegenda:\n${post.caption}` : null,
    post.notes ? `\nNotas:\n${post.notes}` : null,
  ].filter(Boolean).join('\n');

  const timeZone = 'America/Sao_Paulo';
  let start: Record<string, string>;
  let end: Record<string, string>;
  if (post.time) {
    const t = post.time.length === 5 ? `${post.time}:00` : post.time;
    const startIso = `${post.date}T${t}`;
    const [h, m] = t.split(':').map(Number);
    const endMinutes = h * 60 + m + 30;
    const eh = String(Math.floor(endMinutes / 60) % 24).padStart(2, '0');
    const em = String(endMinutes % 60).padStart(2, '0');
    const endIso = `${post.date}T${eh}:${em}:00`;
    start = { dateTime: startIso, timeZone };
    end = { dateTime: endIso, timeZone };
  } else {
    start = { date: post.date };
    end = { date: post.date };
  }

  return {
    summary: `[${post.type}] ${post.title}`,
    description,
    start,
    end,
    attendees: attendees.map((email) => ({ email })),
    guestsCanSeeOtherGuests: true,
    guestsCanInviteOthers: false,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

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
    const userId = claimsData.claims.sub;
    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE);
    const { data: approved } = await adminClient.rpc('is_approved', { _user_id: userId });
    if (!approved) {
      return new Response(JSON.stringify({ error: 'Forbidden' }), {
        status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!LOVABLE_API_KEY || !GOOGLE_CALENDAR_API_KEY) {
      throw new Error('Credenciais do Google Calendar não configuradas');
    }



    const { action, post } = await req.json() as {
      action: 'upsert' | 'delete';
      post: Post;
    };

    if (!post?.id) throw new Error('post.id obrigatório');

    const supabase = createClient(SUPABASE_URL, SERVICE_ROLE);

    if (action === 'delete') {
      if (post.google_event_id) {
        const r = await fetch(
          `${GATEWAY_URL}/calendars/${CALENDAR_ID}/events/${post.google_event_id}`,
          { method: 'DELETE', headers: gatewayHeaders() },
        );
        if (!r.ok && r.status !== 404 && r.status !== 410) {
          const t = await r.text();
          throw new Error(`Falha ao excluir evento (${r.status}): ${t}`);
        }
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Fetch attendee emails from approved users' profiles
    const { data: profs } = await supabase
      .from('profiles')
      .select('google_calendar_email')
      .eq('approved', true)
      .not('google_calendar_email', 'is', null);
    const attendees = Array.from(new Set(
      (profs ?? [])
        .map((p: { google_calendar_email: string | null }) => (p.google_calendar_email ?? '').trim().toLowerCase())
        .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    ));

    // upsert
    const eventBody = buildEvent(post, attendees);
    let eventId = post.google_event_id;
    const qs = '?sendUpdates=all';

    if (eventId) {
      const r = await fetch(
        `${GATEWAY_URL}/calendars/${CALENDAR_ID}/events/${eventId}${qs}`,
        { method: 'PUT', headers: gatewayHeaders(), body: JSON.stringify(eventBody) },
      );
      if (r.status === 404 || r.status === 410) {
        eventId = null; // recriar
      } else if (!r.ok) {
        const t = await r.text();
        // Google impede mudança de tipo de evento (eventTypeRestriction).
        // Estratégia: apagar o evento antigo e recriar do zero.
        if (r.status === 400 && t.includes('eventTypeRestriction')) {
          console.warn('eventTypeRestriction: recriando evento', eventId);
          const del = await fetch(
            `${GATEWAY_URL}/calendars/${CALENDAR_ID}/events/${eventId}${qs}`,
            { method: 'DELETE', headers: gatewayHeaders() },
          );
          if (!del.ok && del.status !== 404 && del.status !== 410) {
            const dt = await del.text();
            throw new Error(`Falha ao remover evento antigo (${del.status}): ${dt}`);
          }
          eventId = null;
        } else {
          throw new Error(`Falha ao atualizar evento (${r.status}): ${t}`);
        }
      }
    }

    if (!eventId) {
      const r = await fetch(
        `${GATEWAY_URL}/calendars/${CALENDAR_ID}/events${qs}`,
        { method: 'POST', headers: gatewayHeaders(), body: JSON.stringify(eventBody) },
      );
      if (!r.ok) {
        const t = await r.text();
        throw new Error(`Falha ao criar evento (${r.status}): ${t}`);
      }
      const created = await r.json();
      eventId = created.id;
      await supabase.from('posts').update({ google_event_id: eventId }).eq('id', post.id);
    }

    return new Response(JSON.stringify({ ok: true, eventId }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    console.error('sync-google-calendar error:', e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
