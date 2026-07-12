import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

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

function fmtDate(iso: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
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
}: Props) => {
  const dateLabel = `${fmtDate(date)}${time ? ` · ${time}` : ''}`
  return (
    <EmailLayout preview={`Excluída: ${title} (por ${deletedBy || 'alguém do time'})`}>
      <Text style={{ ...styles.kicker, color: '#B91C1C' }}>Postagem excluída</Text>
      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.lead}>
        Excluída{deletedBy ? <> por <strong>{deletedBy}</strong></> : null}
        {deletedAt ? <> em <strong>{deletedAt}</strong></> : null}. Este é o registro do que existia.
      </Text>

      <Section
        style={{
          ...styles.card,
          backgroundColor: '#FEF2F2',
          border: '1px solid #FCA5A5',
        }}
      >
        <Text style={styles.rowLabel}>Estava agendada para</Text>
        <Text style={styles.row}>{dateLabel || '—'}</Text>
        <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
        <Text style={styles.rowLabel}>Formato · Status</Text>
        <Text style={styles.row}>{type} · {status}</Text>
        <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
        <Text style={styles.rowLabel}>Responsável</Text>
        <Text style={styles.row}>{responsible || '—'}</Text>
        {campaign ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={styles.rowLabel}>Campanha</Text>
            <Text style={styles.row}>{campaign}</Text>
          </>
        ) : null}
        {platforms && platforms.length > 0 ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={styles.rowLabel}>Plataformas</Text>
            <Text style={styles.row}>{platforms.join(' · ')}</Text>
          </>
        ) : null}
        {caption ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={styles.rowLabel}>Legenda</Text>
            <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{caption}</Text>
          </>
        ) : null}
        {notes ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={styles.rowLabel}>Notas</Text>
            <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{notes}</Text>
          </>
        ) : null}
        {driveUrl ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={styles.rowLabel}>Material</Text>
            <Text style={styles.row}>{driveUrl}</Text>
          </>
        ) : null}
        {postId ? (
          <>
            <Hr style={{ ...styles.hr, borderColor: '#FCA5A5' }} />
            <Text style={{ ...styles.rowLabel, color: '#B91C1C' }}>ID</Text>
            <Text style={{ ...styles.row, color: '#7A7290', fontSize: 12 }}>{postId}</Text>
          </>
        ) : null}
      </Section>

      <Section style={styles.ctaWrap}>
        <Cta href={APP_URL}>Se foi engano, recadastrar</Cta>
      </Section>
    </EmailLayout>
  )
}

export const template = {
  component: PostDeletedReport,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => `🗑️ Excluída: ${d?.title ?? 'postagem'}`,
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
