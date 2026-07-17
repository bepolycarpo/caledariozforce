import { describe, expect, it } from "vitest";
import { levelForXp, progressWithinLevel, xpForLevel } from "./user-xp";

describe("user-xp", () => {
  it("mapeia XP para nível conforme a fórmula do servidor", () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(399)).toBe(2);
    expect(levelForXp(400)).toBe(3);
    expect(levelForXp(900)).toBe(4);
  });

  it("XP acumulado por nível cresce quadraticamente", () => {
    expect(xpForLevel(1)).toBe(0);
    expect(xpForLevel(2)).toBe(100);
    expect(xpForLevel(3)).toBe(400);
    expect(xpForLevel(4)).toBe(900);
  });

  it("progresso interno fica entre 0 e 1", () => {
    expect(progressWithinLevel(0)).toBe(0);
    expect(progressWithinLevel(50)).toBeCloseTo(0.5, 5);
    expect(progressWithinLevel(100)).toBe(0);
    expect(progressWithinLevel(250)).toBeCloseTo(0.5, 5);
  });
});
