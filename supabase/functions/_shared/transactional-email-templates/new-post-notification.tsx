import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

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

function fmtDate(iso: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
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
}: Props) => {
  const dateLabel = `${fmtDate(date)}${time ? ` · ${time}` : ''}`
  return (
    <EmailLayout
      preview={`${dateLabel} · ${type} · ${title}${caption ? ` — ${caption.slice(0, 60)}` : ''}`}
    >
      <Text style={styles.kicker}>Nova postagem</Text>
      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.lead}>
        Cadastrada por <strong>{updatedBy || 'alguém do time'}</strong>. Confere se está tudo redondo.
      </Text>

      <Section style={styles.card}>
        <Text style={styles.rowLabel}>Quando</Text>
        <Text style={styles.row}>{dateLabel || '—'}</Text>
        <Hr style={styles.hr} />
        <Text style={styles.rowLabel}>Formato</Text>
        <Text style={styles.row}>{type} · {status}</Text>
        {campaign ? (
          <>
            <Hr style={styles.hr} />
            <Text style={styles.rowLabel}>Campanha</Text>
            <Text style={styles.row}>{campaign}</Text>
          </>
        ) : null}
        {caption ? (
          <>
            <Hr style={styles.hr} />
            <Text style={styles.rowLabel}>Legenda</Text>
            <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{caption}</Text>
          </>
        ) : null}
      </Section>

      <Section style={styles.ctaWrap}>
        <Cta href={APP_URL}>Abrir no calendário</Cta>
        {driveUrl ? <Cta href={driveUrl} variant="secondary">Ver material</Cta> : null}
      </Section>
    </EmailLayout>
  )
}

export const template = {
  component: NewPostEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => {
    const t = d?.time ? ` ${d.time}` : ''
    const date = d?.date ? fmtDate(d.date) : ''
    return `📅 ${date}${t} · ${d?.type ?? ''} — ${d?.title ?? 'nova postagem'}`.trim()
  },
  displayName: 'Notificação de nova postagem',
  previewData: {
    title: 'Reels: dica prática',
    date: '2026-07-01',
    time: '18:30',
    type: 'Reels',
    status: 'Agendado',
    updatedBy: 'Maria',
    caption: 'Hoje vou contar 3 dicas para você viralizar…',
  },
} satisfies TemplateEntry
