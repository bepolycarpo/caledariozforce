import type { Database } from "@/integrations/supabase/types";

export type ContentIdeaRow = Database["public"]["Tables"]["content_ideas"]["Row"];
export type ContentLineRow = Database["public"]["Tables"]["content_lines"]["Row"];
export type IdeaSubcategoryRow = Database["public"]["Tables"]["idea_subcategories"]["Row"];

export type IdeaStatus =
  | "inbox"
  | "developing"
  | "ready"
  | "planned"
  | "produced"
  | "archived"
  | "discarded";

export type IdeaPriority = "low" | "normal" | "high" | "urgent";
export type IdeaVisibility = "team" | "private";

export const IDEA_STATUS_LABELS: Record<IdeaStatus, string> = {
  inbox: "Caixa de entrada",
  developing: "Em desenvolvimento",
  ready: "Pronta para planejar",
  planned: "Planejada",
  produced: "Produzida",
  archived: "Arquivada",
  discarded: "Descartada",
};

export const IDEA_PRIORITY_LABELS: Record<IdeaPriority, string> = {
  low: "Baixa",
  normal: "Normal",
  high: "Alta",
  urgent: "Urgente",
};

export const IDEA_STATUS_ORDER: IdeaStatus[] = [
  "inbox",
  "developing",
  "ready",
  "planned",
  "produced",
  "archived",
  "discarded",
];

export const IDEA_PIPELINE_STATUSES: IdeaStatus[] = ["inbox", "developing", "ready", "planned"];

/** Normaliza tags: trim, minúsculas comparativas, remove duplicadas. */
export function normalizeTags(input: string[] | string | null | undefined): string[] {
  if (!input) return [];
  const raw = Array.isArray(input) ? input : input.split(/[,\n]/);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of raw) {
    const trimmed = t.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

export function statusBadgeTone(status: IdeaStatus): string {
  switch (status) {
    case "inbox": return "bg-muted text-muted-foreground";
    case "developing": return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "ready": return "bg-blue-500/15 text-blue-700 dark:text-blue-300";
    case "planned": return "bg-violet-500/15 text-violet-700 dark:text-violet-300";
    case "produced": return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "archived": return "bg-muted/70 text-muted-foreground line-through";
    case "discarded": return "bg-destructive/10 text-destructive line-through";
  }
}
