import { describe, expect, it } from "vitest";
import {
  computePersonalTaskSummary,
  filterPersonalTasks,
  isPersonalTaskOverdue,
  sanitizePersonalTaskTitle,
  sortPersonalTasks,
  validatePersonalTaskTitle,
  type PersonalTask,
} from "./personal-tasks";

function makeTask(overrides: Partial<PersonalTask> = {}): PersonalTask {
  return {
    id: crypto.randomUUID(),
    user_id: "u1",
    title: "Tarefa",
    description: null,
    status: "pending",
    priority: "normal",
    due_date: null,
    due_time: null,
    location: null,
    contact_name: null,
    contact_phone: null,
    reminder_at: null,
    completed_at: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe("personal-tasks", () => {
  it("valida título vazio e sanitiza espaços", () => {
    expect(validatePersonalTaskTitle("   ")).toBeTruthy();
    expect(validatePersonalTaskTitle("Fazer isso")).toBeNull();
    expect(sanitizePersonalTaskTitle("  hello   world  ")).toBe("hello world");
  });

  it("identifica atrasadas somente para pending com data no passado", () => {
    const now = new Date("2026-07-19T12:00:00");
    expect(isPersonalTaskOverdue(makeTask({ due_date: "2026-07-18" }), now)).toBe(true);
    expect(isPersonalTaskOverdue(makeTask({ due_date: "2026-07-20" }), now)).toBe(false);
    expect(
      isPersonalTaskOverdue(makeTask({ status: "completed", due_date: "2026-07-18" }), now),
    ).toBe(false);
    expect(isPersonalTaskOverdue(makeTask(), now)).toBe(false);
  });

  it("filtra por status hoje/atrasado/pending", () => {
    const now = new Date("2026-07-19T10:00:00");
    const tasks = [
      makeTask({ id: "a", due_date: "2026-07-19" }),
      makeTask({ id: "b", due_date: "2026-07-18" }),
      makeTask({ id: "c", status: "completed" }),
      makeTask({ id: "d" }),
    ];
    expect(filterPersonalTasks(tasks, { status: "today" }, now).map((t) => t.id)).toEqual(["a"]);
    expect(filterPersonalTasks(tasks, { status: "overdue" }, now).map((t) => t.id)).toEqual(["b"]);
    expect(filterPersonalTasks(tasks, { status: "completed" }, now).map((t) => t.id)).toEqual(["c"]);
    expect(filterPersonalTasks(tasks, { status: "no_date" }, now).map((t) => t.id)).toEqual(["d"]);
  });

  it("ordena atrasadas → hoje → prioridade e concluídas por último", () => {
    const now = new Date("2026-07-19T10:00:00");
    const sorted = sortPersonalTasks(
      [
        makeTask({ id: "done", status: "completed" }),
        makeTask({ id: "future", due_date: "2026-08-01", priority: "urgent" }),
        makeTask({ id: "today", due_date: "2026-07-19", priority: "low" }),
        makeTask({ id: "over", due_date: "2026-07-18", priority: "normal" }),
      ],
      now,
    );
    expect(sorted.map((t) => t.id)).toEqual(["over", "today", "future", "done"]);
  });

  it("resume contagem por bucket", () => {
    const now = new Date("2026-07-19T10:00:00");
    const summary = computePersonalTaskSummary(
      [
        makeTask({ due_date: "2026-07-19" }),
        makeTask({ due_date: "2026-07-18" }),
        makeTask({ status: "completed" }),
      ],
      now,
    );
    expect(summary).toEqual({ total: 3, pending: 2, today: 1, overdue: 1, completed: 1 });
  });
});
