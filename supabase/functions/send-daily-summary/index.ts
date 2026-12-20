// Sends the daily ZFORCE summary email at 07:00 America/Sao_Paulo (10:00 UTC).
// Aggregates today's posts, active recordings/productions and items awaiting review,
// then sends one email per opted-in recipient through Lovable's email service.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { isAuthorizedCronCall, unauthorizedResponse } from '../_shared/cron-auth.ts'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

const TZ_OFFSET_MIN = -180 // America/Sao_Paulo (no DST)

function brDateParts(d: Date) {
  const local = new Date(d.getTime() + TZ_OFFSET_MIN * 60_000)
  const y = local.getUTCFullYear()
  const m = String(local.getUTCMonth() + 1).padStart(2, '0')
  const day = String(local.getUTCDate()).padStart(2, '0')
  const weekday = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][local.getUTCDay()]
  return { iso: `${y}-${m}-${day}`, label: `${weekday}, ${day}/${m}` }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (!isAuthorizedCronCall(req)) return unauthorizedResponse(corsHeaders)

  const url = Deno.env.get('SUPABASE_URL')!
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(url, key)

  const now = new Date()
  const today = brDateParts(now)

  // Posts scheduled for today
  const { data: todayPosts } = await supabase
    .from('posts')
    .select('id,title,time,type,owner,status')
    .eq('date', today.iso)
    .order('time', { ascending: true, nullsFirst: false })

  // Overdue: date < today, not published, not completed
  const { data: overdue } = await supabase
    .from('posts')
    .select('id')
    .lt('date', today.iso)
    .neq('status', 'Publicado')
    .eq('completed', false)

  // Active recordings/productions (Roteiro, Produção, Editando)
  const { data: recordings } = await supabase
    .from('posts')
    .select('title,type,owner,status')
    .in('status', ['Roteiro', 'Produção', 'Editando'])
    .eq('completed', false)
    .order('date', { ascending: true })
    .limit(6)

  // Awaiting review
  const { data: reviews } = await supabase
    .from('posts')
    .select('title,owner')
    .eq('status', 'Edição finalizada')
    .eq('completed', false)
    .order('date', { ascending: true })
    .limit(6)

  // Recipients opted in for daily summary
  const { data: recRows } = await supabase
    .from('notification_recipients')
    .select('email,name,active,notify_daily_summary')
    .eq('active', true)
    .eq('notify_daily_summary', true)

  const recipients = (recRows ?? [])
    .map((r: any) => ({ email: r.email as string, name: (r.name as string | null) ?? null }))
    .filter((r) => !!r.email)

  const templateData = {
    dateLabel: today.label,
    totalToday: todayPosts?.length ?? 0,
    overdueCount: overdue?.length ?? 0,
    posts: (todayPosts ?? []).map((p: any) => ({
      title: p.title,
      time: p.time,
      type: p.type,
      owner: p.owner,
      status: p.status,
    })),
    recordings: (recordings ?? []).map((p: any) => ({
      title: p.title,
      type: p.type,
      owner: p.owner,
      status: p.status,
    })),
    reviews: (reviews ?? []).map((p: any) => ({
      title: p.title,
      owner: p.owner,
    })),
  }

  const dayKey = today.iso
  let sent = 0
  await Promise.all(
    recipients.map(async (r) => {
      try {
        await sendTemplateEmail('daily-summary', r.email, {
          idempotencyKey: `daily-summary-${dayKey}-${r.email}`,
          templateData: { ...templateData, displayName: r.name ?? r.email.split('@')[0] },
        })
        sent++
      } catch (e) {
        console.warn('daily summary send failed', r.email, e)
      }
    })
  )

  return new Response(
    JSON.stringify({ sent, recipients: recipients.length, day: dayKey }),
    { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
  )
})
