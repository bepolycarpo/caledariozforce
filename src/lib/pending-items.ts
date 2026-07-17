/**
 * Onda 6.3 — Utilitários puros da Visão de Pendências.
 *
 * Deriva pendências de OperationItem (posts + daily items). Não persiste,
 * não muta arrays de entrada, não faz I/O.
 *
 * Um item é pendência quando NÃO está concluído E:
 *   - está atrasado; OU
 *   - possui prioridade urgent; OU
 *   - está bloqueado; OU
 *   - não possui responsável; OU
 *   - não possui data.
 *
 * Prioridade high NÃO entra sozinha — só influencia ordenação.
 */

import type { OperationItem } from "@/components/operations-panel/types";
import {
  comparePending,
  isUrgentPriority,
  normalizePriority,
  type OperationalPriority,
} from "@/lib/operational-priority";

export type PendingSourceFilter = "all" | "post" | "daily";
export type PendingSituationFilter =
  | "all"
  | "urgent"
  | "blocked"
  | "overdue"
  | "unassigned"
  | "undated";
export type PendingPriorityFilter = "all" | OperationalPriority;

export interface PendingFilters {
  situation: PendingSituationFilter;
  priority: PendingPriorityFilter;
  source: PendingSourceFilter;
  responsible: string; // "all" ou nome (case-insensitive)
  search: string;
}

export const EMPTY_PENDING_FILTERS: PendingFilters = {
  situation: "all",
  priority: "all",
  source: "all",
  responsible: "all",
  search: "",
};

export type PendingSort =
  | "importance"
  | "overdue-desc"
  | "due-asc"
  | "responsible"
  | "title";

/** Um item pertence ao universo de pendências. */
export function isPendingItem(item: OperationItem): boolean {
  if (item.completed) return false;
  if (item.source !== "post" && item.source !== "daily") return false;
  if (item.overdue) return true;
  if (item.isBlocked) return true;
  if (isUrgentPriority(item.priority)) return true;
  if (!item.responsible || item.responsible.trim() === "") return true;
  if (!item.date) return true;
  return false;
}

/** Extrai o universo de pendências a partir de OperationItems. */
export function collectPendingItems(items: readonly OperationItem[]): OperationItem[] {
  return items.filter(isPendingItem);
}

/* --------------------------- Busca e filtros --------------------------- */

function normalize(s: string | null | undefined): string {
  return (s ?? "")
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchPendingItems(items: readonly OperationItem[], query: string): OperationItem[] {
  const q = normalize(query);
  if (!q) return items.slice();
  return items.filter((i) => {
    const haystack = [
      i.title,
      i.responsible,
      i.blockedReason,
      i.nextAction,
      i.sourceLabel,
    ]
      .map(normalize)
      .join(" ");
    return haystack.includes(q);
  });
}

export function filterPendingItems(
  items: readonly OperationItem[],
  filters: PendingFilters,
): OperationItem[] {
  const resp = filters.responsible;
  const respKey = resp === "all" ? null : normalize(resp);
  return items.filter((i) => {
    if (filters.source !== "all" && i.source !== filters.source) return false;
    if (filters.priority !== "all" && normalizePriority(i.priority) !== filters.priority) return false;
    if (respKey !== null && normalize(i.responsible) !== respKey) return false;
    switch (filters.situation) {
      case "urgent":
        if (!isUrgentPriority(i.priority)) return false;
        break;
      case "blocked":
        if (!i.isBlocked) return false;
        break;
      case "overdue":
        if (!i.overdue) return false;
        break;
      case "unassigned":
        if (i.responsible && i.responsible.trim() !== "") return false;
        break;
      case "undated":
        if (i.date) return false;
        break;
      default:
        break;
    }
    return true;
  });
}

/* --------------------------- Ordenação --------------------------- */

export function sortPendingItems(
  items: readonly OperationItem[],
  sort: PendingSort,
  today: string,
): OperationItem[] {
  const arr = items.slice();
  switch (sort) {
    case "overdue-desc":
      return arr.sort((a, b) => {
        const da = a.date && a.date < today ? today.localeCompare(a.date) : 0;
        const db = b.date && b.date < today ? today.localeCompare(b.date) : 0;
        // dias em atraso: quanto menor a.date, maior o atraso
        const oa = a.overdue && a.date ? daysBetween(a.date, today) : 0;
        const ob = b.overdue && b.date ? daysBetween(b.date, today) : 0;
        if (oa !== ob) return ob - oa;
        return a.title.localeCompare(b.title);
        void da; void db;
      });
    case "due-asc":
      return arr.sort((a, b) => {
        const da = a.date ?? "9999-12-31";
        const db = b.date ?? "9999-12-31";
        if (da !== db) return da < db ? -1 : 1;
        return a.title.localeCompare(b.title);
      });
    case "responsible":
      return arr.sort((a, b) => {
        const ra = normalize(a.responsible) || "~";
        const rb = normalize(b.responsible) || "~";
        if (ra !== rb) return ra < rb ? -1 : 1;
        return a.title.localeCompare(b.title);
      });
    case "title":
      return arr.sort((a, b) => a.title.localeCompare(b.title));
    case "importance":
    default:
      return arr.sort((a, b) =>
        comparePending(
          { priority: a.priority, is_blocked: a.isBlocked, date: a.date, completed: a.completed, overdue: a.overdue, title: a.title },
          { priority: b.priority, is_blocked: b.isBlocked, date: b.date, completed: b.completed, overdue: b.overdue, title: b.title },
          today,
        ),
      );
  }
}

function daysBetween(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00`);
  const tb = Date.parse(`${b}T00:00:00`);
  if (Number.isNaN(ta) || Number.isNaN(tb)) return 0;
  return Math.round((tb - ta) / 86_400_000);
}

/* --------------------------- Resumo --------------------------- */

export interface PendingSummary {
  total: number;
  urgent: number;
  blocked: number;
  overdue: number;
  unassigned: number;
  undated: number;
}

export function computePendingSummary(items: readonly OperationItem[]): PendingSummary {
  const s: PendingSummary = { total: 0, urgent: 0, blocked: 0, overdue: 0, unassigned: 0, undated: 0 };
  for (const i of items) {
    s.total += 1;
    if (isUrgentPriority(i.priority)) s.urgent += 1;
    if (i.isBlocked) s.blocked += 1;
    if (i.overdue) s.overdue += 1;
    if (!i.responsible || i.responsible.trim() === "") s.unassigned += 1;
    if (!i.date) s.undated += 1;
  }
  return s;
}

/** Lista ordenada e única de responsáveis observados. */
export function collectPendingResponsibles(items: readonly OperationItem[]): string[] {
  const set = new Map<string, string>();
  for (const i of items) {
    const name = (i.responsible ?? "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!set.has(key)) set.set(key, name);
  }
  return Array.from(set.values()).sort((a, b) => a.localeCompare(b));
}

/* --------------------------- Query params --------------------------- */

const VALID_SITUATIONS: readonly PendingSituationFilter[] = [
  "all", "urgent", "blocked", "overdue", "unassigned", "undated",
];
const VALID_SOURCES: readonly PendingSourceFilter[] = ["all", "post", "daily"];

export function parsePendingQueryParams(params: URLSearchParams): Partial<PendingFilters> {
  const out: Partial<PendingFilters> = {};
  const f = params.get("filter");
  if (f && (VALID_SITUATIONS as readonly string[]).includes(f)) {
    out.situation = f as PendingSituationFilter;
  }
  const s = params.get("source");
  if (s && (VALID_SOURCES as readonly string[]).includes(s)) {
    out.source = s as PendingSourceFilter;
  }
  return out;
}

export function countActiveFilters(filters: PendingFilters): number {
  let n = 0;
  if (filters.situation !== "all") n += 1;
  if (filters.priority !== "all") n += 1;
  if (filters.source !== "all") n += 1;
  if (filters.responsible !== "all") n += 1;
  if (filters.search.trim() !== "") n += 1;
  return n;
}
