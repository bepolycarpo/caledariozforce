/**
 * Núcleo compartilhado de regras de tarefa (Onda 8.0 — simplificação).
 *
 * Antes desta camada, cada domínio (posts, daily, tarefas pessoais, tarefas da
 * guilda, checklist operacional, checklists da equipe, missões) reescrevia as
 * mesmas regras: rótulos de prioridade, ordem de exibição, "está atrasado?" e
 * cálculo de progresso. Aqui elas existem uma única vez.
 *
 * Regras preservadas (comportamento idêntico ao anterior):
 *  - Prioridades: low | normal | high | urgent, padrão "normal".
 *  - Ordem de exibição: urgente (0) → alta (1) → normal (2) → baixa (3).
 *  - Peso de urgência (score): low 0 → urgent 3.
 *  - Atrasado != bloqueado != concluído. Concluído nunca está atrasado.
 *
 * Sem dependência de React e sem efeitos colaterais — 100% testável.
 */

export type TaskPriority = "low" | "normal" | "high" | "urgent";

export const TASK_PRIORITIES: TaskPriority[] = ["low", "normal", "high", "urgent"];

/** Rótulos em português usados em todo o app. */
export const TASK_PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
};

/** Ordem de exibição em listas (menor primeiro = aparece antes). */
export const TASK_PRIORITY_ORDER: Record<TaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

/** Peso numérico para score de urgência (maior = mais importante). */
export const TASK_PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  low: 0,
  normal: 1,
  high: 2,
  urgent: 3,
};

export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === "string" && (TASK_PRIORITIES as string[]).includes(value);
}

/**
 * Normaliza qualquer valor para uma prioridade válida.
 * `onInvalid` permite que o chamador registre o valor inesperado (log).
 */
export function normalizeTaskPriority(
  value: unknown,
  onInvalid?: (value: unknown) => void,
): TaskPriority {
  if (isTaskPriority(value)) return value;
  if (value != null && value !== "") onInvalid?.(value);
  return "normal";
}

export function taskPriorityLabel(value: unknown): string {
  return TASK_PRIORITY_LABEL[normalizeTaskPriority(value)];
}

export function taskPriorityOrder(value: unknown): number {
  return TASK_PRIORITY_ORDER[normalizeTaskPriority(value)];
}

export function taskPriorityWeight(value: unknown): number {
  return TASK_PRIORITY_WEIGHT[normalizeTaskPriority(value)];
}

/* ------------------------------- Datas ---------------------------------- */

/** Data local no formato "YYYY-MM-DD" (nunca UTC — evita virar o dia errado). */
export function localDateISO(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Compara uma data "YYYY-MM-DD" com o dia local de referência. */
export function isSameLocalDay(dateStr: string | null | undefined, ref: Date): boolean {
  if (!dateStr) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  return y === ref.getFullYear() && m - 1 === ref.getMonth() && d === ref.getDate();
}

/**
 * Limite de vencimento a partir de data + hora opcionais.
 * Sem hora, o limite é o fim do dia (23:59:59) — a tarefa só atrasa no dia seguinte.
 */
export function resolveDeadline(
  date: string | null | undefined,
  time?: string | null,
): Date | null {
  if (!date) return null;
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return null;
  if (time) {
    const parsed = new Date(`${date}T${time.slice(0, 5)}:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return new Date(y, m - 1, d, 23, 59, 59);
}

/** Regra única de atraso: não concluído + limite já passou. */
export function isDeadlineOverdue(
  deadline: Date | null,
  completed: boolean,
  now: Date = new Date(),
): boolean {
  if (completed || !deadline) return false;
  return Number.isFinite(deadline.getTime()) && deadline.getTime() < now.getTime();
}

/** Dias de atraso a partir de "YYYY-MM-DD" — 0 se não atrasado ou sem data. */
export function daysOverdueFrom(date: string | null | undefined, today: string): number {
  if (!date || date >= today) return 0;
  const a = Date.parse(`${date}T00:00:00`);
  const b = Date.parse(`${today}T00:00:00`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/* ------------------------------ Progresso -------------------------------- */

/** Percentual inteiro de conclusão (0 quando não há itens). */
export function completionPercent(completed: number, total: number): number {
  if (!total) return 0;
  return Math.round((completed / total) * 100);
}

/** Conta quantos itens satisfazem o predicado — açúcar para resumos. */
export function countBy<T>(items: readonly T[], predicate: (item: T) => boolean): number {
  let n = 0;
  for (const item of items) if (predicate(item)) n++;
  return n;
}

/* -------------------------------- Texto ---------------------------------- */

/** Normalização para busca: sem acento, minúsculas. */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Truncamento seguro para exibição em UI compacta. */
export function truncateText(value: string | null | undefined, max = 80): string {
  const s = (value ?? "").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}
