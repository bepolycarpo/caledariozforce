/**
 * Onda 6.5 — Comentários e histórico operacional.
 *
 * Utilitários puros para formatação e agregação da linha do tempo.
 * Toda I/O fica no hook `useOperationalTimeline`.
 */

export const OPERATIONAL_EVENT_TYPES = [
  "item_created",
  "title_changed",
  "date_changed",
  "responsible_changed",
  "status_changed",
  "priority_changed",
  "blocked",
  "blocked_reason_changed",
  "next_action_changed",
  "unblock_expected_at_changed",
  "unblocked",
  "completed",
  "reopened",
  "checklist_item_created",
  "checklist_item_completed",
  "checklist_item_reopened",
  "checklist_item_removed",
  "checklist_item_updated",
] as const;

export type OperationalEventType = (typeof OPERATIONAL_EVENT_TYPES)[number];

export interface OperationalComment {
  id: string;
  postId: string | null;
  dailyItemId: string | null;
  body: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  isDeleted: boolean;
}

export interface OperationalActivity {
  id: string;
  postId: string | null;
  dailyItemId: string | null;
  checklistItemId: string | null;
  actorId: string | null;
  eventType: OperationalEventType;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export type TimelineEntry =
  | { kind: "comment"; id: string; createdAt: string; data: OperationalComment }
  | { kind: "activity"; id: string; createdAt: string; data: OperationalActivity };

export const MAX_COMMENT_LENGTH = 4000;

export function sanitizeCommentBody(raw: string): string {
  return raw.replace(/\r\n/g, "\n").trim();
}

export function validateCommentBody(raw: string): string | null {
  const clean = sanitizeCommentBody(raw);
  if (clean.length === 0) return "O comentário não pode ficar em branco.";
  if (clean.length > MAX_COMMENT_LENGTH) {
    return `O comentário deve ter no máximo ${MAX_COMMENT_LENGTH} caracteres.`;
  }
  return null;
}

type DbCommentRow = {
  id: string;
  post_id: string | null;
  daily_item_id: string | null;
  body: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  is_deleted: boolean;
};

export function normalizeComment(row: DbCommentRow): OperationalComment {
  return {
    id: row.id,
    postId: row.post_id,
    dailyItemId: row.daily_item_id,
    body: row.body,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    editedAt: row.edited_at,
    isDeleted: Boolean(row.is_deleted),
  };
}

type DbActivityRow = {
  id: string;
  post_id: string | null;
  daily_item_id: string | null;
  checklist_item_id: string | null;
  actor_id: string | null;
  event_type: string;
  metadata: unknown;
  created_at: string;
};

export function normalizeActivity(row: DbActivityRow): OperationalActivity {
  const type = (OPERATIONAL_EVENT_TYPES as readonly string[]).includes(row.event_type)
    ? (row.event_type as OperationalEventType)
    : ("item_created" as OperationalEventType);
  const meta = row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
    ? (row.metadata as Record<string, unknown>)
    : {};
  return {
    id: row.id,
    postId: row.post_id,
    dailyItemId: row.daily_item_id,
    checklistItemId: row.checklist_item_id,
    actorId: row.actor_id,
    eventType: type,
    metadata: meta,
    createdAt: row.created_at,
  };
}

/** Ordena por timestamp desc (mais recente primeiro). Estável por id. */
export function mergeTimeline(
  comments: readonly OperationalComment[],
  activities: readonly OperationalActivity[],
): TimelineEntry[] {
  const entries: TimelineEntry[] = [
    ...comments.map((c) => ({ kind: "comment" as const, id: c.id, createdAt: c.createdAt, data: c })),
    ...activities.map((a) => ({ kind: "activity" as const, id: a.id, createdAt: a.createdAt, data: a })),
  ];
  return entries.sort((a, b) => {
    if (a.createdAt !== b.createdAt) return b.createdAt.localeCompare(a.createdAt);
    return b.id.localeCompare(a.id);
  });
}

const EVENT_LABELS: Record<OperationalEventType, string> = {
  item_created: "criou este item",
  title_changed: "alterou o título",
  date_changed: "alterou a data",
  responsible_changed: "alterou o responsável",
  status_changed: "alterou o status",
  priority_changed: "alterou a prioridade",
  blocked: "marcou como bloqueado",
  blocked_reason_changed: "atualizou o motivo do bloqueio",
  next_action_changed: "atualizou a próxima ação",
  unblock_expected_at_changed: "alterou a previsão de desbloqueio",
  unblocked: "desbloqueou o item",
  completed: "concluiu o item",
  reopened: "reabriu o item",
  checklist_item_created: "adicionou uma etapa ao checklist",
  checklist_item_completed: "concluiu uma etapa do checklist",
  checklist_item_reopened: "reabriu uma etapa do checklist",
  checklist_item_removed: "removeu uma etapa do checklist",
  checklist_item_updated: "atualizou uma etapa do checklist",
};

export function describeActivity(activity: OperationalActivity): string {
  const base = EVENT_LABELS[activity.eventType] ?? "registrou uma alteração";
  const meta = activity.metadata ?? {};
  const from = meta.from as unknown;
  const to = meta.to as unknown;
  if (typeof from === "string" && typeof to === "string" && from !== to) {
    return `${base}: “${from || "—"}” → “${to || "—"}”`;
  }
  if (from == null && typeof to === "string" && to.length > 0) {
    return `${base}: “${to}”`;
  }
  return base;
}
