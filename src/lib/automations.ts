export type TriggerType =
  | "event_upcoming"
  | "event_created"
  | "event_updated"
  | "post_upcoming"
  | "post_late"
  | "post_created"
  | "post_updated"
  | "daily_pending"
  | "daily_late"
  | "chat_new_message"
  | "review_submitted"
  | "content_approved"
  | "change_requested";

export type AudienceType =
  | "all"
  | "admins"
  | "owners"
  | "event_team"
  | "user"
  | "group";

export type Channel = "history" | "internal" | "push" | "chat" | "whatsapp";

export type AutomationStatus = "active" | "paused" | "disabled";

export const TRIGGER_OPTIONS: { value: TriggerType; label: string; hasOffset: boolean }[] = [
  { value: "event_upcoming", label: "Evento chegando", hasOffset: true },
  { value: "event_created", label: "Evento criado", hasOffset: false },
  { value: "event_updated", label: "Evento alterado", hasOffset: false },
  { value: "post_upcoming", label: "Postagem próxima do horário", hasOffset: true },
  { value: "post_late", label: "Postagem atrasada", hasOffset: true },
  { value: "post_created", label: "Postagem criada", hasOffset: false },
  { value: "post_updated", label: "Postagem alterada", hasOffset: false },
  { value: "daily_pending", label: "Item do Dia a Dia pendente", hasOffset: true },
  { value: "daily_late", label: "Item do Dia a Dia atrasado", hasOffset: true },
  { value: "chat_new_message", label: "Nova mensagem no chat", hasOffset: false },
  { value: "review_submitted", label: "Conteúdo enviado para revisão", hasOffset: false },
  { value: "content_approved", label: "Conteúdo aprovado", hasOffset: false },
  { value: "change_requested", label: "Alteração solicitada", hasOffset: false },
];

export const OFFSET_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "Na hora" },
  { value: 15, label: "15 minutos antes" },
  { value: 30, label: "30 minutos antes" },
  { value: 60, label: "1 hora antes" },
  { value: 120, label: "2 horas antes" },
  { value: 360, label: "6 horas antes" },
  { value: 1440, label: "1 dia antes" },
  { value: 2880, label: "2 dias antes" },
];

export const AUDIENCE_OPTIONS: { value: AudienceType; label: string }[] = [
  { value: "all", label: "Todos os usuários" },
  { value: "admins", label: "Apenas admins" },
  { value: "owners", label: "Responsáveis pelo item" },
  { value: "event_team", label: "Equipe do evento" },
  { value: "user", label: "Usuário específico" },
  { value: "group", label: "Grupo interno" },
];

export const CHANNEL_OPTIONS: { value: Channel; label: string; enabled: boolean; hint?: string }[] = [
  { value: "history", label: "Histórico apenas", enabled: true },
  { value: "internal", label: "Notificação interna", enabled: true },
  { value: "push", label: "Web Push", enabled: true },
  { value: "chat", label: "Chat interno", enabled: true },
  { value: "whatsapp", label: "WhatsApp", enabled: false, hint: "Em breve" },
];

export const SAMPLE_VARS: Record<string, string> = {
  titulo: "Reunião de planejamento",
  data: "10/07/2026",
  hora: "18:30",
  local: "Sede ZFORCE",
  responsavel: "João Silva",
  status: "Agendado",
  tipo: "Reels",
  link: "https://agendazforce.com",
  descricao: "Preparação da pauta semanal da equipe.",
};

export function renderTemplate(text: string, vars: Record<string, string> = {}): string {
  return text.replace(/\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}/g, (_, key) => {
    const v = vars[key];
    return v !== undefined && v !== null ? String(v) : `{{${key}}}`;
  });
}

export function triggerLabel(t: string) {
  return TRIGGER_OPTIONS.find((o) => o.value === t)?.label ?? t;
}
export function audienceLabel(a: string) {
  return AUDIENCE_OPTIONS.find((o) => o.value === a)?.label ?? a;
}
export function channelLabel(c: string) {
  return CHANNEL_OPTIONS.find((o) => o.value === c)?.label ?? c;
}
