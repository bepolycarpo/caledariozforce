/**
 * Sistema de XP diário — utilidades puras.
 * Onda 6.6.
 *
 * Nível: `L = floor(sqrt(xp/100)) + 1` (mesma fórmula usada no servidor).
 * XP acumulado para atingir o nível N: `100 * (N-1)^2`.
 */

export interface UserXpSnapshot {
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  last_daily_reward_date: string | null;
}

export interface ClaimDailyXpResult {
  awarded: boolean;
  already_claimed: boolean;
  xp_awarded: number;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  next_level_xp: number;
}

/** XP mínimo cumulativo para atingir o nível N. */
export function xpForLevel(level: number): number {
  const l = Math.max(1, level);
  return 100 * (l - 1) * (l - 1);
}

/** Nível derivado do total de XP. */
export function levelForXp(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 100)) + 1);
}

/** Progresso 0..1 dentro do nível atual. */
export function progressWithinLevel(xp: number): number {
  const level = levelForXp(xp);
  const current = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const range = Math.max(1, next - current);
  return Math.min(1, Math.max(0, (xp - current) / range));
}
