/**
 * Quests da Guilda — utilitários (Onda 7.0).
 *
 * Quests são metas periódicas (semanais/mensais) que ganham XP quando
 * atingem a meta. O progresso é calculado pelo servidor; aqui só derivamos
 * exibição e status.
 */

export type QuestPeriod = "daily" | "weekly" | "monthly" | "seasonal";
export type QuestGoalType =
  | "guild_tasks_completed"
  | "daily_items_completed"
  | "posts_completed"
  | "login_streak";

export interface Quest {
  id: string;
  title: string;
  description: string | null;
  period: QuestPeriod;
  goal_type: QuestGoalType;
  goal_target: number;
  xp_reward: number;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  created_at: string;
}

export interface UserQuestProgress {
  id: string;
  user_id: string;
  quest_id: string;
  progress: number;
  claimed_at: string | null;
  updated_at: string;
}

export interface QuestWithProgress {
  quest: Quest;
  progress: number;
  target: number;
  ratio: number; // 0..1
  claimed: boolean;
  completed: boolean; // meta atingida (independente de claim)
}

export const QUEST_PERIOD_LABEL: Record<QuestPeriod, string> = {
  daily: "Diária",
  weekly: "Semanal",
  monthly: "Mensal",
  seasonal: "Temporada",
};

export function questPeriodLabel(p: QuestPeriod): string {
  return QUEST_PERIOD_LABEL[p];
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
    .filter((q) => q.active)
    .map((q) => {
      const p = byQuest.get(q.id);
      const value = p?.progress ?? 0;
      return {
        quest: q,
        progress: value,
        target: q.goal_target,
        ratio: computeQuestRatio(value, q.goal_target),
        claimed: Boolean(p?.claimed_at),
        completed: value >= q.goal_target,
      };
    });
}

export function sortQuests(items: readonly QuestWithProgress[]): QuestWithProgress[] {
  return [...items].sort((a, b) => {
    // resgatáveis primeiro, depois em andamento, depois já resgatadas
    const aRank = a.claimed ? 2 : a.completed ? 0 : 1;
    const bRank = b.claimed ? 2 : b.completed ? 0 : 1;
    if (aRank !== bRank) return aRank - bRank;
    return b.ratio - a.ratio;
  });
}
