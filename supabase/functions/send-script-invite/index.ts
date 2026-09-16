import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { sendTemplateEmail } from '../_shared/transactional-email-templates/send-email.ts'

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
    actorId?: string
    recipientEmail?: string
    idempotencyKey?: string
    templateData?: Record<string, unknown>
  }
  if (!body?.actorId || !body.recipientEmail || !body.idempotencyKey) {
    return json({ error: 'invalid_body' }, 400)
  }

  const { data: actor } = await client
    .from('profiles')
    .select('id,email')
    .eq('id', body.actorId)
    .eq('email', body.recipientEmail)
    .eq('approved', true)
    .maybeSingle()
  if (!actor) return json({ error: 'recipient_not_allowed' }, 403)

  const result = await sendTemplateEmail('script-actor-invite', body.recipientEmail, {
    idempotencyKey: body.idempotencyKey,
    templateData: body.templateData ?? {},
  })
  return json(result)
})