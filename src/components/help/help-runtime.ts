import { createLogger } from "@/lib/logger";
import type { HelpAnalyticsEvent, TutorialStep } from "./types";

const log = createLogger("help");

/** Callback interno de analytics — no-op por padrão nesta onda. */
export function trackHelpEvent(event: HelpAnalyticsEvent, payload?: Record<string, unknown>): void {
  log.debug(event, payload);
}

/** Retorna true se o alvo existir no DOM (via data-help-id). */
export function targetExists(target: string | undefined): boolean {
  if (!target) return true;
  if (typeof document === "undefined") return false;
  return !!document.querySelector(`[data-help-id="${CSS.escape(target)}"]`);
}

/**
 * Filtra passos cujo alvo é opcional e não está renderizado.
 * Passos sem `target` sempre passam. Passos obrigatórios com alvo ausente
 * permanecem (o tutorial os mostrará em modo centralizado + logger.warn).
 */
export function filterAvailableSteps(steps: TutorialStep[]): TutorialStep[] {
  return steps.filter((s) => {
    if (!s.target) return true;
    const exists = targetExists(s.target);
    if (!exists && !s.optional) {
      log.warn("required tutorial target missing", { stepId: s.id, target: s.target });
      return true; // mantém, mas o passo cai em modo centralizado
    }
    return exists;
  });
}
