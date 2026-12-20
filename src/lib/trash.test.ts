import { describe, expect, it } from "vitest";
import { daysLeft, restoreRow } from "./trash";

describe("lixeira", () => {
  it("restaura só colunas atuais e zera marcas de aviso enviado", () => {
    const row = restoreRow(
      { id: "p1", title: "Post", status: "para_editar", reminder_1h_sent_at: "2026-12-01", push_late_sent_at: "x", xp_creation_awarded_at: "y", coluna_que_nao_existe: 1, updated_by: "antes" },
      "B",
    );
    expect(row).toEqual({ id: "p1", title: "Post", status: "para_editar", updated_by: "B" });
  });
  it("conta os dias que faltam", () => {
    const now = new Date("2026-12-20T12:00:00Z");
    expect(daysLeft("2026-12-19T12:00:00Z", now)).toBe(29);
    expect(daysLeft("2026-11-01T12:00:00Z", now)).toBe(0);
  });
});
