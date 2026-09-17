/**
 * Tarefas pessoais — agenda particular do usuário (Onda 7.0).
 *
 * Privacidade absoluta: os utilitários abaixo tratam somente dados
 * do usuário autenticado. Não há suporte para leitura de outros usuários.
 */

import {
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_ORDER,
  isDeadlineOverdue,
  isSameLocalDay,
  normalizeSearchText,
  resolveDeadline,
  startOfLocalDay,
  type TaskPriority,
} from "@/lib/task-core";

export type PersonalTaskStatus = "pending" | "completed" | "cancelled";
export type PersonalTaskPriority = TaskPriority;

export interface PersonalTask {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: PersonalTaskStatus;
  priority: PersonalTaskPriority;
  due_date: string | null;
  due_time: string | null;
  location: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  reminder_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreatePersonalTaskInput {
  title: string;
  description?: string | null;
  priority?: PersonalTaskPriority;
  due_date?: string | null;
  due_time?: string | null;
  location?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  reminder_at?: string | null;
}

export interface UpdatePersonalTaskInput {
  title?: string;
  description?: string | null;
  status?: PersonalTaskStatus;
  priority?: PersonalTaskPriority;
  due_date?: string | null;
  due_time?: string | null;
  location?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  reminder_at?: string | null;
}

export type PersonalTaskFilter =
  | "all"
  | "pending"
  | "completed"
  | "overdue"
  | "today"
  | "week"
  | "no_date";

export interface PersonalTaskFilters {
  status: PersonalTaskFilter;
  priority?: PersonalTaskPriority | "all";
  search?: string;
}

export interface PersonalTaskSummary {
  total: number;
  pending: number;
  today: number;
  overdue: number;
  completed: number;
}

export const PERSONAL_TASK_STATUS_LABEL: Record<PersonalTaskStatus, string> = {
  pending: "Pendente",
  completed: "Concluída",
  cancelled: "Cancelada",
};

export const PERSONAL_TASK_PRIORITY_LABEL: Record<PersonalTaskPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
};

const PRIORITY_ORDER: Record<PersonalTaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

export function personalTaskStatusLabel(status: PersonalTaskStatus): string {
  return PERSONAL_TASK_STATUS_LABEL[status];
}

export function personalTaskPriorityLabel(priority: PersonalTaskPriority): string {
  return PERSONAL_TASK_PRIORITY_LABEL[priority];
}

export function sanitizePersonalTaskTitle(title: string): string {
  return title.trim().replace(/\s+/g, " ").slice(0, 200);
}

export function validatePersonalTaskTitle(title: string): string | null {
  const t = sanitizePersonalTaskTitle(title);
  if (t.length === 0) return "Informe um título.";
  if (t.length > 200) return "Máximo 200 caracteres.";
  return null;
}

export function validateReminderDate(reminderAt: string | null | undefined): string | null {
  if (!reminderAt) return null;
  const d = new Date(reminderAt);
  if (Number.isNaN(d.getTime())) return "Data de lembrete inválida.";
  return null;
}

function startOfLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function isPersonalTaskOverdue(task: PersonalTask, now: Date = new Date()): boolean {
  if (task.status !== "pending" || !task.due_date) return false;
  const [y, m, d] = task.due_date.split("-").map(Number);
  if (!y || !m || !d) return false;
  const due = task.due_time
    ? new Date(`${task.due_date}T${task.due_time}`)
    : new Date(y, m - 1, d, 23, 59, 59);
  return due.getTime() < now.getTime();
}

function isSameLocalDay(dateStr: string | null, ref: Date): boolean {
  if (!dateStr) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  return (
    y === ref.getFullYear() && m - 1 === ref.getMonth() && d === ref.getDate()
  );
}

function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function searchPersonalTasks(tasks: readonly PersonalTask[], query: string): PersonalTask[] {
  const q = normalize(query.trim());
  if (!q) return [...tasks];
  return tasks.filter((t) => {
    const haystack = normalize(
      [t.title, t.description, t.location, t.contact_name].filter(Boolean).join(" "),
    );
    return haystack.includes(q);
  });
}

export function filterPersonalTasks(
  tasks: readonly PersonalTask[],
  filters: PersonalTaskFilters,
  now: Date = new Date(),
): PersonalTask[] {
  const today = startOfLocalDay(now);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);

  let base = tasks.filter((t) => {
    switch (filters.status) {
      case "pending":
        return t.status === "pending";
      case "completed":
        return t.status === "completed";
      case "overdue":
        return isPersonalTaskOverdue(t, now);
      case "today":
        return t.status === "pending" && isSameLocalDay(t.due_date, now);
      case "week":
        if (t.status !== "pending" || !t.due_date) return false;
        {
          const [y, m, d] = t.due_date.split("-").map(Number);
          const due = new Date(y, m - 1, d);
          return due >= today && due <= weekEnd;
        }
      case "no_date":
        return t.status === "pending" && !t.due_date;
      default:
        return true;
    }
  });

  if (filters.priority && filters.priority !== "all") {
    base = base.filter((t) => t.priority === filters.priority);
  }
  if (filters.search) {
    base = searchPersonalTasks(base, filters.search);
  }
  return base;
}

export function sortPersonalTasks(tasks: readonly PersonalTask[], now: Date = new Date()): PersonalTask[] {
  return [...tasks].sort((a, b) => {
    // Concluídas por último
    const aDone = a.status === "completed" || a.status === "cancelled" ? 1 : 0;
    const bDone = b.status === "completed" || b.status === "cancelled" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    // Atrasadas primeiro
    const aOver = isPersonalTaskOverdue(a, now) ? 0 : 1;
    const bOver = isPersonalTaskOverdue(b, now) ? 0 : 1;
    if (aOver !== bOver) return aOver - bOver;

    // Hoje antes de futuras
    const aToday = isSameLocalDay(a.due_date, now) ? 0 : 1;
    const bToday = isSameLocalDay(b.due_date, now) ? 0 : 1;
    if (aToday !== bToday) return aToday - bToday;

    // Prioridade
    const pri = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    if (pri !== 0) return pri;

    // Data mais próxima
    const aDue = a.due_date ? new Date(`${a.due_date}T${a.due_time ?? "00:00"}`).getTime() : Infinity;
    const bDue = b.due_date ? new Date(`${b.due_date}T${b.due_time ?? "00:00"}`).getTime() : Infinity;
    if (aDue !== bDue) return aDue - bDue;

    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function computePersonalTaskSummary(
  tasks: readonly PersonalTask[],
  now: Date = new Date(),
): PersonalTaskSummary {
  let pending = 0;
  let today = 0;
  let overdue = 0;
  let completed = 0;
  for (const t of tasks) {
    if (t.status === "pending") {
      pending++;
      if (isSameLocalDay(t.due_date, now)) today++;
      if (isPersonalTaskOverdue(t, now)) overdue++;
    } else if (t.status === "completed") {
      completed++;
    }
  }
  return { total: tasks.length, pending, today, overdue, completed };
}

export function formatPersonalTaskSchedule(task: PersonalTask): string {
  if (!task.due_date) return "Sem data";
  const [y, m, d] = task.due_date.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const dateStr = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
  if (task.due_time) return `${dateStr} · ${task.due_time.slice(0, 5)}`;
  return dateStr;
}

export function normalizePersonalTask(raw: PersonalTask): PersonalTask {
  return {
    ...raw,
    title: sanitizePersonalTaskTitle(raw.title),
    description: raw.description?.trim() || null,
    location: raw.location?.trim() || null,
    contact_name: raw.contact_name?.trim() || null,
    contact_phone: raw.contact_phone?.trim() || null,
  };
}
