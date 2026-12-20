// Sends the daily ZFORCE summary email at 07:00 America/Sao_Paulo (10:00 UTC).
// Aggregates today's posts, posts that were not posted, production bottlenecks,
// active recordings/productions and items awaiting review,
// then sends one email per opted-in recipient through Lovable's email service.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { isAuthorizedCronCall, unauthorizedResponse } from '../_shared/cron-auth.ts'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'
import { computeEmailBottlenecks, statusLabel, type OpenPost, type Transition } from '../_shared/bottlenecks.ts'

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

  // Não foi postado: data já passou e não está finalizado nem concluído.
  const { data: notPostedRows } = await supabase
    .from('posts')
    .select('id,title,date,owner,status')
    .lt('date', today.iso)
    .eq('completed', false)
    .neq('status', 'finalizado')
    .order('date', { ascending: false })
    .limit(1000)
  const notPosted = notPostedRows ?? []

  // Gravações e produção em andamento (status atuais do fluxo ZFORCE).
  const { data: recordings } = await supabase
    .from('posts')
    .select('title,type,owner,status')
    .in('status', ['para_gravar', 'para_editar'])
    .eq('completed', false)
    .order('date', { ascending: true })
    .limit(6)

  // Aguardando revisão
  const { data: reviews } = await supabase
    .from('posts')
    .select('title,owner')
    .eq('status', 'para_revisar')
    .eq('completed', false)
    .order('date', { ascending: true })
    .limit(6)

  // Gargalos: postagens abertas em etapas de produção + histórico de status.
  const { data: openRows } = await supabase
    .from('posts')
    .select('id,title,status,owner,created_at')
    .eq('completed', false)
    .not('status', 'in', '(programado,finalizado)')
    .limit(1000)
  const openPosts = (openRows ?? []) as OpenPost[]
  const transitions: Transition[] = []
  const openIds = openPosts.map((p) => p.id)
  for (let i = 0; i < openIds.length; i += 150) {
    const chunk = openIds.slice(i, i + 150)
    for (let page = 0; page < 20; page++) {
      const { data: hist, error } = await supabase
        .from('post_history')
        .select('post_id,action,created_at,diff,snapshot')
        .in('post_id', chunk)
        .in('action', ['insert', 'update'])
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(page * 1000, page * 1000 + 999)
      if (error) { console.warn('post_history load failed', error); break }
      for (const h of hist ?? []) {
        // deno-lint-ignore no-explicit-any
        const row = h as any
        const status = row.action === 'insert' ? row.snapshot?.status : row.diff?.status?.new
        if (row.post_id && status) transitions.push({ post_id: row.post_id, at: row.created_at, status })
      }
      if (!hist || hist.length < 1000) break
    }
  }
  const bottlenecks = computeEmailBottlenecks(openPosts, transitions, now)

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
    overdueCount: notPosted.length,
    posts: (todayPosts ?? []).map((p: any) => ({
      title: p.title,
      time: p.time,
      type: p.type,
      owner: p.owner,
      status: statusLabel(p.status),
    })),
    recordings: (recordings ?? []).map((p: any) => ({
      title: p.title,
      type: p.type,
      owner: p.owner,
      status: statusLabel(p.status),
    })),
    reviews: (reviews ?? []).map((p: any) => ({
      title: p.title,
      owner: p.owner,
    })),
    notPosted: notPosted.slice(0, 8).map((p: any) => ({
      title: p.title,
      date: p.date,
      owner: p.owner,
      status: statusLabel(p.status),
    })),
    bottlenecks,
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
