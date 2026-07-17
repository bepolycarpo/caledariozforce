import { describe, expect, it } from "vitest";
import {
  clearBlockedFields,
  comparePending,
  comparePriority,
  daysOverdue,
  formatBlockedReason,
  isOperationallyBlocked,
  isUrgentPriority,
  normalizePriority,
  pendingScore,
  priorityLabel,
  priorityWeight,
  validateBlockedState,
} from "./operational-priority";

describe("operational-priority", () => {
  it("normaliza valores válidos e inválidos", () => {
    expect(normalizePriority("high")).toBe("high");
    expect(normalizePriority("normal")).toBe("normal");
    expect(normalizePriority("bogus")).toBe("normal");
    expect(normalizePriority(null)).toBe("normal");
    expect(normalizePriority(undefined)).toBe("normal");
  });

  it("expõe rótulos e pesos consistentes", () => {
    expect(priorityLabel("urgent")).toBe("Urgente");
    expect(priorityLabel("bogus")).toBe("Normal");
    expect(priorityWeight("urgent")).toBeGreaterThan(priorityWeight("high"));
    expect(priorityWeight("high")).toBeGreaterThan(priorityWeight("normal"));
    expect(priorityWeight("normal")).toBeGreaterThan(priorityWeight("low"));
  });

  it("comparePriority coloca a maior prioridade primeiro", () => {
    const arr = ["low", "urgent", "normal", "high"] as const;
    const sorted = [...arr].sort((a, b) => comparePriority(a, b));
    expect(sorted).toEqual(["urgent", "high", "normal", "low"]);
    // não mutou original
    expect(arr).toEqual(["low", "urgent", "normal", "high"]);
  });

  it("isUrgentPriority", () => {
    expect(isUrgentPriority("urgent")).toBe(true);
    expect(isUrgentPriority("high")).toBe(false);
  });

  it("isOperationallyBlocked reflete flag", () => {
    expect(isOperationallyBlocked({ is_blocked: true })).toBe(true);
    expect(isOperationallyBlocked({ is_blocked: false })).toBe(false);
  });

  it("validateBlockedState exige motivo quando bloqueado", () => {
    expect(validateBlockedState({ is_blocked: false })).toBeNull();
    expect(validateBlockedState({ is_blocked: true, blocked_reason: "" })).not.toBeNull();
    expect(validateBlockedState({ is_blocked: true, blocked_reason: "   " })).not.toBeNull();
    expect(validateBlockedState({ is_blocked: true, blocked_reason: "sem áudio" })).toBeNull();
  });

  it("clearBlockedFields limpa tudo", () => {
    expect(clearBlockedFields()).toEqual({
      is_blocked: false,
      blocked_reason: null,
      next_action: null,
      unblock_expected_at: null,
    });
  });

  it("formatBlockedReason trunca", () => {
    expect(formatBlockedReason("x".repeat(50), 20)).toHaveLength(20);
    expect(formatBlockedReason(null)).toBe("");
    expect(formatBlockedReason("curto")).toBe("curto");
  });

  it("daysOverdue calcula diferença em dias", () => {
    expect(daysOverdue("2026-07-10", "2026-07-15")).toBe(5);
    expect(daysOverdue("2026-07-15", "2026-07-15")).toBe(0);
    expect(daysOverdue("2026-07-20", "2026-07-15")).toBe(0);
    expect(daysOverdue(null, "2026-07-15")).toBe(0);
  });

  it("pendingScore aumenta com prioridade, atraso e bloqueio", () => {
    const t = "2026-07-15";
    expect(pendingScore({ priority: "normal", date: t }, t)).toBeLessThan(
      pendingScore({ priority: "urgent", date: t }, t),
    );
    expect(pendingScore({ priority: "high", date: t }, t)).toBeLessThan(
      pendingScore({ priority: "high", date: "2026-07-10" }, t),
    );
    expect(
      pendingScore({ priority: "high", date: t, is_blocked: false }, t),
    ).toBeLessThan(
      pendingScore({ priority: "high", date: t, is_blocked: true }, t),
    );
  });

  it("comparePending: concluído fica por último", () => {
    const t = "2026-07-15";
    const out = [
      { title: "done", priority: "urgent", completed: true },
      { title: "pending", priority: "normal" },
    ].sort((a, b) => comparePending(a, b, t));
    expect(out[0].title).toBe("pending");
    expect(out[1].title).toBe("done");
  });

  it("comparePending: urgente ganha de normal", () => {
    const t = "2026-07-15";
    const out = [
      { title: "n", priority: "normal", date: t },
      { title: "u", priority: "urgent", date: t },
    ].sort((a, b) => comparePending(a, b, t));
    expect(out.map((x) => x.title)).toEqual(["u", "n"]);
  });

  it("comparePending: atraso longo vence urgente sem atraso", () => {
    const t = "2026-07-15";
    const out = [
      { title: "u", priority: "urgent", date: t },
      { title: "h", priority: "high", date: "2026-06-01" },
    ].sort((a, b) => comparePending(a, b, t));
    // 44 dias de atraso + prioridade alta (6) supera urgente sem atraso (9).
    expect(out[0].title).toBe("h");
  });

  it("comparePending: bloqueado aparece à frente de item equivalente não bloqueado", () => {
    const t = "2026-07-15";
    const out = [
      { title: "a", priority: "high", date: t, is_blocked: false },
      { title: "b", priority: "high", date: t, is_blocked: true },
    ].sort((a, b) => comparePending(a, b, t));
    expect(out[0].title).toBe("b");
  });

  it("comparePending: atrasado sem bloqueio vs bloqueado no prazo — atraso longo vence", () => {
    const t = "2026-07-15";
    const out = [
      { title: "no-blk-late", priority: "normal", date: "2026-06-01" },
      { title: "blk-future", priority: "normal", date: "2026-08-01", is_blocked: true, blocked_reason: "x" },
    ].sort((a, b) => comparePending(a, b, t));
    expect(out[0].title).toBe("no-blk-late");
  });

  it("comparePending não muta arrays", () => {
    const t = "2026-07-15";
    const arr = [{ title: "a", priority: "low" }, { title: "b", priority: "urgent" }];
    const copy = arr.slice();
    [...arr].sort((a, b) => comparePending(a, b, t));
    expect(arr).toEqual(copy);
  });
});
