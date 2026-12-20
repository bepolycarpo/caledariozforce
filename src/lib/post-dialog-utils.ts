import type { DriveLink } from "@/lib/posts";
import { localDateISO } from "@/lib/task-core";

/**
 * Utilitários puros extraídos do PostDialog (Onda 2.5).
 * Nenhuma função aqui acessa React state, refs, Supabase, localStorage ou toast.
 * O objetivo é isolar cálculos determinísticos para permitir teste unitário e
 * reduzir a superfície visual do orquestrador sem alterar regras de negócio.
 */

export const DRIVE_LINK_DEFAULT_LABELS = ["Capa", "Vídeo", "Descrição"] as const;

/**
 * Rótulo padrão do próximo link do Drive baseado apenas na quantidade atual.
 * Reproduz o comportamento anterior do handler inline no PostDialog.
 */
export function getNextDriveLinkLabel(currentLength: number): string {
  return DRIVE_LINK_DEFAULT_LABELS[currentLength] ?? "Link";
}

/**
 * Determina se um rascunho persistido tem conteúdo relevante o suficiente para
 * ser proposto ao usuário na restauração. Mantém exatamente as mesmas
 * condições da versão inline anterior.
 */
export function hasMeaningfulDraft(draft: unknown): boolean {
  if (!draft || typeof draft !== "object") return false;
  const d = draft as Record<string, unknown>;
  const driveLen = Array.isArray(d.drive_links) ? d.drive_links.length : 0;
  const platformsLen = Array.isArray(d.platforms) ? d.platforms.length : 0;
  return Boolean(d.title || d.caption || d.notes || driveLen > 0 || platformsLen > 0);
}

/**
 * Normaliza array de drive_links removendo entradas sem URL e aparando espaços.
 * Não valida schema http/https — a validação continua no shell para preservar
 * o momento e o formato dos toasts.
 */
export function cleanDriveLinks(links: DriveLink[]): DriveLink[] {
  return links
    .map((l) => ({ label: (l.label || "").trim() || "Link", url: (l.url || "").trim() }))
    .filter((l) => l.url.length > 0);
}

/**
 * Passo em dias para cada preset de recorrência. `none` e valores desconhecidos
 * devolvem 0 (nenhuma cópia deve ser criada).
 */
export function computeRecurrenceStepDays(recurrence: string): number {
  switch (recurrence) {
    case "daily": return 1;
    case "every2": return 2;
    case "weekly": return 7;
    case "biweekly": return 14;
    case "monthly": return 30;
    default: return 0;
  }
}

/**
 * Gera datas futuras (ISO YYYY-MM-DD) para as cópias recorrentes a partir de
 * uma data base ISO. Puro — sem side effects.
 */
export function buildRecurrenceDates(baseDateISO: string, stepDays: number, count: number): string[] {
  if (stepDays <= 0 || count <= 0) return [];
  const base = new Date(`${baseDateISO}T00:00:00`);
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + stepDays * i);
    out.push(localDateISO(d));
  }
  return out;
}
