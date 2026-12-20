export const POST_TYPES = [
  { value: "Stories", color: "type-stories" },
  { value: "Reels", color: "type-reels" },
  { value: "YouTube", color: "type-youtube" },
  { value: "Post feed", color: "type-feed" },
  { value: "Live", color: "type-live" },
  { value: "Enquete", color: "type-enquete" },
  { value: "Podcast", color: "type-podcast" },
  { value: "Aniversário integrante ZForce", color: "type-aniversario" },
  { value: "Outros", color: "type-outros" },
] as const;
import { localDateISO } from "@/lib/task-core";

export type PodcastStage = "gravacao" | "edicao" | "publicacao";

export const PODCAST_STAGE_LABEL: Record<PodcastStage, string> = {
  gravacao: "Gravação",
  edicao: "Edição",
  publicacao: "Publicação",
};

export const PODCAST_STAGE_ICON: Record<PodcastStage, string> = {
  gravacao: "🎙️",
  edicao: "✂️",
  publicacao: "📢",
};


/**
 * Novo workflow ZFORCE — 10 status na ordem lógica de produção.
 * Cores neon vivem em index.css como tokens --status-*.
 */
export const POST_STATUSES = [
  { value: "para_comecar", label: "Para Começar", color: "status-para-comecar", category: "producao" },
  { value: "para_reparar", label: "Para Reparar", color: "status-para-reparar", category: "producao" },
  { value: "para_gravar", label: "Para Gravar", color: "status-para-gravar", category: "producao" },
  { value: "para_editar", label: "Para Editar", color: "status-para-editar", category: "producao" },
  { value: "criando_arte", label: "Criando Arte", color: "status-criando-arte", category: "refinamento" },
  { value: "para_revisar", label: "Para Revisar", color: "status-para-revisar", category: "refinamento" },
  { value: "editado", label: "Editado", color: "status-editado", category: "refinamento" },
  { value: "separado", label: "Separado", color: "status-separado", category: "refinamento" },
  { value: "programado", label: "Programado", color: "status-programado", category: "finalizacao" },
  { value: "finalizado", label: "Finalizado", color: "status-finalizado", category: "finalizacao" },
] as const;

export const STATUS_CATEGORIES = [
  { id: "producao", label: "Produção", accent: "hsl(var(--status-para-gravar))" },
  { id: "refinamento", label: "Refinamento", accent: "hsl(var(--status-criando-arte))" },
  { id: "finalizacao", label: "Finalização", accent: "hsl(var(--status-finalizado))" },
] as const;

/** Aliases dos status antigos → novos (para dados legados que possam surgir em fluxos externos). */
const LEGACY_STATUS_MAP: Record<string, string> = {
  Ideia: "para_comecar",
  Roteiro: "para_comecar",
  "Produção": "para_gravar",
  "Producao": "para_gravar",
  Editando: "para_editar",
  "Edição finalizada": "para_revisar",
  "Edicao finalizada": "para_revisar",
  Agendado: "programado",
  Publicado: "finalizado",
};

export function normalizeStatus(status: string | null | undefined): string {
  if (!status) return "para_comecar";
  return LEGACY_STATUS_MAP[status] ?? status;
}

export function statusLabel(status: string): string {
  const normalized = normalizeStatus(status);
  const s = POST_STATUSES.find((x) => x.value === normalized);
  return s?.label ?? status;
}

/** True when a post's date is in the past and it isn't finalized/completed. */
export function isPostOverdue(p: Pick<Post, "date" | "status" | "completed">): boolean {
  if (p.completed) return false;
  const s = normalizeStatus(p.status);
  if (s === "finalizado" || s === "programado") return false;
  const today = localDateISO();
  return p.date < today;
}

/**
 * Display metadata for the status chip (label + tone + overdue override).
 * Overdue posts render as a red "Atrasado" chip regardless of the real status.
 */
export function getDisplayStatus(p: Pick<Post, "date" | "status" | "completed">) {
  const overdue = isPostOverdue(p);
  const normalized = normalizeStatus(p.status);
  if (overdue) {
    return { label: "Atrasado", color: "hsl(var(--destructive))", overdue: true, real: normalized };
  }
  const s = POST_STATUSES.find((x) => x.value === normalized);
  return {
    label: s?.label ?? p.status,
    color: s ? `hsl(var(--${s.color}))` : "hsl(var(--status-para-comecar))",
    overdue: false,
    real: normalized,
  };
}

export type PostType = typeof POST_TYPES[number]["value"];
export type PostStatus = typeof POST_STATUSES[number]["value"];

export interface DriveLink {
  label: string;
  url: string;
}

/** Normalize legacy drive_url + drive_links into a single list. */
export function getDriveLinks(p: Pick<Post, "drive_url" | "drive_links">): DriveLink[] {
  const list = Array.isArray(p.drive_links) ? p.drive_links : [];
  const clean = list
    .filter((l): l is DriveLink => !!l && typeof l.url === "string" && l.url.trim().length > 0)
    .map((l) => ({ label: (l.label || "Link").trim() || "Link", url: l.url.trim() }));
  if (clean.length === 0 && p.drive_url) {
    return [{ label: "Drive", url: p.drive_url }];
  }
  return clean;
}

/** Sort posts inside a day: timed ascending first, then untimed. */
export function sortByTime<T extends { time?: string | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.time ? a.time.slice(0, 5) : "99:99";
    const tb = b.time ? b.time.slice(0, 5) : "99:99";
    return ta.localeCompare(tb);
  });
}

export interface Post {
  id: string;
  title: string;
  date: string;
  time: string | null;
  type: string;
  status: string;
  owner: string | null;
  campaign: string | null;
  caption: string | null;
  notes: string | null;
  updated_by: string | null;
  cover_url?: string | null;
  drive_url?: string | null;
  drive_links?: DriveLink[] | unknown | null;
  google_event_id?: string | null;
  completed?: boolean;
  completed_at?: string | null;
  completed_by?: string | null;
  platforms?: string[] | null;
  birthday_user_ids?: string[] | null;
  podcast_id?: string | null;
  podcast_stage?: PodcastStage | null;
  script_id?: string | null;
  priority?: string | null;
  is_blocked?: boolean | null;
  blocked_reason?: string | null;
  next_action?: string | null;
  unblock_expected_at?: string | null;
  created_at: string;
  updated_at: string;
}


export function typeColor(type: string): string {
  const t = POST_TYPES.find((x) => x.value === type);
  return t ? `hsl(var(--${t.color}))` : "hsl(var(--type-outros))";
}

export function statusColor(status: string): string {
  const normalized = normalizeStatus(status);
  const s = POST_STATUSES.find((x) => x.value === normalized);
  return s ? `hsl(var(--${s.color}))` : "hsl(var(--status-para-comecar))";
}

export function colorFor(p: Post, mode: "type" | "status"): string {
  return mode === "status" ? statusColor(p.status) : typeColor(p.type);
}
