import { describe, expect, it } from "vitest";
import { daysLate, missionsToAlert, signatureMatches } from "./mission-alert";

const me = "u1";
const m = (id: string, due: string | null, extra: Record<string, unknown> = {}) => ({
  id, title: id, due_date: due, status: "todo", owner_id: me, created_by: "x", collaborator_ids: [] as string[], ...extra,
});

describe("alerta de missões", () => {
  it("pega só as minhas, com prazo até hoje e abertas, das mais atrasadas primeiro", () => {
    const list = [
      m("hoje", "2026-12-20"),
      m("atrasada", "2026-12-15"),
      m("amanha", "2026-12-21"),
      m("feita", "2026-12-18", { status: "done" }),
      m("outra pessoa", "2026-12-18", { owner_id: "u2" }),
      m("colaboro", "2026-12-19", { owner_id: "u2", collaborator_ids: [me] }),
      m("criei sem dono", "2026-12-19", { owner_id: null, created_by: me }),
      m("sem data", null),
    ];
    expect(missionsToAlert(list, me, "2026-12-20").map((x) => x.id)).toEqual(["atrasada", "colaboro", "criei sem dono", "hoje"]);
  });
  it("aceita o nome inteiro ou o primeiro nome, sem acento e sem maiúscula", () => {
    expect(signatureMatches("Bê", ["Bê Polycarpo"])).toBe(true);
    expect(signatureMatches("be", ["Bê Polycarpo"])).toBe(true);
    expect(signatureMatches("  BÊ   POLYCARPO ", ["Bê Polycarpo"])).toBe(true);
    expect(signatureMatches("Markim", ["Bê Polycarpo"])).toBe(false);
    expect(signatureMatches("", ["Bê"])).toBe(false);
    expect(signatureMatches("breno", [null, "Breno Silva"])).toBe(true);
  });
  it("conta dias de atraso", () => {
    expect(daysLate("2026-12-15", "2026-12-20")).toBe(5);
    expect(daysLate("2026-12-20", "2026-12-20")).toBe(0);
  });
});
