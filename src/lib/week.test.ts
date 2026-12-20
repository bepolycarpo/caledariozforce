import { describe, expect, it } from "vitest";
import { groupByDay, overdueBefore, startOfWeek, weekDays, weekRangeLabel, withoutDate } from "./week";

describe("semana", () => {
  it("começa na segunda, inclusive quando hoje é domingo", () => {
    expect(startOfWeek(new Date(2026, 11, 20)).getDate()).toBe(14); // domingo 20/12 → segunda 14/12
    expect(startOfWeek(new Date(2026, 11, 22)).getDate()).toBe(21); // terça 22/12 → segunda 21/12
  });
  it("gera 7 dias com rótulos e marca hoje", () => {
    const days = weekDays(new Date(2026, 11, 21), new Date(2026, 11, 23, 22, 30));
    expect(days.map((d) => d.iso)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(days[0].weekday).toBe("segunda");
    expect(days.find((d) => d.isToday)?.iso).toBe("2026-12-23");
  });
  it("descreve a semana, inclusive na virada do mês", () => {
    expect(weekRangeLabel(new Date(2026, 11, 21))).toBe("21 a 27 de dezembro");
    expect(weekRangeLabel(new Date(2026, 11, 28))).toBe("28 de dezembro a 3 de janeiro");
  });
  it("agrupa por dia e separa atrasadas e sem data", () => {
    const days = weekDays(new Date(2026, 11, 21));
    const items = [
      { id: 1, due_date: "2026-12-22", status: "todo" },
      { id: 2, due_date: "2026-12-22", status: "done" },
      { id: 3, due_date: "2026-12-10", status: "todo" },
      { id: 4, due_date: null, status: "in_progress" },
      { id: 5, due_date: "2026-12-23", status: "canceled" },
    ];
    const g = groupByDay(items, days);
    expect(g["2026-12-22"].map((x) => x.id)).toEqual([1, 2]);
    expect(g["2026-12-23"]).toEqual([]);
    expect(overdueBefore(items, "2026-12-21").map((x) => x.id)).toEqual([3]);
    expect(withoutDate(items).map((x) => x.id)).toEqual([4]);
  });
});
