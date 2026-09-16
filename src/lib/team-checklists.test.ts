import { describe, expect, it } from "vitest";
import { checklistProgress, checklistSummary, filterChecklistTasks, isChecklistTaskOverdue } from "@/lib/team-checklists";
import type { ChecklistTask } from "@/lib/team-checklists";

const task = (patch: Partial<ChecklistTask> = {}) => ({
  id: "1", checklist_id: "c", title: "Tarefa", description: null, responsible_id: "u", scheduled_date: "2026-09-15",
  scheduled_time: null, time_slots: [], due_at: "2026-09-15T12:00:00Z", priority: "normal", recurrence: "none",
  recurrence_config: {}, is_recurrence_template: false, recurrence_template_id: null, status: "not_started", note: null,
  block_reason: null, block_reason_other: null, needs_help: false, help_requested_from: null, delegated_reason: null,
  completed_at: null, completed_by: null, position: 0, is_archived: false, created_by: "u", created_at: "2026-09-15T00:00:00Z", updated_at: "2026-09-15T00:00:00Z", ...patch,
}) as ChecklistTask;

describe("team checklists", () => {
  it("considera aguardando resposta atrasada somente após o prazo", () => {
    const waiting = task({ status: "waiting_response" });
    expect(isChecklistTaskOverdue(waiting, new Date("2026-09-15T11:00:00Z"))).toBe(false);
    expect(isChecklistTaskOverdue(waiting, new Date("2026-09-15T13:00:00Z"))).toBe(true);
  });
  it("nunca considera concluída atrasada", () => expect(isChecklistTaskOverdue(task({ status: "completed" }), new Date("2026-09-20"))).toBe(false));
  it("calcula progresso e resumo", () => {
    const tasks = [task({ status: "completed" }), task({ id: "2", status: "blocked" })];
    expect(checklistProgress(tasks)).toBe(50);
    expect(checklistSummary(tasks, new Date("2026-09-16"))).toMatchObject({ total: 2, completed: 1, blocked: 1, overdue: 1 });
  });
  it("filtra tarefas do responsável atual", () => expect(filterChecklistTasks([task(), task({ id: "2", responsible_id: "v" })], "mine", "u")).toHaveLength(1));
});