export const Z_NEWS_CATEGORIES = [
  { value: "anime", label: "Anime" },
  { value: "manga", label: "Mangá" },
  { value: "games", label: "Games" },
  { value: "cinema", label: "Cinema" },
  { value: "series", label: "Séries" },
  { value: "cultura_pop", label: "Cultura Pop" },
  { value: "tecnologia", label: "Tecnologia Geek" },
  { value: "cosplay", label: "Cosplay" },
  { value: "eventos", label: "Eventos Nerds BR" },
] as const;

export const Z_NEWS_RELEVANCE = [
  { value: "baixa", label: "Baixa", color: "hsl(var(--muted-foreground))" },
  { value: "media", label: "Média", color: "hsl(var(--primary))" },
  { value: "alta", label: "Alta", color: "hsl(var(--type-reels))" },
  { value: "urgente", label: "Urgente", color: "hsl(var(--destructive))" },
] as const;

export const Z_NEWS_FORMATS = [
  "Reels",
  "Stories",
  "Carrossel",
  "TikTok",
  "Shorts",
  "ZCAST",
  "Artigo",
  "Cobertura",
] as const;

export const Z_NEWS_STATUSES = [
  { value: "nova", label: "Nova" },
  { value: "salva", label: "Salva" },
  { value: "em_analise", label: "Em análise" },
  { value: "transformada", label: "Transformada em conteúdo" },
  { value: "descartada", label: "Descartada" },
] as const;

export type ZNewsRelevance = typeof Z_NEWS_RELEVANCE[number]["value"];
export type ZNewsFormat = typeof Z_NEWS_FORMATS[number];
export type ZNewsStatus = typeof Z_NEWS_STATUSES[number]["value"];

export interface ZNewsItem {
  id: string;
  title: string;
  summary: string | null;
  category: string | null;
  source_name: string | null;
  source_url: string | null;
  original_url: string | null;
  image_url: string | null;
  published_at: string | null;
  relevance: ZNewsRelevance;
  suggested_format: ZNewsFormat | null;
  editorial_status: ZNewsStatus;
  zforce_angle: string | null;
  hook_suggestion: string | null;
  caption_suggestion: string | null;
  created_at: string;
  updated_at: string;
}

export function categoryLabel(v: string | null): string {
  return Z_NEWS_CATEGORIES.find((c) => c.value === v)?.label ?? (v ?? "—");
}

export function statusLabel(v: string): string {
  return Z_NEWS_STATUSES.find((s) => s.value === v)?.label ?? v;
}

export function relevanceMeta(v: string) {
  return Z_NEWS_RELEVANCE.find((r) => r.value === v) ?? Z_NEWS_RELEVANCE[1];
}

/** Map suggested Z News format to the calendar post type. */
export function formatToPostType(fmt: string | null): string {
  switch (fmt) {
    case "Reels":
    case "TikTok":
    case "Shorts":
      return "Reels";
    case "Stories":
      return "Stories";
    case "Carrossel":
    case "Artigo":
      return "Post feed";
    case "ZCAST":
      return "Podcast";
    case "Cobertura":
      return "Outros";
    default:
      return "Outros";
  }
}
