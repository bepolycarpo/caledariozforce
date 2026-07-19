import { describe, it, expect } from "vitest";
import {
  xpRequiredForUserLevel,
  calculateUserLevel,
  calculateUserLevelProgress,
  xpRequiredForGuildLevel,
  calculateGuildLevel,
  calculateGuildLevelProgress,
  normalizeUserProgress,
  normalizeGuildProgress,
  normalizeGamificationEvent,
  gamificationEventLabel,
} from "@/lib/gamification";

describe("XP individual", () => {
  it("segue a tabela oficial (nível N: 100·N·(N-1)/2)", () => {
    expect(xpRequiredForUserLevel(1)).toBe(0);
    expect(xpRequiredForUserLevel(2)).toBe(100);
    expect(xpRequiredForUserLevel(3)).toBe(300);
    expect(xpRequiredForUserLevel(4)).toBe(600);
    expect(xpRequiredForUserLevel(5)).toBe(1000);
    expect(xpRequiredForUserLevel(10)).toBe(4500);
  });

  it("calcula nível a partir do XP", () => {
    expect(calculateUserLevel(0)).toBe(1);
    expect(calculateUserLevel(99)).toBe(1);
    expect(calculateUserLevel(100)).toBe(2);
    expect(calculateUserLevel(299)).toBe(2);
    expect(calculateUserLevel(300)).toBe(3);
    expect(calculateUserLevel(4500)).toBe(10);
  });

  it("mantém progresso entre 0 e 1", () => {
    const p = calculateUserLevelProgress(150);
    expect(p.level).toBe(2);
    expect(p.currentLevelXp).toBe(100);
    expect(p.nextLevelXp).toBe(300);
    expect(p.xpIntoLevel).toBe(50);
    expect(p.progress).toBeCloseTo(0.25, 4);
  });

  it("progresso em 0 XP e no limite exato", () => {
    expect(calculateUserLevelProgress(0).progress).toBe(0);
    const exact = calculateUserLevelProgress(100);
    expect(exact.level).toBe(2);
    expect(exact.xpIntoLevel).toBe(0);
    expect(exact.progress).toBe(0);
  });
});

describe("XP guilda", () => {
  it("segue a tabela coletiva (nível N: 500·N·(N-1)/2)", () => {
    expect(xpRequiredForGuildLevel(1)).toBe(0);
    expect(xpRequiredForGuildLevel(2)).toBe(500);
    expect(xpRequiredForGuildLevel(3)).toBe(1500);
    expect(xpRequiredForGuildLevel(10)).toBe(22500);
  });

  it("calcula nível coletivo", () => {
    expect(calculateGuildLevel(0)).toBe(1);
    expect(calculateGuildLevel(499)).toBe(1);
    expect(calculateGuildLevel(500)).toBe(2);
    expect(calculateGuildLevel(22500)).toBe(10);
  });

  it("progresso da guilda", () => {
    const p = calculateGuildLevelProgress(1000);
    expect(p.level).toBe(2);
    expect(p.xpToNextLevel).toBe(500);
    expect(p.progress).toBeCloseTo(0.5, 4);
  });
});

describe("normalizadores", () => {
  it("normaliza user progress com defaults", () => {
    const p = normalizeUserProgress({ total_xp: 250 });
    expect(p.total_xp).toBe(250);
    expect(p.level).toBe(2);
    expect(p.posts_created_count).toBe(0);
  });

  it("normaliza guild progress", () => {
    const p = normalizeGuildProgress({ total_xp: 600 });
    expect(p.level).toBe(2);
  });

  it("descarta evento sem id", () => {
    expect(normalizeGamificationEvent({ event_type: "daily_login" })).toBeNull();
  });

  it("normaliza evento completo", () => {
    const ev = normalizeGamificationEvent({
      id: "a",
      event_type: "post_completed",
      xp_amount: 20,
      guild_xp: 10,
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(ev?.xp_amount).toBe(20);
    expect(ev?.guild_xp).toBe(10);
  });
});

describe("labels", () => {
  it("mapeia tipos conhecidos", () => {
    expect(gamificationEventLabel("daily_login")).toBe("Presença diária");
    expect(gamificationEventLabel("post_completed")).toBe("Postagem concluída");
    expect(gamificationEventLabel("guild_task_completed")).toBe("Tarefa da Guilda concluída");
  });
});
