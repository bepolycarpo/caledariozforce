// Scans posts and sends email reminders 24h, 1h and 15min before scheduled time.
// Marks reminder_*_sent_at to avoid duplicates. Skips posts already completed
// or with status "Publicado".
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { isAuthorizedCronCall, unauthorizedResponse } from '../_shared/cron-auth.ts'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

// Recipients are loaded dynamically from notification_recipients table.
// Only recipients with active=true and notify_reminders=true receive reminders.

// Brazil timezone offset (no DST since 2019): UTC-3
const TZ_OFFSET_MIN = -180

interface Post {
  id: string
  title: string
  date: string
  time: string | null
  type: string
  status: string
  owner: string | null
  campaign: string | null
  caption: string | null
  drive_url: string | null
  completed: boolean
  reminder_24h_sent_at: string | null
  reminder_1h_sent_at: string | null
  reminder_15m_sent_at: string | null
}

function scheduledUtc(p: Post): Date | null {
  if (!p.time) return null
  const t = p.time.length === 5 ? `${p.time}:00` : p.time
  // interpret date+time as America/Sao_Paulo (UTC-3) → convert to UTC
  const ms = Date.parse(`${p.date}T${t}Z`)
  if (Number.isNaN(ms)) return null
  return new Date(ms - TZ_OFFSET_MIN * 60_000)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (!isAuthorizedCronCall(req)) return unauthorizedResponse(corsHeaders)

  const url = Deno.env.get('SUPABASE_URL')!
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(url, key)

  const now = new Date()
  const ahead = new Date(now.getTime() + 26 * 3600 * 1000)
  const todayStr = now.toISOString().slice(0, 10)
  const aheadStr = ahead.toISOString().slice(0, 10)

  const { data, error } = await supabase
    .from('posts')
    .select('id,title,date,time,type,status,owner,campaign,caption,drive_url,completed,reminder_24h_sent_at,reminder_1h_sent_at,reminder_15m_sent_at')
    .gte('date', todayStr)
    .lte('date', aheadStr)
    .not('time', 'is', null)
    .neq('status', 'Publicado')
    .eq('completed', false)

  if (error) {
    console.error('query error', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  const { data: recipientsRows, error: recipientsError } = await supabase
    .from('notification_recipients')
    .select('email')
    .eq('active', true)
    .eq('notify_reminders', true)
  if (recipientsError) {
    console.warn('recipients fetch failed', recipientsError)
  }
  const RECIPIENTS: string[] = (recipientsRows ?? [])
    .map((r: { email: string | null }) => r.email)
    .filter((e): e is string => !!e)

  const checks: Array<{ key: '24h' | '1h' | '15m'; ms: number; label: string; col: keyof Post }> = [
    { key: '24h', ms: 24 * 3600 * 1000, label: 'em 24 horas', col: 'reminder_24h_sent_at' },
    { key: '1h', ms: 1 * 3600 * 1000, label: 'em 1 hora', col: 'reminder_1h_sent_at' },
    { key: '15m', ms: 15 * 60 * 1000, label: 'em 15 minutos', col: 'reminder_15m_sent_at' },
  ]

  let sent = 0
  for (const p of (data ?? []) as Post[]) {
    const sched = scheduledUtc(p)
    if (!sched) continue
    const diff = sched.getTime() - now.getTime()
    if (diff < 0) continue

    for (const c of checks) {
      if (p[c.col]) continue
      // Fire if we are within the window: scheduled time is between (target - 10min) and target
      if (diff <= c.ms && diff > c.ms - 10 * 60 * 1000) {
        const payload = {
          title: p.title,
          date: p.date,
          time: p.time,
          type: p.type,
          status: p.status,
          owner: p.owner,
          campaign: p.campaign,
          caption: p.caption,
          driveUrl: p.drive_url,
          whenLabel: c.label,
          appUrl: 'https://agendazforce.com',
        }
        await Promise.all(
          RECIPIENTS.map((to) =>
            sendTemplateEmail('post-reminder', to, {
              idempotencyKey: `post-reminder-${p.id}-${c.key}-${to}`,
              templateData: payload,
            })
              .catch((e) => console.warn('send fail', to, e))
          )
        )
        await supabase.from('posts').update({ [c.col]: now.toISOString() }).eq('id', p.id)
        sent++
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, scanned: (data ?? []).length, sent }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
