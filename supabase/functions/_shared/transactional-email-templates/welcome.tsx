import * as React from 'npm:react@18.3.1'
import type { TemplateEntry } from './registry.ts'
import { EmailLayout, Cta, Section, Text, Hr, styles, APP_URL } from './brand.tsx'

interface Props {
  displayName?: string
  siteUrl?: string
}

const WelcomeEmail = ({ displayName = 'time ZForce', siteUrl = APP_URL }: Props) => (
  <EmailLayout preview="Sua conta ZFORCE está ativa. Bem-vindo(a) ao time.">
    <Text style={styles.kicker}>Bem-vindo(a)</Text>
    <Text style={styles.h1}>Olá, {displayName} 👋</Text>
    <Text style={styles.lead}>
      Sua conta na ZFORCE já está ativa. Aqui a agenda editorial do time vive num só lugar —
      calendário, ideias, gravações, edições e publicações.
    </Text>

    <Section style={styles.card}>
      <Text style={styles.rowLabel}>O que dá pra fazer</Text>
      <Text style={{ ...styles.row, margin: '6px 0' }}>📅 Ver e organizar postagens em calendário, semana ou lista</Text>
      <Text style={{ ...styles.row, margin: '6px 0' }}>🎤 Criar postagem falando (ditado por voz)</Text>
      <Text style={{ ...styles.row, margin: '6px 0' }}>🔔 Receber lembretes automáticos antes de publicar</Text>
      <Text style={{ ...styles.row, margin: '6px 0' }}>👥 Coordenar equipes, equipamentos e eventos</Text>
      <Text style={{ ...styles.row, margin: '6px 0' }}>📇 Guardar contatos e importar por WhatsApp / cartão</Text>
    </Section>

    <Section style={styles.ctaWrap}>
      <Cta href={siteUrl}>Entrar na ZFORCE</Cta>
    </Section>

    <Text style={{ ...styles.body, textAlign: 'center', color: '#7A7290', fontSize: 13 }}>
      Dica: complete seu perfil (foto, telefone, Google Agenda) em <em>Meu perfil</em> para tirar o máximo da plataforma.
    </Text>
  </EmailLayout>
)

export const template = {
  component: WelcomeEmail,
  subject: 'Bem-vindo(a) à ZFORCE 🎬',
  displayName: 'Boas-vindas',
  previewData: { displayName: 'Maria', siteUrl: APP_URL },
} satisfies TemplateEntry
