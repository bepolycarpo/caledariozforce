import { completionPercent, countBy } from "@/lib/task-core";

export interface OperationalChecklistItem {
  id: string;
  postId: string | null;
  dailyItemId: string | null;
  title: string;
  isCompleted: boolean;
  position: number;
  isRequired: boolean;
  completedAt: string | null;
  completedBy: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateChecklistItemInput {
  title: string;
  isRequired?: boolean;
  position?: number;
}

export interface UpdateChecklistItemInput {
  title?: string;
  isRequired?: boolean;
}

export interface ChecklistProgress {
  total: number;
  completed: number;
  pending: number;
  percent: number;
  requiredTotal: number;
  requiredCompleted: number;
  hasRequiredPending: boolean;
}

type DbRow = {
  id: string;
  post_id: string | null;
  daily_item_id: string | null;
  title: string;
  is_completed: boolean;
  position: number;
  is_required: boolean;
  completed_at: string | null;
  completed_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export function normalizeChecklistItem(row: DbRow): OperationalChecklistItem {
  return {
    id: row.id,
    postId: row.post_id,
    dailyItemId: row.daily_item_id,
    title: row.title,
    isCompleted: Boolean(row.is_completed),
    position: Number.isFinite(row.position) ? row.position : 0,
    isRequired: Boolean(row.is_required),
    completedAt: row.completed_at,
    completedBy: row.completed_by,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function sortChecklistItems(items: readonly OperationalChecklistItem[]): OperationalChecklistItem[] {
  return [...items].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function computeChecklistProgress(items: readonly OperationalChecklistItem[]): ChecklistProgress {
  const total = items.length;
  const completed = items.filter((i) => i.isCompleted).length;
  const requiredTotal = items.filter((i) => i.isRequired).length;
  const requiredCompleted = items.filter((i) => i.isRequired && i.isCompleted).length;
  return {
    total,
    completed,
    pending: total - completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    requiredTotal,
    requiredCompleted,
    hasRequiredPending: requiredTotal > 0 && requiredCompleted < requiredTotal,
  };
}

export function hasIncompleteRequiredItems(items: readonly OperationalChecklistItem[]): boolean {
  return items.some((i) => i.isRequired && !i.isCompleted);
}

export function canCompleteParentFromChecklist(items: readonly OperationalChecklistItem[]): boolean {
  return !hasIncompleteRequiredItems(items);
}

export function sanitizeChecklistTitle(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function validateChecklistTitle(raw: string): string | null {
  const clean = sanitizeChecklistTitle(raw);
  if (clean.length === 0) return "O texto da etapa não pode ficar vazio.";
  if (clean.length > 300) return "O texto da etapa deve ter até 300 caracteres.";
  return null;
}

export function isChecklistEmpty(items: readonly OperationalChecklistItem[]): boolean {
  return items.length === 0;
}

export function summarizeChecklistProgress(items: readonly OperationalChecklistItem[]): string {
  const p = computeChecklistProgress(items);
  if (p.total === 0) return "Sem checklist";
  return `${p.completed}/${p.total} etapas`;
}

/** Retorna a lista reordenada movendo o item em `index` uma posição na direção informada. */
export function moveChecklistItem(
  items: readonly OperationalChecklistItem[],
  index: number,
  direction: "up" | "down",
): OperationalChecklistItem[] {
  const sorted = sortChecklistItems(items);
  if (index < 0 || index >= sorted.length) return sorted;
  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= sorted.length) return sorted;
  const next = [...sorted];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Retorna { id, position } para cada item cuja posição mudou entre `before` e `after`. */
export function buildChecklistPositionUpdates(
  before: readonly OperationalChecklistItem[],
  after: readonly OperationalChecklistItem[],
): Array<{ id: string; position: number }> {
  const beforeMap = new Map(before.map((i) => [i.id, i.position]));
  const updates: Array<{ id: string; position: number }> = [];
  after.forEach((item, idx) => {
    const prev = beforeMap.get(item.id);
    if (prev !== idx) updates.push({ id: item.id, position: idx });
  });
  return updates;
}
