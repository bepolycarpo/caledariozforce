// Guarda para funções disparadas por agendamento (sem login de usuário).
//
// Aceita a chamada só quando vem de quem tem a chave de serviço do projeto
// (padrão dos agendamentos deste repositório: `Authorization: Bearer <service_role>`)
// ou o segredo próprio de agendamento no cabeçalho `x-cron-secret`
// (variável de ambiente CRON_SECRET, opcional).
//
// Sem isso, qualquer pessoa que descobrisse o endereço da função conseguiria
// disparar resumos e lembretes repetidos para a equipe inteira.

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export function isAuthorizedCronCall(req: Request): boolean {
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  const cronSecret = Deno.env.get('CRON_SECRET') ?? ''

  const auth = req.headers.get('Authorization') ?? ''
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  if (serviceKey && bearer && safeEqual(bearer, serviceKey)) return true

  const given = req.headers.get('x-cron-secret') ?? ''
  if (cronSecret && given && safeEqual(given, cronSecret)) return true

  return false
}

export function unauthorizedResponse(corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify({ error: 'unauthorized' }), {
    status: 401,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}
