import * as React from 'npm:react@18.3.1'
import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
  Hr,
} from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  title?: string
  date?: string
  time?: string | null
  type?: string
  status?: string
  owner?: string | null
  campaign?: string | null
  caption?: string | null
  driveUrl?: string | null
  whenLabel?: string
  appUrl?: string
}

const PostReminderEmail = ({
  title = 'Postagem agendada',
  date = '',
  time = null,
  type = '',
  status = '',
  owner = null,
  campaign = null,
  caption = null,
  driveUrl = null,
  whenLabel = 'em breve',
  appUrl = 'https://agendazforce.com',
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Lembrete: "{title}" {whenLabel}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>⏰ Lembrete de postagem</Heading>
        <Text style={lead}>
          A postagem <strong>"{title}"</strong> está agendada para <strong>{whenLabel}</strong>.
          Confirme se está tudo pronto para publicar.
        </Text>

        <Section style={card}>
          <Heading as="h2" style={h2}>{title}</Heading>
          <Text style={row}><strong>Data:</strong> {date}{time ? ` às ${time}` : ''}</Text>
          <Text style={row}><strong>Tipo:</strong> {type}</Text>
          <Text style={row}><strong>Status:</strong> {status}</Text>
          {owner ? <Text style={row}><strong>Responsável:</strong> {owner}</Text> : null}
          {campaign ? <Text style={row}><strong>Campanha:</strong> {campaign}</Text> : null}
          {caption ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Legenda:</strong></Text>
              <Text style={bodyText}>{caption}</Text>
            </>
          ) : null}
          {driveUrl ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Material:</strong> {driveUrl}</Text>
            </>
          ) : null}
        </Section>

        <Text style={cta}>
          Depois que a postagem for ao ar, lembre-se de marcar <strong>"Deu tudo certo"</strong> em {appUrl}.
        </Text>

        <Text style={footer}>
          Lembrete automático do Calendários e ZForces.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: PostReminderEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (data: any) => `⏰ Lembrete: ${data?.title ?? 'postagem'} ${data?.whenLabel ?? ''}`.trim(),
  displayName: 'Lembrete de postagem',
  previewData: {
    title: 'Reels: dica prática',
    date: '2026-07-01',
    time: '18:30',
    type: 'Reels',
    status: 'Agendado',
    whenLabel: 'em 1 hora',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { color: '#4c1d95', fontSize: '20px', margin: '0 0 12px' }
const h2 = { color: '#111827', fontSize: '18px', margin: '0 0 12px' }
const lead = { color: '#374151', fontSize: '14px', margin: '0 0 16px' }
const card = { background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', padding: '16px' }
const row = { color: '#111827', fontSize: '14px', margin: '4px 0' }
const bodyText = { color: '#374151', fontSize: '14px', margin: '4px 0', whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#e9d5ff', margin: '12px 0' }
const cta = { color: '#4c1d95', fontSize: '14px', margin: '16px 0 0' }
const footer = { color: '#6b7280', fontSize: '12px', margin: '20px 0 0', textAlign: 'center' as const }
