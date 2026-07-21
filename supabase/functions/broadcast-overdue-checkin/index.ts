import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.23.8'

const BodySchema = z.object({
  source: z.enum(['post', 'daily']),
  itemId: z.string().uuid(),
  itemTitle: z.string().min(1).max(300),
  itemDate: z.string().nullable().optional(),
  daysLate: z.number().int().min(0).max(3650).default(0),
  actorName: z.string().min(1).max(120),
  note: z.string().max(500).nullable().optional(),
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !serviceKey || !anonKey) {
    return json({ error: 'server_misconfigured' }, 500)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'unauthenticated' }, 401)

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
  const { data: userRes, error: userErr } = await userClient.auth.getUser()
  if (userErr || !userRes?.user) return json({ error: 'unauthenticated' }, 401)

  let body: z.infer<typeof BodySchema>
  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) return json({ error: 'invalid_body', details: parsed.error.flatten() }, 400)
    body = parsed.data
  } catch {
    return json({ error: 'invalid_json' }, 400)
  }

  const admin = createClient(url, serviceKey)

  // Fetch approved profiles with an email address.
  const { data: recipients, error: profErr } = await admin
    .from('profiles')
    .select('id, email')
    .eq('approved', true)
    .not('email', 'is', null)

  if (profErr) {
    console.error('profiles fetch failed', profErr)
    return json({ error: 'profiles_fetch_failed' }, 500)
  }

  const emails = Array.from(
    new Set(
      (recipients ?? [])
        .map((r) => (r.email ?? '').trim().toLowerCase())
        .filter((e) => e.length > 3 && e.includes('@')),
    ),
  )

  const templateData = {
    actorName: body.actorName,
    itemTitle: body.itemTitle,
    itemSource: body.source === 'post' ? 'Post da agenda' : 'Dia a Dia',
    itemDate: body.itemDate ?? '',
    daysLate: body.daysLate,
    note: body.note ?? null,
  }

  const results = await Promise.allSettled(
    emails.map((email) =>
      admin.functions.invoke('send-transactional-email', {
        body: {
          templateName: 'overdue-checkin-notice',
          recipientEmail: email,
          idempotencyKey: `overdue-checkin-${body.source}-${body.itemId}-${email}`,
          templateData,
        },
      }),
    ),
  )

  const sent = results.filter((r) => r.status === 'fulfilled').length
  const failed = results.length - sent
  return json({ ok: true, sent, failed, total: emails.length })
})

function json(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
