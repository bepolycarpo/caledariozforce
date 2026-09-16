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
  const { data, error } = await client.auth.getUser()
  if (error || !data.user?.email) return json({ error: 'unauthenticated' }, 401)

  const body = await req.json().catch(() => ({})) as { displayName?: string; siteUrl?: string }
  const result = await sendTemplateEmail('welcome', data.user.email, {
    idempotencyKey: `welcome-${data.user.id}`,
    templateData: {
      displayName: body.displayName ?? data.user.user_metadata?.display_name ?? '',
      siteUrl: body.siteUrl ?? 'https://agendazforce.com',
    },
  })

  return json(result)
})