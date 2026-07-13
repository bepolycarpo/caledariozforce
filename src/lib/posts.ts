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


export const POST_STATUSES = [
  { value: "Ideia", label: "Em planejamento", color: "status-ideia" },
  { value: "Roteiro", label: "Roteiro", color: "status-roteiro" },
  { value: "Produção", label: "Gravando", color: "status-producao" },
  { value: "Editando", label: "Em edição", color: "status-editando" },
  { value: "Edição finalizada", label: "Em revisão", color: "status-edicao-finalizada" },
  { value: "Agendado", label: "Agendado", color: "status-agendado" },
  { value: "Publicado", label: "Publicado", color: "status-publicado" },
] as const;

export function statusLabel(status: string): string {
  const s = POST_STATUSES.find((x) => x.value === status);
  return s?.label ?? status;
}

/** True when a post's date is in the past and it isn't published/completed. */
export function isPostOverdue(p: Pick<Post, "date" | "status" | "completed">): boolean {
  if (p.completed) return false;
  if (p.status === "Publicado") return false;
  const today = new Date().toISOString().slice(0, 10);
  return p.date < today;
}

/**
 * Display metadata for the status chip (label + tone + overdue override).
 * Overdue posts render as a red "Atrasado" chip regardless of the real status.
 */
export function getDisplayStatus(p: Pick<Post, "date" | "status" | "completed">) {
  const overdue = isPostOverdue(p);
  if (overdue) {
    return { label: "Atrasado", color: "hsl(var(--destructive))", overdue: true, real: p.status };
  }
  const s = POST_STATUSES.find((x) => x.value === p.status);
  return {
    label: s?.label ?? p.status,
    color: s ? `hsl(var(--${s.color}))` : "hsl(var(--status-ideia))",
    overdue: false,
    real: p.status,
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
  created_at: string;
  updated_at: string;
}


export function typeColor(type: string): string {
  const t = POST_TYPES.find((x) => x.value === type);
  return t ? `hsl(var(--${t.color}))` : "hsl(var(--type-outros))";
}

export function statusColor(status: string): string {
  const s = POST_STATUSES.find((x) => x.value === status);
  return s ? `hsl(var(--${s.color}))` : "hsl(var(--status-ideia))";
}

export function colorFor(p: Post, mode: "type" | "status"): string {
  return mode === "status" ? statusColor(p.status) : typeColor(p.type);
}
