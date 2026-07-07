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
  actorName?: string
  scriptTitle?: string
  date?: string
  invitedBy?: string
  scriptExcerpt?: string | null
  estimatedDurationMin?: number | null
}

const ScriptActorInvite = ({
  actorName = '',
  scriptTitle = 'Roteiro',
  date = '',
  invitedBy = 'A equipe',
  scriptExcerpt = null,
  estimatedDurationMin = null,
}: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Você foi convidado para atuar em: {scriptTitle}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>🎬 Convite para gravar um vídeo</Heading>
        <Text style={lead}>
          {actorName ? `Olá, ${actorName}!` : 'Olá!'} <strong>{invitedBy}</strong> quer você
          como pessoa que vai atuar em um novo vídeo da ZForce.
        </Text>

        <Section style={card}>
          <Heading as="h2" style={h2}>{scriptTitle}</Heading>
          {date ? <Text style={row}><strong>Data prevista:</strong> {date}</Text> : null}
          {estimatedDurationMin ? (
            <Text style={row}><strong>Duração estimada:</strong> {estimatedDurationMin} min</Text>
          ) : null}
          {scriptExcerpt ? (
            <>
              <Hr style={hr} />
              <Text style={row}><strong>Trecho do roteiro:</strong></Text>
              <Text style={body}>{scriptExcerpt}</Text>
            </>
          ) : null}
        </Section>

        <Text style={lead}>
          Entre no app da agenda ZForce para ver o roteiro completo e confirmar sua
          participação.
        </Text>

        <Text style={footer}>
          Você recebeu este e-mail porque está cadastrado(a) como membro da equipe ZForce.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: ScriptActorInvite,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (data: any) => `🎬 Convite para gravar: ${data?.scriptTitle ?? 'novo vídeo'}`,
  displayName: 'Convite para atuar em roteiro',
  previewData: {
    actorName: 'Ana',
    scriptTitle: 'Reels: dica prática',
    date: '2026-07-15',
    invitedBy: 'Maria',
    scriptExcerpt: 'INTRO — 0:00\n"E aí galera..."',
    estimatedDurationMin: 3,
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { color: '#6d28d9', fontSize: '20px', margin: '0 0 12px' }
const h2 = { color: '#111827', fontSize: '18px', margin: '0 0 12px' }
const lead = { color: '#374151', fontSize: '14px', margin: '0 0 16px' }
const card = { background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: '8px', padding: '16px' }
const row = { color: '#111827', fontSize: '14px', margin: '4px 0' }
const body = { color: '#374151', fontSize: '14px', margin: '4px 0', whiteSpace: 'pre-wrap' as const }
const hr = { borderColor: '#e9d5ff', margin: '12px 0' }
const footer = { color: '#6b7280', fontSize: '12px', margin: '20px 0 0', textAlign: 'center' as const }
