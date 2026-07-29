import {
  cardMeta,
  deriveStatus,
  DAILY_KINDS,
  type DailyItem,
  type DailyKind,
} from "@/lib/daily";
import type {
  DailyKpis,
  DateFilter,
  KindFilter,
  SortKey,
  StatusFilter,
} from "@/components/daily/types";

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function shiftISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function computeKpis(items: DailyItem[]): DailyKpis {
  let total = items.length;
  let inProgress = 0;
  let done = 0;
  let overdue = 0;
  let upcoming = 0;
  const today = todayISO();
  const in7 = shiftISO(7);
  for (const it of items) {
    const st = deriveStatus(it);
    if (st === "in_progress" || st === "new") inProgress++;
    if (st === "done") done++;
    if (st === "overdue") overdue++;
    if (it.date >= today && it.date <= in7 && it.progress < 100) upcoming++;
  }
  return { total, inProgress, done, overdue, upcoming };
}

export interface FilterOptions {
  search: string;
  kindFilter: KindFilter;
  statusFilter: StatusFilter;
  dateFilter: DateFilter;
  responsibleFilter: string;
  hideDone: boolean;
  sort: SortKey;
}

export function filterAndSortItems(items: DailyItem[], opts: FilterOptions): DailyItem[] {
  const q = opts.search.toLowerCase().trim();
  const today = todayISO();
  const in7 = shiftISO(7);
  const start = new Date();
  const monthStart = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-01`;
  const monthEnd = new Date(start.getFullYear(), start.getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  let arr = items.filter((it) => {
    if (opts.kindFilter !== "all" && it.kind !== opts.kindFilter) return false;
    const st = deriveStatus(it);
    if (opts.statusFilter !== "all" && st !== opts.statusFilter) return false;
    if (opts.hideDone && st === "done") return false;
    if (opts.responsibleFilter !== "all" && (it.responsible ?? "") !== opts.responsibleFilter) return false;
    if (opts.dateFilter === "today" && it.date !== today) return false;
    if (opts.dateFilter === "week" && !(it.date >= today && it.date <= in7)) return false;
    if (opts.dateFilter === "month" && !(it.date >= monthStart && it.date <= monthEnd)) return false;
    if (opts.dateFilter === "overdue" && st !== "overdue") return false;
    if (opts.dateFilter === "upcoming" && !(it.date >= today && it.date <= in7 && it.progress < 100)) return false;
    if (q) {
      const hay = [it.title, it.responsible, it.notes, ...cardMeta(it)].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  arr = arr.slice().sort((a, b) => {
    if (opts.sort === "date_desc") return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
    if (opts.sort === "date_asc") return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
    if (opts.sort === "progress_desc") return b.progress - a.progress;
    if (opts.sort === "progress_asc") return a.progress - b.progress;
    return a.title.localeCompare(b.title);
  });
  return arr;
}

export function groupByKind(items: DailyItem[]): Array<{ kind: DailyKind; items: DailyItem[] }> {
  const map = new Map<DailyKind, DailyItem[]>();
  for (const k of DAILY_KINDS) map.set(k, []);
  for (const it of items) {
    const bucket = map.get(it.kind);
    if (bucket) bucket.push(it);
  }

  return DAILY_KINDS.map((k) => ({ kind: k, items: map.get(k)! }));
}

export function collectResponsibleOptions(items: DailyItem[]): string[] {
  const set = new Set<string>();
  for (const it of items) if (it.responsible?.trim()) set.add(it.responsible.trim());
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function countActiveFilters(opts: Omit<FilterOptions, "search" | "sort">): number {
  return (
    (opts.kindFilter !== "all" ? 1 : 0) +
    (opts.statusFilter !== "all" ? 1 : 0) +
    (opts.dateFilter !== "all" ? 1 : 0) +
    (opts.responsibleFilter !== "all" ? 1 : 0) +
    (opts.hideDone ? 1 : 0)
  );
}
