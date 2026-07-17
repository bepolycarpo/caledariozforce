/**
 * Persistência do progresso de tutoriais de ajuda (Onda 6.0).
 *
 * Estratégia inicial:
 *   - localStorage por usuário (chave composta com userId + tutorialId + versão);
 *   - falhas de storage são no-op silencioso (logger.debug);
 *   - API isolada para futura migração ao Supabase sem tocar nos consumidores.
 *
 * Formato da chave:  zforce:help:{userId|anon}:{tutorialId}:v{version}
 * Formato do valor:  JSON { status, updatedAt }
 *
 * status: "completed" | "skipped" | "in_progress"
 */

import { safeStorage } from "@/lib/safe-storage";
import { createLogger } from "@/lib/logger";

const log = createLogger("help");

export type TutorialStatus = "completed" | "skipped" | "in_progress";

export interface HelpProgress {
  status: TutorialStatus;
  updatedAt: string; // ISO
}

function buildKey(tutorialId: string, version: number, userId?: string | null): string {
  const owner = userId?.trim() || "anon";
  return `zforce:help:${owner}:${tutorialId}:v${version}`;
}

export function loadHelpProgress(
  tutorialId: string,
  version: number,
  userId?: string | null,
): HelpProgress | null {
  const raw = safeStorage.get(buildKey(tutorialId, version, userId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<HelpProgress>;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.status !== "completed" && parsed.status !== "skipped" && parsed.status !== "in_progress") {
      return null;
    }
    return {
      status: parsed.status,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch (err) {
    log.debug("progress parse failed", { tutorialId, err });
    return null;
  }
}

export function saveHelpProgress(
  tutorialId: string,
  version: number,
  progress: HelpProgress,
  userId?: string | null,
): void {
  try {
    safeStorage.set(buildKey(tutorialId, version, userId), JSON.stringify(progress));
  } catch (err) {
    log.debug("progress save failed", { tutorialId, err });
  }
}

export function markTutorialCompleted(tutorialId: string, version: number, userId?: string | null): void {
  saveHelpProgress(tutorialId, version, { status: "completed", updatedAt: new Date().toISOString() }, userId);
}

export function markTutorialSkipped(tutorialId: string, version: number, userId?: string | null): void {
  saveHelpProgress(tutorialId, version, { status: "skipped", updatedAt: new Date().toISOString() }, userId);
}

export function resetTutorialProgress(tutorialId: string, version: number, userId?: string | null): void {
  safeStorage.remove(buildKey(tutorialId, version, userId));
}

export function isTutorialFinished(
  tutorialId: string,
  version: number,
  userId?: string | null,
): boolean {
  const p = loadHelpProgress(tutorialId, version, userId);
  return p?.status === "completed" || p?.status === "skipped";
}
