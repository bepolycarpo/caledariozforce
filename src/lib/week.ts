/**
 * Semana de trabalho (segunda a domingo) para a tela "Missões da semana".
 * Funções puras, com datas locais (nunca UTC).
 */
import { localDateISO } from "@/lib/task-core";

export interface WeekDay {
  iso: string; // YYYY-MM-DD
  date: Date;
  weekday: string; // "segunda"
  label: string; // "22/12"
  isToday: boolean;
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Segunda-feira da semana de `d`, à meia-noite local. */
export function startOfWeek(d: Date): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const dow = out.getDay(); // 0 = domingo
  out.setDate(out.getDate() - (dow === 0 ? 6 : dow - 1));
  return out;
}

export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

export function weekDays(weekStart: Date, today: Date = new Date()): WeekDay[] {
  const todayIso = localDateISO(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const iso = localDateISO(date);
    return {
      iso,
      date,
      weekday: WEEKDAYS[date.getDay()],
      label: `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}`,
      isToday: iso === todayIso,
    };
  });
}

/** "22 a 28 de dezembro" ou "29 de dezembro a 4 de janeiro". */
export function weekRangeLabel(weekStart: Date): string {
  const end = addDays(weekStart, 6);
  const month = (d: Date) => d.toLocaleDateString("pt-BR", { month: "long" });
  return weekStart.getMonth() === end.getMonth()
    ? `${weekStart.getDate()} a ${end.getDate()} de ${month(end)}`
    : `${weekStart.getDate()} de ${month(weekStart)} a ${end.getDate()} de ${month(end)}`;
}

interface Dated {
  due_date: string | null;
  status: string;
}

/** Agrupa as missões abertas e concluídas por dia da semana; o resto fica de fora. */
export function groupByDay<T extends Dated>(items: T[], days: WeekDay[]): Record<string, T[]> {
  const out: Record<string, T[]> = Object.fromEntries(days.map((d) => [d.iso, [] as T[]]));
  for (const it of items) {
    if (it.status === "canceled" || !it.due_date) continue;
    if (out[it.due_date]) out[it.due_date].push(it);
  }
  return out;
}

/** Abertas com prazo antes do início da semana (ficaram para trás). */
export function overdueBefore<T extends Dated>(items: T[], weekStartIso: string): T[] {
  return items.filter((it) => it.due_date && it.due_date < weekStartIso && it.status !== "done" && it.status !== "canceled");
}

/** Abertas sem prazo definido. */
export function withoutDate<T extends Dated>(items: T[]): T[] {
  return items.filter((it) => !it.due_date && it.status !== "done" && it.status !== "canceled");
}
