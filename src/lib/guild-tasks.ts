/**
 * Tarefas da Guilda — utilidades e tipos.
 * Onda 6.6.
 */

import {
  TASK_PRIORITY_LABEL,
  TASK_PRIORITY_ORDER,
  type TaskPriority,
} from "@/lib/task-core";

export type GuildTaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type GuildTaskPriority = TaskPriority;

export interface GuildTask {
  id: string;
  title: string;
  description: string | null;
  assigned_to: string;
  created_by: string;
  status: GuildTaskStatus;
  priority: GuildTaskPriority;
  due_date: string | null;
  started_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export const GUILD_TASK_STATUS_LABEL: Record<GuildTaskStatus, string> = {
  pending: "Pendente",
  in_progress: "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};

export const GUILD_TASK_STATUS_COLOR: Record<GuildTaskStatus, string> = {
  pending: "bg-muted text-muted-foreground",
  in_progress: "bg-primary/15 text-primary border-primary/30",
  completed: "bg-success/15 text-success border-success/30",
  cancelled: "bg-destructive/10 text-destructive/80 border-destructive/30",
};

export const GUILD_TASK_PRIORITY_LABEL: Record<GuildTaskPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
};

export const GUILD_TASK_PRIORITY_ORDER: Record<GuildTaskPriority, number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};

/** Se uma tarefa é acionável pelo membro (pendente ou em andamento). */
export function isActionable(task: GuildTask): boolean {
  return task.status === "pending" || task.status === "in_progress";
}

/**
 * Comparador determinístico para exibição:
 * status acionáveis primeiro, depois prioridade, depois due_date, depois criação.
 */
export function compareGuildTasks(a: GuildTask, b: GuildTask): number {
  const aOpen = isActionable(a) ? 0 : 1;
  const bOpen = isActionable(b) ? 0 : 1;
  if (aOpen !== bOpen) return aOpen - bOpen;

  const pri = GUILD_TASK_PRIORITY_ORDER[a.priority] - GUILD_TASK_PRIORITY_ORDER[b.priority];
  if (pri !== 0) return pri;

  const aDue = a.due_date ? new Date(a.due_date).getTime() : Number.POSITIVE_INFINITY;
  const bDue = b.due_date ? new Date(b.due_date).getTime() : Number.POSITIVE_INFINITY;
  if (aDue !== bDue) return aDue - bDue;

  return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
}

/**
 * Próxima transição possível para o membro dono da tarefa.
 * Retorna `null` se não há ação disponível.
 */
export function nextMemberTransition(
  status: GuildTaskStatus,
): { next: GuildTaskStatus; label: string } | null {
  switch (status) {
    case "pending":
      return { next: "in_progress", label: "Iniciar" };
    case "in_progress":
      return { next: "completed", label: "Concluir" };
    case "completed":
      return { next: "in_progress", label: "Reabrir" };
    default:
      return null;
  }
}

/** Quantidade de XP concedida ao concluir uma tarefa (apenas exibição — cálculo real é no servidor). */
export function xpForCompletion(priority: GuildTaskPriority): number {
  switch (priority) {
    case "urgent":
      return 50;
    case "high":
      return 30;
    case "normal":
      return 20;
    case "low":
      return 10;
  }
}
