import { describe, it, expect } from "vitest";
import {
  computeKpis,
  filterAndSortItems,
  groupByKind,
  collectResponsibleOptions,
  countActiveFilters,
  todayISO,
  shiftISO,
} from "@/lib/daily-view-utils";
import type { DailyItem } from "@/lib/daily";

function mk(overrides: Partial<DailyItem>): DailyItem {
  return {
    id: overrides.id ?? Math.random().toString(36).slice(2),
    kind: overrides.kind ?? "production",
    title: overrides.title ?? "T",
    date: overrides.date ?? todayISO(),
    responsible: overrides.responsible ?? null,
    notes: overrides.notes ?? null,
    data: overrides.data ?? {},
    progress: overrides.progress ?? 0,
    owner_id: null,
    updated_by: null,
    created_at: "2025-01-01T00:00:00Z",
    updated_at: "2025-01-01T00:00:00Z",
    completed: overrides.completed ?? false,
    completed_at: overrides.completed_at ?? null,
    completed_by: null,
    completion_note: null,
  };
}

describe("daily-view-utils", () => {
  it("computeKpis counts statuses", () => {
    const items = [
      mk({ progress: 100, completed: true }),
      mk({ progress: 50, date: todayISO() }),
      mk({ progress: 0, date: shiftISO(-2) }),
      mk({ progress: 20, date: shiftISO(3) }),
    ];
    const k = computeKpis(items);
    expect(k.total).toBe(4);
    expect(k.done).toBe(1);
    expect(k.overdue).toBe(1);
    expect(k.inProgress).toBeGreaterThanOrEqual(1);
    expect(k.upcoming).toBeGreaterThanOrEqual(1);
  });

  it("filterAndSortItems: hideDone hides completed", () => {
    const items = [mk({ id: "a", progress: 100, completed: true }), mk({ id: "b", progress: 30 })];
    const r = filterAndSortItems(items, {
      search: "",
      kindFilter: "all",
      statusFilter: "all",
      dateFilter: "all",
      responsibleFilter: "all",
      hideDone: true,
      sort: "date_desc",
    });
    expect(r.map((i) => i.id)).toEqual(["b"]);
  });

  it("filterAndSortItems: kind + text search", () => {
    const items = [
      mk({ id: "a", kind: "script", title: "Roteiro Alpha" }),
      mk({ id: "b", kind: "production", title: "Beta" }),
      mk({ id: "c", kind: "script", title: "Gamma" }),
    ];
    const r = filterAndSortItems(items, {
      search: "alpha",
      kindFilter: "script",
      statusFilter: "all",
      dateFilter: "all",
      responsibleFilter: "all",
      hideDone: false,
      sort: "title",
    });
    expect(r.map((i) => i.id)).toEqual(["a"]);
  });

  it("filterAndSortItems: sort by title", () => {
    const items = [mk({ id: "1", title: "B" }), mk({ id: "2", title: "A" })];
    const r = filterAndSortItems(items, {
      search: "",
      kindFilter: "all",
      statusFilter: "all",
      dateFilter: "all",
      responsibleFilter: "all",
      hideDone: false,
      sort: "title",
    });
    expect(r.map((i) => i.title)).toEqual(["A", "B"]);
  });

  it("groupByKind returns all kinds preserving order", () => {
    const items = [mk({ kind: "script" }), mk({ kind: "production" })];
    const g = groupByKind(items);
    expect(g.map((x) => x.kind)).toEqual(["production", "script", "recording_day"]);
  });

  it("collectResponsibleOptions dedups and sorts", () => {
    const r = collectResponsibleOptions([
      mk({ responsible: "Bruno" }),
      mk({ responsible: "Ana" }),
      mk({ responsible: "Bruno" }),
      mk({ responsible: null }),
    ]);
    expect(r).toEqual(["Ana", "Bruno"]);
  });

  it("countActiveFilters", () => {
    expect(
      countActiveFilters({
        kindFilter: "production",
        statusFilter: "all",
        dateFilter: "today",
        responsibleFilter: "all",
        hideDone: true,
      }),
    ).toBe(3);
  });

  it("filterAndSortItems: empty search returns all", () => {
    const items = [mk({ id: "a" }), mk({ id: "b" })];
    const r = filterAndSortItems(items, {
      search: "", kindFilter: "all", statusFilter: "all", dateFilter: "all",
      responsibleFilter: "all", hideDone: false, sort: "date_desc",
    });
    expect(r).toHaveLength(2);
  });

  it("filterAndSortItems: no-match search returns empty", () => {
    const items = [mk({ title: "Alpha" }), mk({ title: "Beta" })];
    const r = filterAndSortItems(items, {
      search: "zzz-nope", kindFilter: "all", statusFilter: "all", dateFilter: "all",
      responsibleFilter: "all", hideDone: false, sort: "date_desc",
    });
    expect(r).toHaveLength(0);
  });

  it("filterAndSortItems: search matches responsible", () => {
    const items = [
      mk({ id: "a", title: "X", responsible: "Fulano" }),
      mk({ id: "b", title: "Y", responsible: "Ciclano" }),
    ];
    const r = filterAndSortItems(items, {
      search: "cicl", kindFilter: "all", statusFilter: "all", dateFilter: "all",
      responsibleFilter: "all", hideDone: false, sort: "title",
    });
    expect(r.map((i) => i.id)).toEqual(["b"]);
  });

  it("filterAndSortItems: does not mutate input array", () => {
    const items = [mk({ id: "1", title: "Z" }), mk({ id: "2", title: "A" })];
    const snapshot = items.slice();
    filterAndSortItems(items, {
      search: "", kindFilter: "all", statusFilter: "all", dateFilter: "all",
      responsibleFilter: "all", hideDone: false, sort: "title",
    });
    expect(items).toEqual(snapshot);
    expect(items[0].id).toBe("1");
  });
});
