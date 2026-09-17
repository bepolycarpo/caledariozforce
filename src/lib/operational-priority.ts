/**
 * Onda 6.2 — utilitários puros para prioridade e bloqueio operacional.
 *
 * Reutilizado por posts e daily_items. Sem dependência de React.
 *
 * Regras:
 *  - Prioridade padrão: "normal".
 *  - Valores desconhecidos são normalizados para "normal" (logger no chamador).
 *  - Bloqueio exige motivo não vazio.
 *  - Concluir/reabrir/desbloquear limpa is_blocked, blocked_reason,
 *    next_action e unblock_expected_at.
 *  - Atrasado != bloqueado. Um item pode ser um sem o outro, ambos ou nenhum.
 */

import { createLogger } from "@/lib/logger";
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_WEIGHT,
  daysOverdueFrom,
  normalizeTaskPriority,
  truncateText,
  type TaskPriority,
} from "@/lib/task-core";

const log = createLogger("operational-priority");

/** Alias histórico — a fonte da verdade é `TaskPriority` em task-core. */
export type OperationalPriority = TaskPriority;

export const OPERATIONAL_PRIORITIES: OperationalPriority[] = TASK_PRIORITIES;

const PRIORITY_DESCRIPTION: Record<OperationalPriority, string> = {
  low: "Pode ser realizada depois de itens mais importantes.",
  normal: "Prioridade padrão da operação.",
  high: "Precisa de atenção antes dos itens normais.",
  urgent: "Exige ação imediata.",
};

export function normalizePriority(value: unknown): OperationalPriority {
  return normalizeTaskPriority(value, (invalid) =>
    log.warn("prioridade inválida normalizada para 'normal'", invalid),
  );
}

export function priorityLabel(p: OperationalPriority | string | null | undefined): string {
  return TASK_PRIORITY_LABEL[normalizePriority(p)];
}

export function priorityDescription(p: OperationalPriority | string | null | undefined): string {
  return PRIORITY_DESCRIPTION[normalizePriority(p)];
}

export function priorityWeight(p: OperationalPriority | string | null | undefined): number {
  return TASK_PRIORITY_WEIGHT[normalizePriority(p)];
}

export function comparePriority(
  a: OperationalPriority | string | null | undefined,
  b: OperationalPriority | string | null | undefined,
): number {
  // Retorna negativo se a > b (maior prioridade primeiro).
  return priorityWeight(b) - priorityWeight(a);
}

export function isUrgentPriority(p: OperationalPriority | string | null | undefined): boolean {
  return normalizePriority(p) === "urgent";
}

/* ------------------------------- Bloqueio ------------------------------- */

export interface BlockedState {
  is_blocked: boolean;
  blocked_reason: string | null;
  next_action: string | null;
  unblock_expected_at: string | null;
}

export function isOperationallyBlocked(state: Pick<BlockedState, "is_blocked">): boolean {
  return Boolean(state.is_blocked);
}

/** Retorna erro localizado se estado bloqueado for inválido, senão null. */
export function validateBlockedState(state: Partial<BlockedState>): string | null {
  if (!state.is_blocked) return null;
  const reason = (state.blocked_reason ?? "").trim();
  if (reason.length === 0) return "Informe o motivo do bloqueio.";
  return null;
}

/** Retorna um patch que zera todos os campos de bloqueio. */
export function clearBlockedFields(): BlockedState {
  return {
    is_blocked: false,
    blocked_reason: null,
    next_action: null,
    unblock_expected_at: null,
  };
}

/** Truncamento seguro para exibição do motivo em UI compacta. */
export function formatBlockedReason(reason: string | null | undefined, max = 80): string {
  const s = (reason ?? "").trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

/* ------------------------------- Ordenação ------------------------------ */

export interface PendingSortable {
  priority?: OperationalPriority | string | null;
  is_blocked?: boolean | null;
  completed?: boolean | null;
  overdue?: boolean;
  date?: string | null;
  title?: string;
}

/** Dias de atraso a partir de "YYYY-MM-DD" — 0 se não atrasado ou sem data. */
export function daysOverdue(date: string | null | undefined, today: string): number {
  if (!date || date >= today) return 0;
  // Diferença simples por string funciona para o intervalo típico; conversão só quando precisa.
  const a = Date.parse(`${date}T00:00:00`);
  const b = Date.parse(`${today}T00:00:00`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/**
 * Compara dois itens para a listagem de Pendências.
 *
 * Ordem final:
 *  1. Não concluídos antes de concluídos.
 *  2. Score combinado: prioridade + atraso (bloqueio adiciona peso pequeno).
 *  3. Data mais próxima do vencimento primeiro.
 *  4. Título alfabético.
 *
 * A regra evita que um "urgente futuro" apareça acima de um "alto atrasado
 * há semanas" — pequenos atrasos ficam abaixo de urgência real, mas atrasos
 * longos ganham o topo.
 */
export function comparePending(
  a: PendingSortable,
  b: PendingSortable,
  today: string,
): number {
  const ac = a.completed ? 1 : 0;
  const bc = b.completed ? 1 : 0;
  if (ac !== bc) return ac - bc;

  const scoreA = pendingScore(a, today);
  const scoreB = pendingScore(b, today);
  if (scoreA !== scoreB) return scoreB - scoreA;

  const da = a.date ?? "9999-12-31";
  const db = b.date ?? "9999-12-31";
  if (da !== db) return da < db ? -1 : 1;

  return (a.title ?? "").localeCompare(b.title ?? "");
}

/** Score simples e testável (maior = mais urgente na lista). */
export function pendingScore(a: PendingSortable, today: string): number {
  const w = priorityWeight(a.priority);
  const over = daysOverdue(a.date, today);
  const blockedBoost = a.is_blocked ? 0.5 : 0;
  // Cada dia de atraso vale 1 ponto; prioridade multiplica por 3 pra ganhar peso.
  return w * 3 + over + blockedBoost;
}
