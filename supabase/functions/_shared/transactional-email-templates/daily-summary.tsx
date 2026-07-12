import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

interface PostSummary {
  title: string
  time?: string | null
  type?: string
  owner?: string | null
  status?: string
}

interface Props {
  displayName?: string
  dateLabel?: string
  posts?: PostSummary[]
  recordings?: PostSummary[]
  reviews?: PostSummary[]
  overdueCount?: number
  totalToday?: number
}

const DailySummary = ({
  displayName = 'time ZFORCE',
  dateLabel = '',
  posts = [],
  recordings = [],
  reviews = [],
  overdueCount = 0,
  totalToday = 0,
}: Props) => {
  const nothing = posts.length === 0 && recordings.length === 0 && reviews.length === 0 && overdueCount === 0
  return (
    <EmailLayout
      preview={
        nothing
          ? `${dateLabel} · Dia leve, nada agendado`
          : `${dateLabel} · ${totalToday} postagem(ns)${overdueCount ? ` · ${overdueCount} atrasada(s)` : ''}`
      }
    >
      <Text style={styles.kicker}>Bom dia · {dateLabel}</Text>
      <Text style={styles.h1}>Seu dia na ZFORCE</Text>
      <Text style={styles.lead}>
        {displayName ? <>Oi, <strong>{displayName}</strong>. </> : null}
        {nothing
          ? 'Hoje o calendário está leve — bom momento pra adiantar o que vem pela frente.'
          : 'Um resumo rápido do que precisa da sua atenção hoje.'}
      </Text>

      {!nothing && (
        <Section
          style={{
            ...styles.card,
            display: 'block',
          }}
        >
          <table cellPadding={0} cellSpacing={0} width="100%" style={{ borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td width="33%" align="center" style={{ padding: '4px 0' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#3D1273' }}>{totalToday}</div>
                  <div style={{ fontSize: 11, color: '#7A7290', letterSpacing: 1, textTransform: 'uppercase', fontWeight: 600 }}>
                    Postagens
                  </div>
                </td>
                <td width="33%" align="center" style={{ padding: '4px 0', borderLeft: '1px solid #E4DBEF', borderRight: '1px solid #E4DBEF' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: '#5B1C9E' }}>{recordings.length}</div>
                  <div style={{ fontSize: 11, color: '#7A7290', letterSpacing: 1, textTransform: 'uppercase', fontWeight: 600 }}>
                    Gravações
                  </div>
                </td>
                <td width="33%" align="center" style={{ padding: '4px 0' }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: overdueCount ? '#B91C1C' : '#1F9257' }}>
                    {overdueCount}
                  </div>
                  <div style={{ fontSize: 11, color: '#7A7290', letterSpacing: 1, textTransform: 'uppercase', fontWeight: 600 }}>
                    Atrasadas
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </Section>
      )}

      {posts.length > 0 && (
        <>
          <Text style={{ ...styles.h2, marginTop: 4 }}>📅 Publicações de hoje</Text>
          <Section style={styles.card}>
            {posts.map((p, i) => (
              <div key={i}>
                {i > 0 ? <Hr style={styles.hr} /> : null}
                <Text style={styles.rowLabel}>{p.time ?? 'sem horário'} · {p.type ?? ''}</Text>
                <Text style={styles.row}>
                  <strong>{p.title}</strong>{p.owner ? <> · {p.owner}</> : null}
                </Text>
              </div>
            ))}
          </Section>
        </>
      )}

      {recordings.length > 0 && (
        <>
          <Text style={styles.h2}>🎬 Gravações & produção</Text>
          <Section style={styles.card}>
            {recordings.map((p, i) => (
              <div key={i}>
                {i > 0 ? <Hr style={styles.hr} /> : null}
                <Text style={styles.rowLabel}>{p.status ?? '—'}{p.owner ? ` · ${p.owner}` : ''}</Text>
                <Text style={styles.row}><strong>{p.title}</strong></Text>
              </div>
            ))}
          </Section>
        </>
      )}

      {reviews.length > 0 && (
        <>
          <Text style={styles.h2}>👀 Aguardando revisão</Text>
          <Section style={styles.card}>
            {reviews.map((p, i) => (
              <div key={i}>
                {i > 0 ? <Hr style={styles.hr} /> : null}
                <Text style={styles.rowLabel}>Revisão · {p.owner ?? '—'}</Text>
                <Text style={styles.row}><strong>{p.title}</strong></Text>
              </div>
            ))}
          </Section>
        </>
      )}

      <Section style={styles.ctaWrap}>
        <Cta href={APP_URL}>Abrir a agenda</Cta>
      </Section>
    </EmailLayout>
  )
}

export const template = {
  component: DailySummary,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => {
    const total = d?.totalToday ?? 0
    const overdue = d?.overdueCount ?? 0
    if (!total && !overdue) return `☀️ ${d?.dateLabel ?? 'Hoje'} · dia leve na ZFORCE`
    const parts: string[] = []
    if (total) parts.push(`${total} postagem${total > 1 ? 's' : ''}`)
    if (overdue) parts.push(`${overdue} atrasada${overdue > 1 ? 's' : ''}`)
    return `☀️ ${d?.dateLabel ?? 'Hoje'} · ${parts.join(' · ')}`
  },
  displayName: 'Resumo diário',
  previewData: {
    displayName: 'Maria',
    dateLabel: 'Quinta, 12/07',
    totalToday: 3,
    overdueCount: 1,
    posts: [
      { title: 'Reels: dica prática', time: '11:00', type: 'Reels', owner: 'Ana' },
      { title: 'Story enquete', time: '18:30', type: 'Stories', owner: 'João' },
    ],
    recordings: [{ title: 'Podcast #12 · gravação', status: 'Gravando', owner: 'Estúdio' }],
    reviews: [{ title: 'Vídeo YouTube fim de semana', owner: 'Maria' }],
  },
} satisfies TemplateEntry
