import { describe, it, expect } from "vitest";
import {
  buildChecklistPositionUpdates,
  canCompleteParentFromChecklist,
  computeChecklistProgress,
  hasIncompleteRequiredItems,
  isChecklistEmpty,
  moveChecklistItem,
  normalizeChecklistItem,
  sanitizeChecklistTitle,
  sortChecklistItems,
  summarizeChecklistProgress,
  validateChecklistTitle,
  type OperationalChecklistItem,
} from "./operational-checklist";

function makeItem(overrides: Partial<OperationalChecklistItem> = {}): OperationalChecklistItem {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    postId: null,
    dailyItemId: null,
    title: "Etapa",
    isCompleted: false,
    position: 0,
    isRequired: false,
    completedAt: null,
    completedBy: null,
    createdBy: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("operational-checklist utils", () => {
  it("sortChecklistItems ordena por position e depois createdAt", () => {
    const items = [
      makeItem({ id: "a", position: 2 }),
      makeItem({ id: "b", position: 0 }),
      makeItem({ id: "c", position: 1 }),
    ];
    expect(sortChecklistItems(items).map((i) => i.id)).toEqual(["b", "c", "a"]);
  });

  it("sortChecklistItems não muta a entrada", () => {
    const items = [makeItem({ id: "a", position: 2 }), makeItem({ id: "b", position: 0 })];
    const copy = [...items];
    sortChecklistItems(items);
    expect(items).toEqual(copy);
  });

  it("computeChecklistProgress vazio retorna 0", () => {
    const p = computeChecklistProgress([]);
    expect(p).toEqual({
      total: 0, completed: 0, pending: 0, percent: 0,
      requiredTotal: 0, requiredCompleted: 0, hasRequiredPending: false,
    });
  });

  it("computeChecklistProgress parcial", () => {
    const items = [
      makeItem({ isCompleted: true }),
      makeItem({ isCompleted: false }),
      makeItem({ isCompleted: false }),
    ];
    const p = computeChecklistProgress(items);
    expect(p.percent).toBe(33);
    expect(p.pending).toBe(2);
  });

  it("computeChecklistProgress completo = 100", () => {
    const items = [makeItem({ isCompleted: true }), makeItem({ isCompleted: true })];
    expect(computeChecklistProgress(items).percent).toBe(100);
  });

  it("hasIncompleteRequiredItems detecta obrigatórias pendentes", () => {
    expect(hasIncompleteRequiredItems([makeItem({ isRequired: true, isCompleted: false })])).toBe(true);
    expect(hasIncompleteRequiredItems([makeItem({ isRequired: true, isCompleted: true })])).toBe(false);
    expect(hasIncompleteRequiredItems([makeItem({ isRequired: false })])).toBe(false);
  });

  it("canCompleteParentFromChecklist respeita obrigatórias", () => {
    expect(canCompleteParentFromChecklist([])).toBe(true);
    expect(canCompleteParentFromChecklist([makeItem({ isRequired: true, isCompleted: false })])).toBe(false);
    expect(canCompleteParentFromChecklist([makeItem({ isRequired: true, isCompleted: true })])).toBe(true);
    expect(canCompleteParentFromChecklist([makeItem({ isCompleted: false })])).toBe(true);
  });

  it("sanitizeChecklistTitle limpa espaços", () => {
    expect(sanitizeChecklistTitle("  ola   mundo  ")).toBe("ola mundo");
  });

  it("validateChecklistTitle rejeita vazio", () => {
    expect(validateChecklistTitle("")).toBeTruthy();
    expect(validateChecklistTitle("   ")).toBeTruthy();
    expect(validateChecklistTitle("ok")).toBeNull();
  });

  it("moveChecklistItem para cima e para baixo", () => {
    const items = [
      makeItem({ id: "a", position: 0 }),
      makeItem({ id: "b", position: 1 }),
      makeItem({ id: "c", position: 2 }),
    ];
    expect(moveChecklistItem(items, 1, "up").map((i) => i.id)).toEqual(["b", "a", "c"]);
    expect(moveChecklistItem(items, 1, "down").map((i) => i.id)).toEqual(["a", "c", "b"]);
  });

  it("moveChecklistItem não passa dos limites", () => {
    const items = [makeItem({ id: "a", position: 0 }), makeItem({ id: "b", position: 1 })];
    expect(moveChecklistItem(items, 0, "up").map((i) => i.id)).toEqual(["a", "b"]);
    expect(moveChecklistItem(items, 1, "down").map((i) => i.id)).toEqual(["a", "b"]);
  });

  it("moveChecklistItem não muta a entrada", () => {
    const items = [makeItem({ id: "a", position: 0 }), makeItem({ id: "b", position: 1 })];
    const copy = [...items];
    moveChecklistItem(items, 0, "down");
    expect(items).toEqual(copy);
  });

  it("buildChecklistPositionUpdates só retorna diffs", () => {
    const a = makeItem({ id: "a", position: 0 });
    const b = makeItem({ id: "b", position: 1 });
    const updates = buildChecklistPositionUpdates([a, b], [b, a]);
    expect(updates).toEqual([
      { id: "b", position: 0 },
      { id: "a", position: 1 },
    ]);
  });

  it("isChecklistEmpty", () => {
    expect(isChecklistEmpty([])).toBe(true);
    expect(isChecklistEmpty([makeItem()])).toBe(false);
  });

  it("summarizeChecklistProgress texto", () => {
    expect(summarizeChecklistProgress([])).toBe("Sem checklist");
    expect(summarizeChecklistProgress([makeItem({ isCompleted: true }), makeItem()])).toBe("1/2 etapas");
  });

  it("normalizeChecklistItem mapeia snake_case", () => {
    const row = {
      id: "x",
      post_id: "p",
      daily_item_id: null,
      title: "T",
      is_completed: true,
      position: 3,
      is_required: false,
      completed_at: "2026-01-01T00:00:00Z",
      completed_by: "u",
      created_by: null,
      created_at: "2026-01-01T00:00:00Z",
      updated_at: "2026-01-01T00:00:00Z",
    };
    const norm = normalizeChecklistItem(row);
    expect(norm.postId).toBe("p");
    expect(norm.isCompleted).toBe(true);
    expect(norm.position).toBe(3);
  });
});
