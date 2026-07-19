/**
 * Centraliza chaves de storage e nomes de eventos globais usados pelo app.
 *
 * Regra: nunca hardcode `"zforces:..."`, `"zforce:..."` ou `window.addEventListener("zforce:...")`
 * em componentes. Importe daqui — se a chave mudar, muda em um lugar só e todos
 * os consumidores (leitura, escrita, migração, testes) continuam alinhados.
 *
 * Convenções:
 * - Prefixo `zforces:` (histórico) para chaves de preferências e drafts.
 * - Prefixo `zforce:` (novo) para chaves de features/domínio (help, daily, mission).
 * - Eventos globais sempre em `zforce:<verbo>` no CustomEvent.
 */

export const STORAGE_KEYS = {
  /** Última janela de lembrete escolhida pelo usuário (horas). */
  reminderHours: "zforces:reminderHours",
  /** Último usuário que editou uma postagem (auto-preenchimento). */
  lastUser: "zforces:lastUser",
  /** Preferência de tema (light/dark). */
  theme: "zforces:theme",
  /** Draft em edição do PostDialog. */
  postDraft: "zforces:post-draft",
  /** Lembretes já disparados (dedupe). */
  remindersFired: "zforces:reminders-fired",
  /** Notificações persistidas localmente. */
  notifications: "zforces:notifications",
  /** Timestamp da última leitura de notificações. */
  notificationsLastRead: "zforces:notifications:lastRead",
  /** Dispensa do card de "overdue check-in". */
  overdueDismissed: "zforces:overdue-dismissed",
  /** Estado "esconder concluídos" do Dia a Dia. */
  dailyHideDone: "zforce:daily:hideDone",
  /** Silenciamento do banner de missões da guilda. */
  missionSilenced: "zforce:mission:silenced",
  /** Sidebar do desktop recolhida (rail com ícones). */
  sidebarCollapsed: "zforce:sidebar:collapsed",
} as const;

/**
 * Base para chaves de tutoriais/onboarding — o formato completo é
 * `zforce:help:{owner}:{tutorialId}:v{version}` e é montado por help-storage.ts.
 */
export const HELP_KEY_PREFIX = "zforce:help";

export const APP_EVENTS = {
  /** Solicita que a app volte à Home (calendário do mês, hoje). */
  goHome: "zforce:go-home",
} as const;

export type AppEventName = (typeof APP_EVENTS)[keyof typeof APP_EVENTS];

/** Dispara um evento global tipado. */
export function dispatchAppEvent(name: AppEventName): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(name));
}
