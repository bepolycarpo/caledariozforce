import { useMemo, useState } from "react";
import { normalizeStatus, type Post } from "@/lib/posts";

const toLocalISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export type FilterCompleted = "all" | "open" | "done";

export interface UsePostFilteringResult {
  filterType: string;
  filterStatus: string;
  filterCompleted: string;
  search: string;
  setFilterType: (v: string) => void;
  setFilterStatus: (v: string) => void;
  setFilterCompleted: (v: string) => void;
  setSearch: (v: string) => void;
  filtersActive: boolean;
  clearFilters: () => void;
  filtered: Post[];
  monthPosts: Post[];
  gridPosts: Post[];
  weekPosts: Post[];
  metrics: {
    total: number;
    ideia: number;
    agendado: number;
    concluidos: number;
    concluidosPct: number;
  };
}

export function usePostFiltering(
  posts: Post[],
  currentMonth: Date,
  weekStart: Date,
): UsePostFilteringResult {
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterCompleted, setFilterCompleted] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return posts.filter((p) => {
      if (filterType !== "all" && p.type !== filterType) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (filterCompleted === "done" && !p.completed) return false;
      if (filterCompleted === "open" && p.completed) return false;
      if (q) {
        const hay = [p.title, p.campaign, p.caption, p.owner, p.type, p.status]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filterType, filterStatus, filterCompleted, search]);

  const monthPosts = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
    return filtered.filter((p) => p.date.startsWith(prefix));
  }, [filtered, currentMonth]);

  const gridPosts = useMemo(() => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    const firstDay = new Date(y, m, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const start = new Date(y, m, 1 - startOffset);
    const end = new Date(y, m, totalCells - startOffset);
    const s = toLocalISO(start);
    const e = toLocalISO(end);
    return filtered.filter((p) => p.date >= s && p.date <= e);
  }, [filtered, currentMonth]);

  const weekPosts = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    const s = toLocalISO(weekStart);
    const e = toLocalISO(end);
    return filtered.filter((p) => p.date >= s && p.date <= e);
  }, [filtered, weekStart]);

  const metrics = useMemo(() => {
    const total = monthPosts.length;
    const concluidos = monthPosts.filter((p) => p.completed).length;
    return {
      total,
      ideia: monthPosts.filter((p) => {
        const s = normalizeStatus(p.status);
        return s === "para_comecar" || s === "para_reparar";
      }).length,
      agendado: monthPosts.filter((p) => normalizeStatus(p.status) === "programado").length,
      concluidos,
      concluidosPct: total > 0 ? Math.round((concluidos / total) * 100) : 0,
    };
  }, [monthPosts]);

  const filtersActive =
    filterType !== "all" ||
    filterStatus !== "all" ||
    filterCompleted !== "all" ||
    search.trim() !== "";

  const clearFilters = () => {
    setFilterType("all");
    setFilterStatus("all");
    setFilterCompleted("all");
    setSearch("");
  };

  return {
    filterType,
    filterStatus,
    filterCompleted,
    search,
    setFilterType,
    setFilterStatus,
    setFilterCompleted,
    setSearch,
    filtersActive,
    clearFilters,
    filtered,
    monthPosts,
    gridPosts,
    weekPosts,
    metrics,
  };
}
