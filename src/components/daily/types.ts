import type { DailyItem, DailyKind, DailyStatus } from "@/lib/daily";

export type DateFilter = "all" | "today" | "week" | "month" | "overdue" | "upcoming";
export type SortKey = "date_desc" | "date_asc" | "progress_desc" | "progress_asc" | "title";
export type ViewMode = "grid" | "list";
export type KindFilter = "all" | DailyKind;
export type StatusFilter = "all" | DailyStatus;

export interface DailyKpis {
  total: number;
  inProgress: number;
  done: number;
  overdue: number;
  upcoming: number;
}

export type { DailyItem, DailyKind, DailyStatus };
