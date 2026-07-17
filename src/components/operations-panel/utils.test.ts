import { describe, expect, it } from "vitest";
import {
  comparePending,
  computeOperationsKpis,
  computeWeeklyIndicators,
  filterOverdueItems,
  filterTodayItems,
  groupItemsByResponsible,
  limitSectionItems,
  sortOperationItems,
  todayISO,
  weekRange,
} from "./utils";
import type { OperationItem } from "./types";

const REF = new Date("2026-07-15T10:00:00-03:00"); // Quarta
const TODAY = todayISO(REF);

function mk(over: Partial<OperationItem>): OperationItem {
  return {
    id: "x",
    source: "post",
    sourceLabel: "Post",
    title: "t",
    date: TODAY,
    time: null,
    responsible: null,
    status: null,
    completed: false,
    overdue: false,
    href: "/",
    priority: "normal",
    isBlocked: false,
    blockedReason: null,
    nextAction: null,
    unblockExpectedAt: null,
    ...over,
  };
}

describe("operations-panel/utils", () => {
  it("weekRange returns Monday to Sunday", () => {
    const { start, end } = weekRange(REF);
    expect(start).toBe("2026-07-13");
    expect(end).toBe("2026-07-19");
  });

  it("filters today and overdue without mutating input", () => {
    const items: OperationItem[] = [
      mk({ id: "a", date: TODAY }),
      mk({ id: "b", date: "2026-07-10", overdue: true }),
      mk({ id: "c", date: TODAY, completed: true }),
    ];
    const before = items.slice();
    expect(filterTodayItems(items, TODAY).map((i) => i.id)).toEqual(["a"]);
    expect(filterOverdueItems(items).map((i) => i.id)).toEqual(["b"]);
    expect(items).toEqual(before);
  });

  it("sortOperationItems: overdue → timed → untimed → completed", () => {
    const items: OperationItem[] = [
      mk({ id: "done", completed: true }),
      mk({ id: "untimed" }),
      mk({ id: "timed", time: "09:00" }),
      mk({ id: "over", overdue: true }),
    ];
    const sorted = sortOperationItems(items).map((i) => i.id);
    expect(sorted).toEqual(["over", "timed", "untimed", "done"]);
  });

  it("computeOperationsKpis counts today/overdue/doneWeek and passes alerts through", () => {
    const items: OperationItem[] = [
      mk({ id: "1", date: TODAY }),
      mk({ id: "2", date: "2026-07-10", overdue: true }),
      mk({ id: "3", date: "2026-07-14", completed: true }),
      mk({ id: "4", date: "2026-06-01", completed: true }), // outra semana
    ];
    const kpi = computeOperationsKpis(items, 4, REF);
    expect(kpi).toEqual({ today: 1, overdue: 1, doneWeek: 1, alerts: 4 });
  });

  it("computeWeeklyIndicators returns planned/done/overdue/rate", () => {
    const items: OperationItem[] = [
      mk({ id: "1", date: "2026-07-13", completed: true }),
      mk({ id: "2", date: "2026-07-14" }),
      mk({ id: "3", date: "2026-07-15", overdue: false }),
      mk({ id: "4", date: "2026-07-15", overdue: true }),
    ];
    const w = computeWeeklyIndicators(items, REF);
    expect(w.planned).toBe(4);
    expect(w.done).toBe(1);
    expect(w.overdue).toBe(1);
    expect(w.rate).toBeCloseTo(0.25);
  });

  it("groupItemsByResponsible aggregates by name and sorts by overdue then open", () => {
    const items: OperationItem[] = [
      mk({ id: "a", responsible: "Ana", overdue: true }),
      mk({ id: "b", responsible: "Ana" }),
      mk({ id: "c", responsible: "Bruno" }),
      mk({ id: "d", responsible: "  " }), // ignorado
      mk({ id: "e", responsible: "Bruno", date: "2026-07-13", completed: true }),
    ];
    const rows = groupItemsByResponsible(items, REF);
    expect(rows.map((r) => r.name)).toEqual(["Ana", "Bruno"]);
    expect(rows[0]).toMatchObject({ open: 2, overdue: 1 });
    expect(rows[1]).toMatchObject({ open: 1, doneWeek: 1 });
  });

  it("limitSectionItems returns at most N without mutation", () => {
    const arr = [1, 2, 3, 4, 5];
    const before = arr.slice();
    expect(limitSectionItems(arr, 2)).toEqual([1, 2]);
    expect(arr).toEqual(before);
  });

  it("comparePending: urgente + bloqueado sobe acima de normal atrasado curto", () => {
    const items: OperationItem[] = [
      mk({ id: "u", priority: "urgent", isBlocked: true, blockedReason: "x" }),
      mk({ id: "n", priority: "normal", date: "2026-07-14", overdue: true }),
    ];
    const out = items.slice().sort((a, b) => comparePending(
      { priority: a.priority, is_blocked: a.isBlocked, date: a.date, completed: a.completed, overdue: a.overdue, title: a.title },
      { priority: b.priority, is_blocked: b.isBlocked, date: b.date, completed: b.completed, overdue: b.overdue, title: b.title },
      TODAY,
    ));
    expect(out.map((x) => x.id)).toEqual(["u", "n"]);
  });
});
