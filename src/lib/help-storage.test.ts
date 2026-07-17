import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isTutorialFinished,
  loadHelpProgress,
  markTutorialCompleted,
  markTutorialSkipped,
  resetTutorialProgress,
  saveHelpProgress,
} from "./help-storage";

describe("help-storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("retorna null quando não há progresso salvo", () => {
    expect(loadHelpProgress("daily-view", 1, "u1")).toBeNull();
  });

  it("salva e recupera progresso", () => {
    saveHelpProgress("daily-view", 1, { status: "in_progress", updatedAt: "2026-01-01T00:00:00Z" }, "u1");
    expect(loadHelpProgress("daily-view", 1, "u1")?.status).toBe("in_progress");
  });

  it("separa tutoriais por id e versão", () => {
    markTutorialCompleted("agenda", 1, "u1");
    expect(loadHelpProgress("agenda", 1, "u1")?.status).toBe("completed");
    expect(loadHelpProgress("agenda", 2, "u1")).toBeNull();
    expect(loadHelpProgress("daily-view", 1, "u1")).toBeNull();
  });

  it("separa progresso por usuário", () => {
    markTutorialCompleted("agenda", 1, "u1");
    expect(loadHelpProgress("agenda", 1, "u2")).toBeNull();
  });

  it("marca pulado e reinicia", () => {
    markTutorialSkipped("agenda", 1, "u1");
    expect(isTutorialFinished("agenda", 1, "u1")).toBe(true);
    resetTutorialProgress("agenda", 1, "u1");
    expect(isTutorialFinished("agenda", 1, "u1")).toBe(false);
  });

  it("lida com JSON inválido sem lançar", () => {
    localStorage.setItem("zforce:help:u1:agenda:v1", "not json {");
    expect(loadHelpProgress("agenda", 1, "u1")).toBeNull();
  });

  it("lida com localStorage indisponível como noop", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => markTutorialCompleted("agenda", 1, "u1")).not.toThrow();
    spy.mockRestore();
  });

  it("usa 'anon' quando não há usuário", () => {
    markTutorialCompleted("agenda", 1);
    expect(isTutorialFinished("agenda", 1)).toBe(true);
  });
});
