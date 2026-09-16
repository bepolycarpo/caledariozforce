import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

const FLAG_BY_TEMPLATE = {
  'new-post-notification': 'notify_new_post',
  'approval-pending': 'notify_approval_pending',
  'post-deleted-report': 'notify_deletion',
} as const

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!url || !anonKey) return json({ error: 'server_misconfigured' }, 500)

  const authHeader = req.headers.get('Authorization') ?? ''
  const client = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } })
  const { data: authData, error: authError } = await client.auth.getUser()
  if (authError || !authData.user) return json({ error: 'unauthenticated' }, 401)

  const body = await req.json().catch(() => null) as null | {
    templateName?: string
    recipientEmail?: string
    idempotencyKey?: string
    templateData?: Record<string, unknown>
  }
  if (!body?.templateName || !(body.templateName in FLAG_BY_TEMPLATE) || !body.recipientEmail || !body.idempotencyKey) {
    return json({ error: 'invalid_body' }, 400)
  }

  const templateName = body.templateName as keyof typeof FLAG_BY_TEMPLATE
  const flag = FLAG_BY_TEMPLATE[templateName]
  const { data: recipient } = await client
    .from('notification_recipients')
    .select(`email,active,${flag}`)
    .eq('email', body.recipientEmail)
    .eq('active', true)
    .eq(flag, true)
    .maybeSingle()
  if (!recipient) return json({ error: 'recipient_not_allowed' }, 403)

  const result = await sendTemplateEmail(templateName, body.recipientEmail, {
    idempotencyKey: body.idempotencyKey,
    templateData: body.templateData ?? {},
  })
  return json(result)
})