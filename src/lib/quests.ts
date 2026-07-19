/**
 * Quests da Guilda — utilitários (Onda 7.0).
 *
 * Reflete o schema real do banco (`status`, `quest_type`, `target_type`,
 * `target_value`, `current_value`).
 */

export type QuestStatus = "active" | "archived" | "draft";
export type QuestType = "daily" | "weekly" | "monthly" | "seasonal" | string;

export interface Quest {
  id: string;
  title: string;
  description: string | null;
  quest_type: QuestType;
  scope: string;
  status: QuestStatus;
  target_type: string;
  target_value: number;
  xp_reward: number;
  starts_at: string | null;
  ends_at: string | null;
  repeat_rule: string | null;
  created_at: string;
  updated_at: string;
}

export type UserQuestProgressStatus = "in_progress" | "completed" | "claimed";

export interface UserQuestProgress {
  id: string;
  user_id: string;
  quest_id: string;
  current_value: number;
  target_value: number;
  status: UserQuestProgressStatus | string;
  started_at: string;
  completed_at: string | null;
  claimed_at: string | null;
  updated_at: string;
}

export interface QuestWithProgress {
  quest: Quest;
  progress: number;
  target: number;
  ratio: number;
  claimed: boolean;
  completed: boolean;
}

export const QUEST_TYPE_LABEL: Record<string, string> = {
  daily: "Diária",
  weekly: "Semanal",
  monthly: "Mensal",
  seasonal: "Temporada",
};

export function questTypeLabel(type: string): string {
  return QUEST_TYPE_LABEL[type] ?? type;
}

export function computeQuestRatio(progress: number, target: number): number {
  if (target <= 0) return 1;
  return Math.max(0, Math.min(1, progress / target));
}

export function mergeQuestProgress(
  quests: readonly Quest[],
  progress: readonly UserQuestProgress[],
): QuestWithProgress[] {
  const byQuest = new Map(progress.map((p) => [p.quest_id, p]));
  return quests
    .filter((q) => q.status === "active")
    .map((q) => {
      const p = byQuest.get(q.id);
      const value = p?.current_value ?? 0;
      const target = q.target_value ?? p?.target_value ?? 0;
      return {
        quest: q,
        progress: value,
        target,
        ratio: computeQuestRatio(value, target),
        claimed: Boolean(p?.claimed_at),
        completed: value >= target,
      };
    });
}

export function sortQuests(items: readonly QuestWithProgress[]): QuestWithProgress[] {
  return [...items].sort((a, b) => {
    const aRank = a.claimed ? 2 : a.completed ? 0 : 1;
    const bRank = b.claimed ? 2 : b.completed ? 0 : 1;
    if (aRank !== bRank) return aRank - bRank;
    return b.ratio - a.ratio;
  });
}
