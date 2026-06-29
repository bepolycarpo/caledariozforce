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
  updatedBy?: string
  campaign?: string | null
  caption?: string | null
  driveUrl?: string | null
}

const NewPostEmail = ({
  title = 'Nova postagem',
  date = '',
  time = null,
  type = '',
  status = '',
  updatedBy = '',
  campaign = null,
  caption = null,
  driveUrl = null,
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Nova postagem criada: {title}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>📅 Nova postagem no Calendários e ZForces</Heading>
        <Text style={lead}>
          Uma nova postagem acaba de ser cadastrada por <strong>{updatedBy}</strong>.
        </Text>

        <Section style={card}>
          <Heading as="h2" style={h2}>{title}</Heading>
          <Text style={row}><strong>Data:</strong> {date}{time ? ` às ${time}` : ''}</Text>
          <Text style={row}><strong>Tipo:</strong> {type}</Text>
          <Text style={row}><strong>Status:</strong> {status}</Text>
          {campaign ? <Text style={row}><strong>Campanha:</strong> {campaign}</Text> : null}
          {caption ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Legenda:</strong></Text>
              <Text style={body}>{caption}</Text>
            </>
          ) : null}
          {driveUrl ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Link:</strong> {driveUrl}</Text>
            </>
          ) : null}
        </Section>

        <Text style={footer}>
          Você está recebendo este e-mail porque é responsável pelo calendário editorial.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: NewPostEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (data: any) => `Nova postagem: ${data?.title ?? 'sem título'}`,
  displayName: 'Notificação de nova postagem',
  previewData: {
    title: 'Reels: dica prática',
    date: '2026-07-01',
    time: '18:30',
    type: 'Reels',
    status: 'Agendado',
    updatedBy: 'Maria',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { color: '#4c1d95', fontSize: '20px', margin: '0 0 12px' }
const h2 = { color: '#111827', fontSize: '18px', margin: '0 0 12px' }
const lead = { color: '#374151', fontSize: '14px', margin: '0 0 16px' }
const card = { background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', padding: '16px' }
const row = { color: '#111827', fontSize: '14px', margin: '4px 0' }
const body = { color: '#374151', fontSize: '14px', margin: '4px 0', whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#e9d5ff', margin: '12px 0' }
const footer = { color: '#6b7280', fontSize: '12px', margin: '20px 0 0', textAlign: 'center' as const }
