import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

interface Props {
  title?: string
  postId?: string
  type?: string
  date?: string
  time?: string | null
  owner?: string | null
  submittedBy?: string
  campaign?: string | null
  caption?: string | null
  driveUrl?: string | null
}

function fmtDate(iso: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

const ApprovalPending = ({
  title = 'Postagem',
  postId = '',
  type = '',
  date = '',
  time = null,
  owner = null,
  submittedBy = '',
  campaign = null,
  caption = null,
  driveUrl = null,
}: Props) => {
  const dateLabel = `${fmtDate(date)}${time ? ` · ${time}` : ''}`
  const approveUrl = `${APP_URL}/?post=${encodeURIComponent(postId)}&action=approve`
  const changesUrl = `${APP_URL}/?post=${encodeURIComponent(postId)}&action=changes`
  return (
    <EmailLayout preview={`👀 ${submittedBy || 'Alguém'} mandou "${title}" pra sua revisão`}>
      <Text style={{ ...styles.kicker, color: '#B45309' }}>Aguardando aprovação</Text>
      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.lead}>
        <strong>{submittedBy || 'Alguém do time'}</strong> finalizou a edição e mandou pra sua revisão.
        Uma olhada rápida e você libera pro agendamento.
      </Text>

      <Section
        style={{
          ...styles.card,
          backgroundColor: '#FFFBEB',
          border: '1px solid #FCD34D',
        }}
      >
        <Text style={styles.rowLabel}>Formato</Text>
        <Text style={styles.row}>{type || '—'}</Text>
        {dateLabel ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCD34D' }} />
            <Text style={styles.rowLabel}>Previsto pra</Text>
            <Text style={styles.row}>{dateLabel}</Text>
          </>
        ) : null}
        {owner ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCD34D' }} />
            <Text style={styles.rowLabel}>Responsável</Text>
            <Text style={styles.row}>{owner}</Text>
          </>
        ) : null}
        {campaign ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCD34D' }} />
            <Text style={styles.rowLabel}>Campanha</Text>
            <Text style={styles.row}>{campaign}</Text>
          </>
        ) : null}
        {caption ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCD34D' }} />
            <Text style={styles.rowLabel}>Legenda proposta</Text>
            <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{caption}</Text>
          </>
        ) : null}
      </Section>

      <Section style={styles.ctaWrap}>
        <Cta href={approveUrl} variant="success">✓ Abrir para aprovar</Cta>
        <Cta href={changesUrl} variant="danger">Pedir alteração</Cta>
      </Section>

      {driveUrl ? (
        <Text style={{ ...styles.body, textAlign: 'center', color: '#7A7290', fontSize: 13 }}>
          Material completo: <a href={driveUrl} style={{ color: '#3D1273' }}>{driveUrl}</a>
        </Text>
      ) : null}
    </EmailLayout>
  )
}

export const template = {
  component: ApprovalPending,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => `👀 Aprovação pendente: ${d?.title ?? 'postagem'}`,
  displayName: 'Aprovação pendente',
  previewData: {
    title: 'Reels: dica prática',
    postId: 'abc-123',
    type: 'Reels',
    date: '2026-07-15',
    time: '18:30',
    owner: 'Ana',
    submittedBy: 'Maria',
    caption: 'Fala galera! Hoje a dica é…',
  },
} satisfies TemplateEntry
