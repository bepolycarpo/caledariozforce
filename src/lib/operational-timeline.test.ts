import { describe, it, expect } from "vitest";
import {
  describeActivity,
  mergeTimeline,
  normalizeActivity,
  normalizeComment,
  sanitizeCommentBody,
  validateCommentBody,
  type OperationalActivity,
  type OperationalComment,
} from "./operational-timeline";

const activity = (over: Partial<OperationalActivity> = {}): OperationalActivity => ({
  id: "a1",
  postId: "p1",
  dailyItemId: null,
  checklistItemId: null,
  actorId: "u1",
  eventType: "item_created",
  metadata: {},
  createdAt: "2026-01-01T10:00:00Z",
  ...over,
});

const comment = (over: Partial<OperationalComment> = {}): OperationalComment => ({
  id: "c1",
  postId: "p1",
  dailyItemId: null,
  body: "oi",
  createdBy: "u1",
  createdAt: "2026-01-01T11:00:00Z",
  updatedAt: "2026-01-01T11:00:00Z",
  editedAt: null,
  isDeleted: false,
  ...over,
});

describe("operational-timeline utils", () => {
  it("sanitiza e valida body", () => {
    expect(sanitizeCommentBody("  a\r\nb  ")).toBe("a\nb");
    expect(validateCommentBody("   ")).toMatch(/branco/);
    expect(validateCommentBody("ok")).toBeNull();
    expect(validateCommentBody("x".repeat(5000))).toMatch(/máximo/);
  });

  it("normaliza registros do banco", () => {
    const row = {
      id: "1", post_id: "p", daily_item_id: null, body: "b",
      created_by: "u", created_at: "t", updated_at: "t", edited_at: null, is_deleted: false,
    };
    expect(normalizeComment(row).body).toBe("b");
    const act = normalizeActivity({
      id: "2", post_id: "p", daily_item_id: null, checklist_item_id: null,
      actor_id: null, event_type: "completed", metadata: null, created_at: "t",
    });
    expect(act.eventType).toBe("completed");
    expect(act.metadata).toEqual({});
  });

  it("faz merge ordenando por data desc", () => {
    const merged = mergeTimeline(
      [comment({ id: "c1", createdAt: "2026-01-01T12:00:00Z" })],
      [activity({ id: "a1", createdAt: "2026-01-01T09:00:00Z" })],
    );
    expect(merged.map((e) => e.id)).toEqual(["c1", "a1"]);
  });

  it("descreve mudança de valores", () => {
    expect(
      describeActivity(activity({ eventType: "status_changed", metadata: { from: "todo", to: "done" } })),
    ).toContain("todo");
    expect(describeActivity(activity({ eventType: "completed" }))).toContain("concluiu");
  });
});
