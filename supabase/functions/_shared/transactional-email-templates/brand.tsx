import * as React from 'npm:react@18.3.1'
import {
  Body,
  Container,
  Head,
  Html,
  Preview,
  Section,
  Text,
  Button,
  Hr,
} from 'npm:@react-email/components@0.0.22'

/**
 * Shared brand primitives for ZFORCE transactional emails.
 * Keeps a consistent identity: gradient header, wordmark, CTAs, footer.
 * All colors are inlined hex (from src/index.css HSL tokens) because email
 * clients don't support CSS variables.
 */

export const brand = {
  purpleDeep: '#3D1273',
  purpleMid: '#5B1C9E',
  purpleBright: '#9B44DB',
  ink: '#1A0E29',
  body: '#3F3552',
  muted: '#7A7290',
  surface: '#F8F5FC',
  surfaceAlt: '#F1EAFA',
  border: '#E4DBEF',
  borderStrong: '#CFBEE8',
  white: '#ffffff',
  success: '#1F9257',
  danger: '#B91C1C',
  warning: '#B45309',
}

export const APP_URL = 'https://agendazforce.com'

export const styles = {
  main: {
    backgroundColor: '#ffffff',
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
    margin: 0,
    padding: 0,
  } as React.CSSProperties,
  wrapper: {
    backgroundColor: '#F4EEFA',
    padding: '32px 16px',
    margin: 0,
  } as React.CSSProperties,
  container: {
    maxWidth: 600,
    margin: '0 auto',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    overflow: 'hidden',
    boxShadow: '0 8px 24px rgba(61, 18, 115, 0.08)',
  } as React.CSSProperties,
  headerBar: {
    background:
      'linear-gradient(135deg, #3D1273 0%, #5B1C9E 55%, #9B44DB 100%)',
    padding: '22px 28px',
  } as React.CSSProperties,
  wordmark: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: 4,
    margin: 0,
    lineHeight: '26px',
  } as React.CSSProperties,
  tagline: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    margin: '4px 0 0',
    fontWeight: 600,
  } as React.CSSProperties,
  content: {
    padding: '32px 32px 8px',
  } as React.CSSProperties,
  kicker: {
    color: '#9B44DB',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 2,
    textTransform: 'uppercase',
    margin: '0 0 12px',
  } as React.CSSProperties,
  h1: {
    color: '#1A0E29',
    fontSize: 24,
    fontWeight: 700,
    lineHeight: '30px',
    margin: '0 0 8px',
    letterSpacing: '-0.01em',
  } as React.CSSProperties,
  h2: {
    color: '#1A0E29',
    fontSize: 18,
    fontWeight: 700,
    margin: '0 0 10px',
  } as React.CSSProperties,
  lead: {
    color: '#3F3552',
    fontSize: 15,
    lineHeight: '22px',
    margin: '0 0 20px',
  } as React.CSSProperties,
  body: {
    color: '#3F3552',
    fontSize: 14,
    lineHeight: '22px',
    margin: '0 0 12px',
  } as React.CSSProperties,
  card: {
    backgroundColor: '#F8F5FC',
    border: '1px solid #E4DBEF',
    borderRadius: 12,
    padding: '18px 20px',
    margin: '4px 0 20px',
  } as React.CSSProperties,
  row: {
    color: '#1A0E29',
    fontSize: 14,
    lineHeight: '20px',
    margin: '3px 0',
  } as React.CSSProperties,
  rowLabel: {
    color: '#7A7290',
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: 1,
    textTransform: 'uppercase',
    margin: '0 0 2px',
  } as React.CSSProperties,
  ctaWrap: {
    textAlign: 'center' as const,
    margin: '8px 0 24px',
  } as React.CSSProperties,
  ctaPrimary: {
    backgroundColor: '#3D1273',
    color: '#ffffff',
    padding: '13px 26px',
    borderRadius: 10,
    fontSize: 15,
    fontWeight: 700,
    textDecoration: 'none',
    display: 'inline-block',
    letterSpacing: '0.01em',
    boxShadow: '0 4px 12px rgba(61,18,115,0.28)',
  } as React.CSSProperties,
  ctaSecondary: {
    backgroundColor: '#ffffff',
    color: '#3D1273',
    padding: '11px 22px',
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'none',
    display: 'inline-block',
    border: '1.5px solid #CFBEE8',
    marginLeft: 8,
  } as React.CSSProperties,
  ctaSuccess: {
    backgroundColor: '#1F9257',
    color: '#ffffff',
    padding: '13px 26px',
    borderRadius: 10,
    fontSize: 15,
    fontWeight: 700,
    textDecoration: 'none',
    display: 'inline-block',
    boxShadow: '0 4px 12px rgba(31,146,87,0.28)',
  } as React.CSSProperties,
  ctaDanger: {
    backgroundColor: '#ffffff',
    color: '#B91C1C',
    padding: '11px 22px',
    borderRadius: 10,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: 'none',
    display: 'inline-block',
    border: '1.5px solid #FCA5A5',
    marginLeft: 8,
  } as React.CSSProperties,
  hr: {
    borderColor: '#E4DBEF',
    borderTop: '1px solid #E4DBEF',
    margin: '14px 0',
  } as React.CSSProperties,
  footer: {
    backgroundColor: '#F8F5FC',
    padding: '20px 32px',
    borderTop: '1px solid #E4DBEF',
  } as React.CSSProperties,
  footerText: {
    color: '#7A7290',
    fontSize: 12,
    lineHeight: '18px',
    margin: '0 0 4px',
    textAlign: 'center' as const,
  } as React.CSSProperties,
  footerBrand: {
    color: '#3D1273',
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: 2,
    textAlign: 'center' as const,
    margin: '0 0 6px',
  } as React.CSSProperties,
}

interface LayoutProps {
  preview: string
  kicker?: string
  children: React.ReactNode
  lang?: string
}

export const EmailLayout = ({ preview, children, lang = 'pt-BR' }: LayoutProps) => (
  <Html lang={lang} dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={styles.main}>
      <div style={styles.wrapper}>
        <Container style={styles.container}>
          <Section style={styles.headerBar}>
            <Text style={styles.wordmark}>Z F O R C E</Text>
            <Text style={styles.tagline}>Calendário editorial</Text>
          </Section>
          <Section style={styles.content}>{children}</Section>
          <Section style={styles.footer}>
            <Text style={styles.footerBrand}>Z F O R C E</Text>
            <Text style={styles.footerText}>
              Central editorial do time — agendazforce.com
            </Text>
            <Text style={styles.footerText}>
              Você recebe este e-mail porque está cadastrado como responsável do calendário.
            </Text>
          </Section>
        </Container>
      </div>
    </Body>
  </Html>
)

interface CtaProps {
  href: string
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'success' | 'danger'
}

export const Cta = ({ href, children, variant = 'primary' }: CtaProps) => {
  const style =
    variant === 'success'
      ? styles.ctaSuccess
      : variant === 'danger'
      ? styles.ctaDanger
      : variant === 'secondary'
      ? styles.ctaSecondary
      : styles.ctaPrimary
  return (
    <Button href={href} style={style}>
      {children}
    </Button>
  )
}

export { Section, Text, Hr }
