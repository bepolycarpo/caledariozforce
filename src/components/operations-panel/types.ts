/**
 * Tipos de apresentação do Painel de Operações (Onda 6.1).
 *
 * IMPORTANTE: estes tipos vivem apenas na camada de UI. Não são persistidos,
 * não substituem as entidades de origem e não devem ser usados em queries.
 * Existem para permitir que blocos combinem posts, eventos, daily items e
 * missões numa lista uniforme.
 */

export type OpSource = "post" | "daily" | "event" | "mission";

export interface OperationItem {
  id: string;
  source: OpSource;
  sourceLabel: string;
  title: string;
  date: string | null;
  time: string | null;
  responsible: string | null;
  status: string | null;
  completed: boolean;
  overdue: boolean;
  href: string;
  priority: import("@/lib/operational-priority").OperationalPriority;
  isBlocked: boolean;
  blockedReason: string | null;
  nextAction: string | null;
  unblockExpectedAt: string | null;
}

export interface OpsKpis {
  today: number;
  overdue: number;
  doneWeek: number;
  alerts: number;
}

export interface WeeklyIndicators {
  planned: number;
  done: number;
  overdue: number;
  rate: number; // 0..1
}

export interface TeamRow {
  key: string; // nome ou id
  name: string;
  open: number;
  today: number;
  overdue: number;
  doneWeek: number;
}
