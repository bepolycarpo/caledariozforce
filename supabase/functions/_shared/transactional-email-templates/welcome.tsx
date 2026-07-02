import * as React from 'npm:react@18.3.1'
import {
  Body,
  Button,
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
  displayName?: string
  siteUrl?: string
}

const WelcomeEmail = ({ displayName = 'time ZForce', siteUrl = 'https://agendazforce.com' }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Bem-vindo(a) ao Calendário ZForce!</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Bem-vindo(a), {displayName}! 👋</Heading>
        <Text style={text}>
          Sua conta no <strong>Calendário ZForce</strong> foi criada com sucesso e já está ativa.
        </Text>
        <Text style={text}>Aqui você pode:</Text>
        <Section style={list}>
          <Text style={item}>📅 Ver e organizar as postagens do time em calendário, semana ou lista.</Text>
          <Text style={item}>🎤 Criar postagens rapidamente com ditado por voz.</Text>
          <Text style={item}>🔔 Receber lembretes automáticos das suas próximas publicações.</Text>
          <Text style={item}>👥 Coordenar equipes, equipamentos e eventos.</Text>
        </Section>
        <Section style={{ textAlign: 'center', margin: '28px 0 8px' }}>
          <Button href={siteUrl} style={button}>Acessar o calendário</Button>
        </Section>
        <Hr style={hr} />
        <Text style={footer}>
          Dica: complete seu perfil (foto, telefone e e-mail do Google Agenda) em <em>Meu perfil</em> para tirar o
          máximo da plataforma.
        </Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: WelcomeEmail,
  subject: 'Bem-vindo(a) ao Calendário ZForce 🎉',
  displayName: 'Boas-vindas',
  previewData: { displayName: 'Maria', siteUrl: 'https://agendazforce.com' },
} satisfies TemplateEntry

const main: React.CSSProperties = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container: React.CSSProperties = { padding: '28px 28px 32px', maxWidth: 560, margin: '0 auto' }
const h1: React.CSSProperties = { color: '#111827', fontSize: 22, margin: '0 0 12px' }
const text: React.CSSProperties = { color: '#374151', fontSize: 15, lineHeight: '22px', margin: '0 0 10px' }
const list: React.CSSProperties = { margin: '8px 0 16px', paddingLeft: 4 }
const item: React.CSSProperties = { color: '#374151', fontSize: 14, lineHeight: '22px', margin: '4px 0' }
const button: React.CSSProperties = {
  backgroundColor: '#dc2626',
  color: '#ffffff',
  padding: '12px 22px',
  borderRadius: 8,
  fontSize: 15,
  fontWeight: 600,
  textDecoration: 'none',
  display: 'inline-block',
}
const hr: React.CSSProperties = { borderColor: '#e5e7eb', margin: '20px 0' }
const footer: React.CSSProperties = { color: '#6b7280', fontSize: 12, lineHeight: '18px' }
