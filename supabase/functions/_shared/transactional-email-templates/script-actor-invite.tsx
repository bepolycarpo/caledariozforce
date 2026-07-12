import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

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
  <EmailLayout preview={`🎬 ${invitedBy} te convidou para gravar: ${scriptTitle}`}>
    <Text style={styles.kicker}>Convite para gravar 🎬</Text>
    <Text style={styles.h1}>{scriptTitle}</Text>
    <Text style={styles.lead}>
      {actorName ? <>Olá, <strong>{actorName}</strong>! </> : 'Olá! '}
      <strong>{invitedBy}</strong> quer você atuando neste vídeo da ZFORCE.
    </Text>

    <Section style={styles.card}>
      {date ? (
        <>
          <Text style={styles.rowLabel}>Data prevista</Text>
          <Text style={styles.row}>{date}</Text>
        </>
      ) : null}
      {estimatedDurationMin ? (
        <>
          {date ? <Hr style={styles.hr} /> : null}
          <Text style={styles.rowLabel}>Duração estimada</Text>
          <Text style={styles.row}>{estimatedDurationMin} min</Text>
        </>
      ) : null}
      {scriptExcerpt ? (
        <>
          <Hr style={styles.hr} />
          <Text style={styles.rowLabel}>Trecho do roteiro</Text>
          <Text style={{ ...styles.body, whiteSpace: 'pre-wrap', margin: 0 }}>{scriptExcerpt}</Text>
        </>
      ) : null}
    </Section>

    <Section style={styles.ctaWrap}>
      <Cta href={APP_URL}>Ver roteiro completo</Cta>
    </Section>

    <Text style={{ ...styles.body, textAlign: 'center', color: '#7A7290', fontSize: 13 }}>
      Confirme sua participação abrindo o roteiro no app.
    </Text>
  </EmailLayout>
)

export const template = {
  component: ScriptActorInvite,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: (d: any) => `🎬 Convite para gravar: ${d?.scriptTitle ?? 'novo vídeo'}`,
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
