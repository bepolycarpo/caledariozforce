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
  responsible?: string
  campaign?: string | null
  caption?: string | null
  notes?: string | null
  platforms?: string[] | null
  driveUrl?: string | null
  deletedBy?: string
  deletedAt?: string
  postId?: string
}

const PostDeletedReport = ({
  title = 'Postagem',
  date = '',
  time = null,
  type = '',
  status = '',
  responsible = '',
  campaign = null,
  caption = null,
  notes = null,
  platforms = null,
  driveUrl = null,
  deletedBy = '',
  deletedAt = '',
  postId = '',
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Relatório: postagem "{title}" foi excluída</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>🗑️ Relatório de exclusão de postagem</Heading>
        <Text style={lead}>
          A postagem abaixo foi <strong>excluída</strong> do calendário do Calendários e ZForces
          {deletedBy ? <> por <strong>{deletedBy}</strong></> : null}
          {deletedAt ? <> em <strong>{deletedAt}</strong></> : null}.
        </Text>

        <Section style={card}>
          <Heading as="h2" style={h2}>{title}</Heading>
          <Text style={row}><strong>Data agendada:</strong> {date}{time ? ` às ${time}` : ''}</Text>
          <Text style={row}><strong>Tipo:</strong> {type}</Text>
          <Text style={row}><strong>Status:</strong> {status}</Text>
          <Text style={row}><strong>Responsável:</strong> {responsible || '—'}</Text>
          {campaign ? <Text style={row}><strong>Campanha:</strong> {campaign}</Text> : null}
          {platforms && platforms.length > 0 ? (
            <Text style={row}><strong>Plataformas:</strong> {platforms.join(', ')}</Text>
          ) : null}
          {caption ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Legenda:</strong></Text>
              <Text style={body}>{caption}</Text>
            </>
          ) : null}
          {notes ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Notas:</strong></Text>
              <Text style={body}>{notes}</Text>
            </>
          ) : null}
          {driveUrl ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Link:</strong> {driveUrl}</Text>
            </>
          ) : null}
          {postId ? (
            <>
              <Hr style={hr} />
              <Text style={meta}>ID: {postId}</Text>
            </>
          ) : null}
        </Section>

        <Text style={footer}>
          Este relatório foi gerado automaticamente. Se a exclusão não foi intencional,
          recadastre a postagem no calendário.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: PostDeletedReport,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (data: any) => `Relatório de exclusão: ${data?.title ?? 'postagem'}`,
  displayName: 'Relatório de exclusão de postagem',
  previewData: {
    title: 'Reels: dica prática',
    date: '2026-07-01',
    time: '18:30',
    type: 'Reels',
    status: 'Agendado',
    responsible: 'Maria',
    deletedBy: 'João',
    deletedAt: '02/07/2026 14:22',
    postId: 'abc-123',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { color: '#991b1b', fontSize: '20px', margin: '0 0 12px' }
const h2 = { color: '#111827', fontSize: '18px', margin: '0 0 12px' }
const lead = { color: '#374151', fontSize: '14px', margin: '0 0 16px' }
const card = { background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '16px' }
const row = { color: '#111827', fontSize: '14px', margin: '4px 0' }
const body = { color: '#374151', fontSize: '14px', margin: '4px 0', whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#fecaca', margin: '12px 0' }
const meta = { color: '#6b7280', fontSize: '12px', margin: '4px 0' }
const footer = { color: '#6b7280', fontSize: '12px', margin: '20px 0 0', textAlign: 'center' as const }
