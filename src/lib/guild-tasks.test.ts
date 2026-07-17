import { describe, expect, it } from "vitest";
import {
  compareGuildTasks,
  isActionable,
  nextMemberTransition,
  xpForCompletion,
  type GuildTask,
} from "./guild-tasks";

function makeTask(overrides: Partial<GuildTask> = {}): GuildTask {
  return {
    id: overrides.id ?? crypto.randomUUID(),
    title: overrides.title ?? "Task",
    description: overrides.description ?? null,
    assigned_to: overrides.assigned_to ?? "u1",
    created_by: overrides.created_by ?? "master",
    status: overrides.status ?? "pending",
    priority: overrides.priority ?? "normal",
    due_date: overrides.due_date ?? null,
    started_at: overrides.started_at ?? null,
    completed_at: overrides.completed_at ?? null,
    cancelled_at: overrides.cancelled_at ?? null,
    created_at: overrides.created_at ?? new Date().toISOString(),
    updated_at: overrides.updated_at ?? new Date().toISOString(),
  };
}

describe("guild-tasks", () => {
  it("marca acionável somente pending/in_progress", () => {
    expect(isActionable(makeTask({ status: "pending" }))).toBe(true);
    expect(isActionable(makeTask({ status: "in_progress" }))).toBe(true);
    expect(isActionable(makeTask({ status: "completed" }))).toBe(false);
    expect(isActionable(makeTask({ status: "cancelled" }))).toBe(false);
  });

  it("prioriza tarefas acionáveis, urgentes e com due_date mais próxima", () => {
    const completed = makeTask({ status: "completed", priority: "urgent" });
    const urgent = makeTask({ status: "pending", priority: "urgent", due_date: "2030-01-05" });
    const normal = makeTask({ status: "in_progress", priority: "normal", due_date: "2030-01-01" });
    const sorted = [completed, normal, urgent].sort(compareGuildTasks);
    expect(sorted[0]).toBe(urgent);
    expect(sorted[1]).toBe(normal);
    expect(sorted[2]).toBe(completed);
  });

  it("expõe transição correspondente ao status atual", () => {
    expect(nextMemberTransition("pending")?.next).toBe("in_progress");
    expect(nextMemberTransition("in_progress")?.next).toBe("completed");
    expect(nextMemberTransition("completed")?.next).toBe("in_progress");
    expect(nextMemberTransition("cancelled")).toBeNull();
  });

  it("XP escala com prioridade", () => {
    expect(xpForCompletion("urgent")).toBeGreaterThan(xpForCompletion("high"));
    expect(xpForCompletion("high")).toBeGreaterThan(xpForCompletion("normal"));
    expect(xpForCompletion("normal")).toBeGreaterThan(xpForCompletion("low"));
  });
});
