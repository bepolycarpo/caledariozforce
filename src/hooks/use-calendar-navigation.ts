import { useCallback, useMemo, useState } from "react";

const toLocalISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function startOfWeek(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - r.getDay());
  return r;
}

export type NavMode = "month" | "week" | "other";

export interface UseCalendarNavigationResult {
  currentMonth: Date;
  weekStart: Date;
  setCurrentMonth: (d: Date) => void;
  setWeekStart: (d: Date) => void;
  goPrev: () => void;
  goNext: () => void;
  goToday: () => void;
  monthLabel: string;
  weekLabel: string;
  monthTag: string;
  weekTag: string;
  toLocalISO: (d: Date) => string;
}

export function useCalendarNavigation(mode: NavMode): UseCalendarNavigationResult {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));

  const goPrev = useCallback(() => {
    if (mode === "week") {
      setWeekStart((prev) => {
        const d = new Date(prev);
        d.setDate(d.getDate() - 7);
        return d;
      });
    } else {
      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    }
  }, [mode]);

  const goNext = useCallback(() => {
    if (mode === "week") {
      setWeekStart((prev) => {
        const d = new Date(prev);
        d.setDate(d.getDate() + 7);
        return d;
      });
    } else {
      setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    }
  }, [mode]);

  const goToday = useCallback(() => {
    setCurrentMonth(new Date());
    setWeekStart(startOfWeek(new Date()));
  }, []);

  const monthLabel = useMemo(
    () => currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }),
    [currentMonth],
  );

  const weekLabel = useMemo(() => {
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    const f = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    return `${f(weekStart)} – ${f(end)}`;
  }, [weekStart]);

  const monthTag = useMemo(
    () => `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`,
    [currentMonth],
  );
  const weekTag = useMemo(() => `semana_${toLocalISO(weekStart)}`, [weekStart]);

  return {
    currentMonth,
    weekStart,
    setCurrentMonth,
    setWeekStart,
    goPrev,
    goNext,
    goToday,
    monthLabel,
    weekLabel,
    monthTag,
    weekTag,
    toLocalISO,
  };
}
