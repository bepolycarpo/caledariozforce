import type { Database, Json } from "@/integrations/supabase/types";
import {
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_ORDER,
  completionPercent,
  countBy,
  isDeadlineOverdue,
  localDateISO as coreLocalDateISO,
} from "@/lib/task-core";

export type ChecklistArea = Database["public"]["Tables"]["checklist_areas"]["Row"];
export type ChecklistCategory = Database["public"]["Tables"]["checklist_categories"]["Row"];
export type TeamChecklist = Database["public"]["Tables"]["team_checklists"]["Row"];
export type ChecklistTask = Database["public"]["Tables"]["checklist_tasks"]["Row"];
export type ChecklistHistory = Database["public"]["Tables"]["checklist_task_history"]["Row"];
export type ChecklistPriority = Database["public"]["Enums"]["checklist_priority"];
export type ChecklistStatus = Database["public"]["Enums"]["checklist_status"];
export type ChecklistRecurrence = Database["public"]["Enums"]["checklist_recurrence"];
export type ChecklistBlockReason = Database["public"]["Enums"]["checklist_block_reason"];

export type ChecklistFilter = "all" | "mine" | "pending" | "in_progress" | "waiting_response" | "blocked" | "completed";

export interface ChecklistProfile { id: string; display_name: string | null; email: string; avatar_url: string | null }
export interface TaskSupporter { task_id: string; user_id: string }

export interface ChecklistData {
  areas: ChecklistArea[];
  categories: ChecklistCategory[];
  checklists: TeamChecklist[];
  tasks: ChecklistTask[];
  supporters: TaskSupporter[];
  profiles: ChecklistProfile[];
}

export interface TaskInput {
  checklist_id: string;
  title: string;
  description?: string | null;
  responsible_id: string;
  supporter_ids?: string[];
  scheduled_date: string;
  scheduled_time?: string | null;
  time_slots?: string[];
  due_at?: string | null;
  priority: ChecklistPriority;
  recurrence: ChecklistRecurrence;
  recurrence_config?: Json;
  status?: ChecklistStatus;
  note?: string | null;
  position?: number;
}

export const STATUS_LABELS: Record<ChecklistStatus, string> = {
  not_started: "Não iniciado", in_progress: "Em andamento", waiting_response: "Aguardando resposta",
  delegated: "Delegado", blocked: "Bloqueado", completed: "Concluído",
};
export const PRIORITY_LABELS: Record<ChecklistPriority, string> = { low: "Baixa", normal: "Normal", high: "Alta", urgent: "Urgente" };
export const RECURRENCE_LABELS: Record<ChecklistRecurrence, string> = { none: "Não repetir", daily: "Diariamente", weekdays: "Dias úteis", weekly: "Semanalmente", monthly: "Mensalmente", custom: "Personalizado" };
export const BLOCK_LABELS: Record<ChecklistBlockReason, string> = { creative_block: "Bloqueio criativo", overload: "Sobrecarga", missing_information: "Falta de informação", dependency: "Dependência de outra pessoa", technical_issue: "Problema técnico", unavailability: "Indisponibilidade", other: "Outro" };

export const STATUS_ORDER: ChecklistStatus[] = ["not_started", "in_progress", "waiting_response", "delegated", "blocked", "completed"];
const PRIORITY_ORDER: Record<ChecklistPriority, number> = { urgent: 0, high: 1, normal: 2, low: 3 };

export function localDateISO(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isChecklistTaskOverdue(task: ChecklistTask, now = new Date()): boolean {
  if (task.status === "completed") return false;
  const limit = task.due_at
    ? new Date(task.due_at)
    : new Date(`${task.scheduled_date}T${task.scheduled_time?.slice(0, 5) ?? "23:59"}:00`);
  return Number.isFinite(limit.getTime()) && limit.getTime() < now.getTime();
}

export function filterChecklistTasks(tasks: ChecklistTask[], filter: ChecklistFilter, userId?: string | null): ChecklistTask[] {
  return tasks.filter((task) => {
    if (filter === "mine") return task.responsible_id === userId;
    if (filter === "pending") return task.status !== "completed";
    if (filter === "all") return true;
    return task.status === filter;
  });
}

export function sortChecklistTasks(tasks: ChecklistTask[], now = new Date()): ChecklistTask[] {
  return [...tasks].sort((a, b) => {
    const done = Number(a.status === "completed") - Number(b.status === "completed");
    if (done) return done;
    const overdue = Number(isChecklistTaskOverdue(b, now)) - Number(isChecklistTaskOverdue(a, now));
    if (overdue) return overdue;
    const priority = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (priority) return priority;
    return `${a.scheduled_date}T${a.scheduled_time ?? "23:59"}`.localeCompare(`${b.scheduled_date}T${b.scheduled_time ?? "23:59"}`);
  });
}

export function checklistProgress(tasks: ChecklistTask[]): number {
  if (!tasks.length) return 0;
  return Math.round(tasks.filter((task) => task.status === "completed").length / tasks.length * 100);
}

export function checklistSummary(tasks: ChecklistTask[], now = new Date()) {
  return {
    total: tasks.length,
    completed: tasks.filter((t) => t.status === "completed").length,
    inProgress: tasks.filter((t) => t.status === "in_progress").length,
    waiting: tasks.filter((t) => t.status === "waiting_response").length,
    blocked: tasks.filter((t) => t.status === "blocked").length,
    overdue: tasks.filter((t) => isChecklistTaskOverdue(t, now)).length,
    delegated: tasks.filter((t) => t.status === "delegated").length,
  };
}

export function historyLabel(item: ChecklistHistory): string {
  const labels: Record<string, string> = {
    created: "criou a tarefa", responsible_changed: "alterou o responsável", deadline_changed: "alterou o prazo",
    status_changed: "alterou o status", help_requested: "solicitou ajuda", delegated: "transferiu a responsabilidade",
    completed: "concluiu a tarefa", reopened: "reabriu a tarefa", updated: "atualizou a tarefa",
  };
  return labels[item.action] ?? "atualizou a tarefa";
}
export type RecurrenceGroup = "all" | "once" | "daily" | "weekly" | "monthly" | "custom";
export const RECURRENCE_GROUPS: { value: RecurrenceGroup; label: string }[] = [
  { value: "all", label: "Todas" }, { value: "once", label: "Sem repetição" }, { value: "daily", label: "Diárias" },
  { value: "weekly", label: "Semanais" }, { value: "monthly", label: "Mensais" }, { value: "custom", label: "Personalizadas" },
];
export function taskRecurrenceGroup(task: ChecklistTask): RecurrenceGroup {
  if (task.recurrence === "daily" || task.recurrence === "weekdays") return "daily";
  if (task.recurrence === "weekly") return "weekly";
  if (task.recurrence === "monthly") return "monthly";
  if (task.recurrence === "custom") return "custom";
  return "once";
}
export function filterByRecurrence(tasks: ChecklistTask[], group: RecurrenceGroup): ChecklistTask[] {
  return group === "all" ? tasks : tasks.filter((task) => taskRecurrenceGroup(task) === group);
}

const RECURRENCE_SUBGROUP_ORDER: Exclude<RecurrenceGroup, "all">[] = ["daily", "weekly", "monthly", "custom", "once"];
export const RECURRENCE_SUBGROUP_LABELS: Record<Exclude<RecurrenceGroup, "all">, string> = {
  daily: "Diárias", weekly: "Semanais", monthly: "Mensais", custom: "Personalizadas", once: "Sem repetição",
};

export interface RecurrenceSubgroup { group: Exclude<RecurrenceGroup, "all">; label: string; tasks: ChecklistTask[] }

export function groupTasksByRecurrence(tasks: ChecklistTask[]): RecurrenceSubgroup[] {
  return RECURRENCE_SUBGROUP_ORDER
    .map((group) => ({ group, label: RECURRENCE_SUBGROUP_LABELS[group], tasks: tasks.filter((task) => taskRecurrenceGroup(task) === group) }))
    .filter((subgroup) => subgroup.tasks.length > 0);
}
