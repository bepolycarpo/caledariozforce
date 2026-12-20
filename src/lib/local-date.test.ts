import { describe, expect, it } from "vitest";
import { localDateISO } from "./task-core";

describe("localDateISO", () => {
  it("usa o dia local, não o UTC (22h em Brasília continua sendo hoje)", () => {
    const d = new Date(2026, 11, 20, 22, 30); // 20/12, 22h30 no fuso local
    expect(localDateISO(d)).toBe("2026-12-20");
  });
  it("vira o dia só à meia-noite local", () => {
    expect(localDateISO(new Date(2026, 11, 20, 23, 59))).toBe("2026-12-20");
    expect(localDateISO(new Date(2026, 11, 21, 0, 0))).toBe("2026-12-21");
  });
});
