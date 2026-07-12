import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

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

function fmtDate(iso: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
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
  appUrl = APP_URL,
}: Props) => {
  const dateLabel = `${fmtDate(date)}${time ? ` · ${time}` : ''}`
  return (
    <EmailLayout preview={`⏰ ${whenLabel}: ${title} — confirme se está pronto`}>
      <Text style={styles.kicker}>Lembrete · {whenLabel}</Text>
      <Text style={styles.h1}>{title}</Text>
      <Text style={styles.lead}>
        Falta pouco. Dá uma última olhada e garante que legenda, material e responsável estão prontos.
      </Text>

      <Section style={styles.card}>
        <Text style={styles.rowLabel}>Quando</Text>
        <Text style={styles.row}>{dateLabel || '—'}</Text>
        <Hr style={styles.hr} />
        <Text style={styles.rowLabel}>Formato</Text>
        <Text style={styles.row}>{type} · {status}</Text>
        {owner ? (
          <>
            <Hr style={styles.hr} />
            <Text style={styles.rowLabel}>Responsável</Text>
            <Text style={styles.row}>{owner}</Text>
          </>
        ) : null}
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
        <Cta href={appUrl}>Abrir a agenda</Cta>
        {driveUrl ? <Cta href={driveUrl} variant="secondary">Material</Cta> : null}
      </Section>

      <Text style={{ ...styles.body, textAlign: 'center', color: '#7A7290', fontSize: 13 }}>
        Depois de publicar, marque <strong>"Deu tudo certo"</strong> no card.
      </Text>
    </EmailLayout>
  )
}

export const template = {
  component: PostReminderEmail,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => `⏰ ${d?.whenLabel ?? 'Em breve'}: ${d?.title ?? 'postagem'}`,
  displayName: 'Lembrete de postagem',
  previewData: {
    title: 'Reels: dica prática',
    date: '2026-07-01',
    time: '18:30',
    type: 'Reels',
    status: 'Agendado',
    whenLabel: 'em 1 hora',
    caption: 'Fala galera, hoje o papo é sobre…',
  },
} satisfies TemplateEntry
