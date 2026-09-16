import { createEmailWebhookHandler } from 'npm:@lovable.dev/email-js@0.1.0'
import { createClient } from 'npm:@supabase/supabase-js@2'

type EventKind = 'bounce' | 'complaint' | 'unsubscribe'

async function recordEvent(event: any, kind: EventKind) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceKey) throw new Error('Server configuration error')

  const supabase = createClient(supabaseUrl, serviceKey)
  const recipient = String(event.data.recipient ?? '').toLowerCase()
  if (!recipient) throw new Error('Email event recipient is missing')

  const { data: prior, error: priorError } = await supabase
    .from('email_send_log')
    .select('id')
    .contains('metadata', { event_id: event.event_id })
    .maybeSingle()
  if (priorError) {
    console.error('Failed to check email event', {
      code: priorError.code,
      message: priorError.message,
      event_id: event.event_id,
    })
    throw priorError
  }
  if (prior) return

  // Delivery failures and opt-outs disable optional app notifications locally.
  // Lovable independently enforces the sender-wide suppression.
  const { error: recipientError } = await supabase
    .from('notification_recipients')
    .update({ active: false })
    .ilike('email', recipient)
  if (recipientError) throw recipientError

  const status = kind === 'bounce' ? 'bounced' : kind === 'complaint' ? 'complained' : 'suppressed'
  const errorMessage = kind === 'bounce'
    ? 'Permanent bounce — email address is invalid or rejected'
    : kind === 'complaint'
      ? 'Spam complaint — recipient marked email as spam'
      : 'Recipient unsubscribed'
  const { error: logError } = await supabase.from('email_send_log').insert({
    message_id: event.data.message_id ?? null,
    template_name: 'system',
    recipient_email: recipient,
    status,
    error_message: errorMessage,
    metadata: { event_id: event.event_id, event_type: event.type },
  })
  if (logError) {
    console.error('Failed to log email event', {
      code: logError.code,
      message: logError.message,
      event_id: event.event_id,
    })
    throw logError
  }
}

const handler = createEmailWebhookHandler({
  apiKey: Deno.env.get('LOVABLE_API_KEY')!,
  on: {
    'email.bounced': async (event) => {
      await recordEvent(event, 'bounce')
    },
    'email.complaint': async (event) => {
      await recordEvent(event, 'complaint')
    },
    'email.unsubscribed': async (event) => {
      await recordEvent(event, 'unsubscribe')
    },
  },
})

Deno.serve((req) => handler(req))
