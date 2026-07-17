/**
 * Utilitários puros do Painel de Operações (Onda 6.1).
 *
 * Regras:
 * - Não mutam arrays de entrada.
 * - Não fazem I/O.
 * - Datas sempre no formato "YYYY-MM-DD".
 * - Semana começa na segunda-feira (padrão adotado no restante do projeto,
 *   ver DailyView e agenda).
 */

import type { Post } from "@/lib/posts";
import { isPostOverdue, normalizeStatus } from "@/lib/posts";
import type { DailyItem } from "@/lib/daily";
import type { EventItem } from "@/lib/events";
import type { OperationItem, OpsKpis, TeamRow, WeeklyIndicators } from "./types";
import { normalizePriority, comparePending as comparePendingBase } from "@/lib/operational-priority";

export { comparePendingBase as comparePending };

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Segunda-feira (início) e domingo (fim) da semana da data informada. */
export function weekRange(ref: Date = new Date()): { start: string; end: string } {
  const d = new Date(ref);
  const day = d.getDay(); // 0 dom .. 6 sáb
  const diffToMonday = (day + 6) % 7;
  const start = new Date(d);
  start.setDate(d.getDate() - diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: todayISO(start), end: todayISO(end) };
}

/* --------------------- Normalização para OperationItem -------------------- */

export function postToItem(p: Post): OperationItem {
  return {
    id: `post-${p.id}`,
    source: "post",
    sourceLabel: p.type ?? "Post",
    title: p.title,
    date: p.date ?? null,
    time: p.time ?? null,
    responsible: p.owner ?? null,
    status: normalizeStatus(p.status),
    completed: Boolean(p.completed),
    overdue: isPostOverdue(p),
    href: "/",
    priority: normalizePriority(p.priority),
    isBlocked: Boolean(p.is_blocked),
    blockedReason: p.blocked_reason ?? null,
    nextAction: p.next_action ?? null,
    unblockExpectedAt: p.unblock_expected_at ?? null,
  };
}

export function dailyToItem(it: DailyItem, today: string): OperationItem {
  const completed = Boolean(it.completed);
  const overdue = !completed && !!it.date && it.date < today;
  return {
    id: `daily-${it.id}`,
    source: "daily",
    sourceLabel:
      it.kind === "production" ? "Produção" : it.kind === "script" ? "Roteiro" : "Gravação",
    title: it.title,
    date: it.date ?? null,
    time: null,
    responsible: it.responsible ?? null,
    status: null,
    completed,
    overdue,
    href: "/",
    priority: normalizePriority(it.priority),
    isBlocked: Boolean(it.is_blocked),
    blockedReason: it.blocked_reason ?? null,
    nextAction: it.next_action ?? null,
    unblockExpectedAt: it.unblock_expected_at ?? null,
  };
}

export function eventToItem(e: EventItem, today: string): OperationItem {
  const done = e.status === "concluido" || e.status === "cancelado";
  const overdue = !done && !!e.date && e.date < today;
  return {
    id: `event-${e.id}`,
    source: "event",
    sourceLabel: "Evento",
    title: e.title,
    date: e.date ?? null,
    time: e.time ?? null,
    responsible: e.contact_name ?? null,
    status: e.status ?? null,
    completed: done,
    overdue,
    href: "/",
    priority: "normal",
    isBlocked: false,
    blockedReason: null,
    nextAction: null,
    unblockExpectedAt: null,
  };
}

/* --------------------- Filtros --------------------- */

export function filterTodayItems(items: readonly OperationItem[], today = todayISO()): OperationItem[] {
  return items.filter((i) => !i.completed && i.date === today);
}

export function filterOverdueItems(items: readonly OperationItem[]): OperationItem[] {
  return items.filter((i) => !i.completed && i.overdue);
}

export function filterEventsInNextDays(
  events: readonly EventItem[],
  days = 7,
  ref: Date = new Date(),
): EventItem[] {
  const start = todayISO(ref);
  const endDate = new Date(ref);
  endDate.setDate(ref.getDate() + days);
  const end = todayISO(endDate);
  return events
    .filter((e) => !!e.date && e.date >= start && e.date <= end && e.status !== "cancelado")
    .slice()
    .sort((a, b) => {
      if (a.date! !== b.date!) return a.date! < b.date! ? -1 : 1;
      const at = a.time ?? "";
      const bt = b.time ?? "";
      return at < bt ? -1 : at > bt ? 1 : 0;
    });
}

/* --------------------- Ordenação --------------------- */

/**
 * Ordena para exibição em "Meu Dia": atrasados → com horário → sem horário → concluídos.
 */
export function sortOperationItems(items: readonly OperationItem[]): OperationItem[] {
  const rank = (i: OperationItem): number => {
    if (i.completed) return 3;
    if (i.overdue) return 0;
    if (i.time) return 1;
    return 2;
  };
  return items
    .slice()
    .sort((a, b) => {
      const ra = rank(a);
      const rb = rank(b);
      if (ra !== rb) return ra - rb;
      if (a.time && b.time && a.time !== b.time) return a.time < b.time ? -1 : 1;
      if (a.date && b.date && a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.title.localeCompare(b.title);
    });
}

export function limitSectionItems<T>(items: readonly T[], max = 6): T[] {
  return items.slice(0, max);
}

/* --------------------- KPIs e indicadores --------------------- */

export function computeOperationsKpis(
  items: readonly OperationItem[],
  alerts: number,
  ref: Date = new Date(),
): OpsKpis {
  const today = todayISO(ref);
  const { start, end } = weekRange(ref);
  const today_count = items.filter((i) => !i.completed && i.date === today).length;
  const overdue = items.filter((i) => !i.completed && i.overdue).length;
  const doneWeek = items.filter(
    (i) => i.completed && i.date && i.date >= start && i.date <= end,
  ).length;
  return { today: today_count, overdue, doneWeek, alerts };
}

export function computeWeeklyIndicators(
  items: readonly OperationItem[],
  ref: Date = new Date(),
): WeeklyIndicators {
  const { start, end } = weekRange(ref);
  const inWeek = items.filter((i) => i.date && i.date >= start && i.date <= end);
  const planned = inWeek.length;
  const done = inWeek.filter((i) => i.completed).length;
  const overdue = inWeek.filter((i) => !i.completed && i.overdue).length;
  const rate = planned > 0 ? done / planned : 0;
  return { planned, done, overdue, rate };
}

/* --------------------- Agrupamento por responsável --------------------- */

export function groupItemsByResponsible(
  items: readonly OperationItem[],
  ref: Date = new Date(),
): TeamRow[] {
  const today = todayISO(ref);
  const { start, end } = weekRange(ref);
  const bucket = new Map<string, TeamRow>();
  for (const i of items) {
    const name = (i.responsible ?? "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    let row = bucket.get(key);
    if (!row) {
      row = { key, name, open: 0, today: 0, overdue: 0, doneWeek: 0 };
      bucket.set(key, row);
    }
    if (!i.completed) {
      row.open += 1;
      if (i.date === today) row.today += 1;
      if (i.overdue) row.overdue += 1;
    } else if (i.date && i.date >= start && i.date <= end) {
      row.doneWeek += 1;
    }
  }
  return Array.from(bucket.values()).sort((a, b) => {
    if (b.overdue !== a.overdue) return b.overdue - a.overdue;
    if (b.open !== a.open) return b.open - a.open;
    return a.name.localeCompare(b.name);
  });
}
