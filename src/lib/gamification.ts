/**
 * Sistema de Gamificação — utilidades puras (Onda 7.1).
 *
 * Curvas oficiais:
 *  - XP para atingir nível N (individual): 100 * N * (N-1) / 2
 *  - XP para atingir nível N (guilda):     500 * N * (N-1) / 2
 *
 * O total_xp é fonte de verdade; o `level` é derivado.
 */

import { createLogger } from "@/lib/logger";

const log = createLogger("gamification");

export type GamificationEventType =
  | "daily_login"
  | "post_created"
  | "post_completed"
  | "guild_task_completed"
  | "individual_quest_completed"
  | "guild_quest_completed"
  | "streak_bonus"
  | "manual_adjustment";

export interface GamificationEvent {
  id: string;
  event_type: GamificationEventType;
  xp_amount: number;
  guild_xp: number;
  reference_type: string | null;
  reference_id: string | null;
  event_date: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface UserProgress {
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_daily_reward_date: string | null;
  posts_created_count: number;
  posts_completed_count: number;
  guild_tasks_completed_count: number;
  quests_completed_count: number;
}

export interface GuildProgress {
  total_xp: number;
  level: number;
  completed_posts_count: number;
  completed_tasks_count: number;
  completed_quests_count: number;
}

export interface LevelProgress {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpToNextLevel: number;
  progress: number; // 0..1
}

export interface DailyXpResult {
  awarded: boolean;
  already_claimed: boolean;
  xp_awarded: number;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  current_level_xp?: number;
  next_level_xp?: number;
  level_progress?: number;
}

export interface XpAwardResult {
  awarded: boolean;
  already_awarded?: boolean;
  cap_reached?: boolean;
  personal_xp?: number;
  guild_xp?: number;
  personal_total?: number;
  guild_total?: number;
  reason?: string;
}

// ---------------------------------------------------------------------------
// Fórmulas
// ---------------------------------------------------------------------------

/** XP acumulado necessário para atingir o nível N (individual). */
export function xpRequiredForUserLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return (100 * l * (l - 1)) / 2;
}

/** Nível individual derivado do total de XP. */
export function calculateUserLevel(xp: number): number {
  const x = Math.max(0, xp);
  // Resolve N*(N-1)/2 >= x/100 → N = floor((1 + sqrt(1 + 8x/100))/2)
  const n = Math.floor((1 + Math.sqrt(1 + (8 * x) / 100)) / 2);
  return Math.max(1, n);
}

export function calculateUserLevelProgress(xp: number): LevelProgress {
  const level = calculateUserLevel(xp);
  const currentLevelXp = xpRequiredForUserLevel(level);
  const nextLevelXp = xpRequiredForUserLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const xpIntoLevel = xp - currentLevelXp;
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpToNextLevel: Math.max(0, nextLevelXp - xp),
    progress: Math.min(1, Math.max(0, xpIntoLevel / span)),
  };
}

/** XP acumulado necessário para atingir o nível N (guilda). */
export function xpRequiredForGuildLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return (500 * l * (l - 1)) / 2;
}

/** Nível da guilda derivado do XP coletivo. */
export function calculateGuildLevel(xp: number): number {
  const x = Math.max(0, xp);
  const n = Math.floor((1 + Math.sqrt(1 + (8 * x) / 500)) / 2);
  return Math.max(1, n);
}

export function calculateGuildLevelProgress(xp: number): LevelProgress {
  const level = calculateGuildLevel(xp);
  const currentLevelXp = xpRequiredForGuildLevel(level);
  const nextLevelXp = xpRequiredForGuildLevel(level + 1);
  const span = Math.max(1, nextLevelXp - currentLevelXp);
  const xpIntoLevel = xp - currentLevelXp;
  return {
    level,
    currentLevelXp,
    nextLevelXp,
    xpIntoLevel,
    xpToNextLevel: Math.max(0, nextLevelXp - xp),
    progress: Math.min(1, Math.max(0, xpIntoLevel / span)),
  };
}

// ---------------------------------------------------------------------------
// Normalizers
// ---------------------------------------------------------------------------

function toInt(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.floor(n) : fallback;
}

export function normalizeUserProgress(row: unknown): UserProgress {
  const r = (row ?? {}) as Record<string, unknown>;
  const total = toInt(r.total_xp, 0);
  return {
    total_xp: total,
    level: toInt(r.level, calculateUserLevel(total)),
    current_streak: toInt(r.current_streak, 0),
    longest_streak: toInt(r.longest_streak, 0),
    last_daily_reward_date: (r.last_daily_reward_date as string | null) ?? null,
    posts_created_count: toInt(r.posts_created_count, 0),
    posts_completed_count: toInt(r.posts_completed_count, 0),
    guild_tasks_completed_count: toInt(r.guild_tasks_completed_count, 0),
    quests_completed_count: toInt(r.quests_completed_count, 0),
  };
}

export function normalizeGuildProgress(row: unknown): GuildProgress {
  const r = (row ?? {}) as Record<string, unknown>;
  const total = toInt(r.total_xp, 0);
  return {
    total_xp: total,
    level: toInt(r.level, calculateGuildLevel(total)),
    completed_posts_count: toInt(r.completed_posts_count, 0),
    completed_tasks_count: toInt(r.completed_tasks_count, 0),
    completed_quests_count: toInt(r.completed_quests_count, 0),
  };
}

export function normalizeGamificationEvent(row: unknown): GamificationEvent | null {
  const r = (row ?? {}) as Record<string, unknown>;
  if (!r.id || !r.event_type) {
    log.warn("event with missing id/event_type discarded");
    return null;
  }
  return {
    id: String(r.id),
    event_type: r.event_type as GamificationEventType,
    xp_amount: toInt(r.xp_amount, 0),
    guild_xp: toInt(r.guild_xp, 0),
    reference_type: (r.reference_type as string | null) ?? null,
    reference_id: (r.reference_id as string | null) ?? null,
    event_date: (r.event_date as string | null) ?? null,
    metadata:
      typeof r.metadata === "object" && r.metadata !== null ? (r.metadata as Record<string, unknown>) : {},
    created_at: String(r.created_at ?? new Date().toISOString()),
  };
}

// ---------------------------------------------------------------------------
// Labels para exibição no histórico
// ---------------------------------------------------------------------------

const EVENT_LABELS: Record<GamificationEventType, string> = {
  daily_login: "Presença diária",
  post_created: "Postagem criada",
  post_completed: "Postagem concluída",
  guild_task_completed: "Tarefa da Guilda concluída",
  individual_quest_completed: "Quest concluída",
  guild_quest_completed: "Quest coletiva concluída",
  streak_bonus: "Bônus de sequência",
  manual_adjustment: "Ajuste manual",
};

export function gamificationEventLabel(type: GamificationEventType | string): string {
  return EVENT_LABELS[type as GamificationEventType] ?? String(type);
}

export function gamificationEventDescription(ev: GamificationEvent): string {
  const parts: string[] = [];
  if (ev.xp_amount > 0) parts.push(`+${ev.xp_amount} XP pessoal`);
  if (ev.guild_xp > 0) parts.push(`+${ev.guild_xp} XP guilda`);
  return parts.join(" · ");
}
