import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Section, Text, Hr, styles, APP_URL, Cta } from './brand.tsx'

interface Props {
  actorName?: string
  itemTitle?: string
  itemSource?: string
  itemDate?: string
  daysLate?: number
  note?: string | null
}

function fmtDate(iso?: string): string {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}/${m}/${y}`
}

const OverdueCheckInEmail = ({
  actorName = 'Alguém da guilda',
  itemTitle = 'pendência',
  itemSource = 'Pendência',
  itemDate = '',
  daysLate = 0,
  note = null,
}: Props) => {
  const dateLabel = fmtDate(itemDate)
  return (
    <EmailLayout preview={`${actorName} deu check-in em "${itemTitle}"`}>
      <Text style={styles.kicker}>Check-in em pendência atrasada</Text>
      <Text style={styles.h1}>{actorName} concluiu "{itemTitle}"</Text>
      <Text style={styles.lead}>
        Uma pendência que estava atrasada acabou de ser marcada como concluída após confirmação de senha.
      </Text>

      <Section style={styles.card}>
        <Text style={styles.rowLabel}>Item</Text>
        <Text style={styles.row}>{itemTitle}</Text>
        <Hr style={styles.hr} />
        <Text style={styles.rowLabel}>Origem</Text>
        <Text style={styles.row}>{itemSource}</Text>
        {dateLabel ? (
          <>
            <Hr style={styles.hr} />
            <Text style={styles.rowLabel}>Data original</Text>
            <Text style={styles.row}>{dateLabel}{daysLate > 0 ? ` (atrasado ${daysLate} dia${daysLate === 1 ? '' : 's'})` : ''}</Text>
          </>
        ) : null}
        <Hr style={styles.hr} />
        <Text style={styles.rowLabel}>Confirmado por</Text>
        <Text style={styles.row}>{actorName}</Text>
        {note ? (
          <>
            <Hr style={styles.hr} />
            <Text style={styles.rowLabel}>Observação</Text>
            <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{note}</Text>
          </>
        ) : null}
      </Section>

      <Section style={styles.ctaWrap}>
        <Cta href={APP_URL}>Abrir a agenda</Cta>
      </Section>
    </EmailLayout>
  )
}

export const template = {
  component: OverdueCheckInEmail,
  subject: (d: any) => `✅ ${d?.actorName ?? 'Alguém'} deu check-in em "${d?.itemTitle ?? 'pendência'}"`,
  displayName: 'Check-in de pendência atrasada',
  previewData: {
    actorName: 'Breno',
    itemTitle: 'Reels: dica prática',
    itemSource: 'Post',
    itemDate: '2026-07-10',
    daysLate: 5,
    note: 'Publicado hoje pela manhã.',
  },
} satisfies TemplateEntry
