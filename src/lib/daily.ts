export type DailyKind = "production" | "script" | "recording_day";

export interface DailyItem {
  id: string;
  kind: DailyKind;
  title: string;
  date: string;
  responsible: string | null;
  notes: string | null;
  data: Record<string, unknown>;
  progress: number;
  owner_id: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
  completed?: boolean;
  completed_at?: string | null;
  completed_by?: string | null;
  completion_note?: string | null;
  priority?: string | null;
  is_blocked?: boolean | null;
  blocked_reason?: string | null;
  next_action?: string | null;
  unblock_expected_at?: string | null;
}

// ---------- PRODUÇÃO DE VÍDEO ----------

export interface ProductionEquipItem {
  key: string;
  label: string;
  checked: boolean;
  detail?: string; // ex.: "iPhone Pro Max", "2 extensores"
  equipment_ids?: string[]; // ids de equipamentos cadastrados vinculados a esta linha
  answer?: "yes" | "no" | null; // para itens sim/não (config e finalização)
}

export interface ProductionData {
  usage: string;
  cameras: ProductionEquipItem[];
  audio: ProductionEquipItem[];
  stabilization: ProductionEquipItem[];
  lighting: ProductionEquipItem[];
  energy: ProductionEquipItem[];
  config: ProductionEquipItem[]; // Configuração de gravação
  finalization: ProductionEquipItem[];
  linked_equipment_ids: string[]; // equipamentos cadastrados no sistema
  extra_equipment: ProductionEquipItem[]; // equipamentos avulsos
  calendar_event_id?: string | null; // evento "🎥 Produção: X" no calendário
}

const item = (key: string, label: string): ProductionEquipItem => ({ key, label, checked: false, detail: "" });

export function defaultProductionData(): ProductionData {
  return {
    usage: "",
    cameras: [item("cam_principal", "Câmera Principal"), item("cam_secundaria", "Câmera Secundária")],
    audio: [item("microfone", "Microfone")],
    stabilization: [item("tripe", "Tripé"), item("cabeca", "Cabeça"), item("joelho", "Joelho")],
    lighting: [item("luz_led", "Luz LED"), item("softbox", "Softbox")],
    energy: [
      item("baterias", "Baterias carregadas"),
      item("powerbank", "Powerbank"),
      item("espaco", "Espaço disponível para gravação"),
    ],
    calendar_event_id: null,
    config: [
      item("bateria_conferida", "Bateria conferida"),
      item("cartao_inserido", "Cartão inserido"),
      item("resolucao_configurada", "Resolução configurada"),
      item("audio_testado", "Áudio testado"),
      item("enquadramento_conferido", "Enquadramento conferido"),
    ],
    finalization: [
      item("cenas_gravadas", "Todas as cenas gravadas"),
      item("audios_conferidos", "Áudios conferidos"),
      item("arquivos_salvos", "Arquivos salvos"),
    ],
    linked_equipment_ids: [],
    extra_equipment: [],
  };
}


// ---------- ROTEIRO ----------

export interface ScriptData {
  script_text: string;
  estimated_duration_min: number | null;
  checklist: ProductionEquipItem[]; // reusa mesma shape
  actor_ids: string[]; // profiles convidados a atuar
  notified_actor_ids: string[]; // profiles que já receberam email de convite
  calendar_event_id?: string | null; // evento "Roteiro: X" no calendário
  // Fase de gravação (preenchida automaticamente pelo Dia de Gravação)
  recording_date?: string | null;
  recording_calendar_event_id?: string | null;
  // Fase de edição (preenchida manualmente no formulário do roteiro)
  edited?: boolean;
  edited_date?: string | null;
  edited_calendar_event_id?: string | null;
}

export function defaultScriptData(): ScriptData {
  return {
    script_text: "",
    estimated_duration_min: null,
    checklist: [
      item("introducao", "Introdução escrita"),
      item("corpo", "Corpo escrito"),
      item("cta", "CTA definido"),
      item("revisado", "Revisado"),
      item("cronometrado", "Cronometrado"),
    ],
    actor_ids: [],
    notified_actor_ids: [],
    calendar_event_id: null,
    recording_date: null,
    recording_calendar_event_id: null,
    edited: false,
    edited_date: null,
    edited_calendar_event_id: null,
  };
}

// ---------- DIA DE GRAVAÇÃO ----------

export interface RecordingVideoLine {
  id: string;
  name: string;
  estimated_duration_min?: number | null;
  done: boolean;
  script_id?: string | null;
}


export interface RecordingDayData {
  location: string;
  start_time: string | null; // HH:MM
  end_time: string | null;
  videos: RecordingVideoLine[];
  calendar_event_id?: string | null; // evento principal "🎬 Dia de gravação — X"
}

export function defaultRecordingDayData(): RecordingDayData {
  return {
    location: "",
    start_time: null,
    end_time: null,
    videos: [],
    calendar_event_id: null,
  };
}

// ---------- META ----------

import { ClipboardList, FileText, Video, type LucideIcon } from "lucide-react";

export const KIND_META: Record<DailyKind, { label: string; short: string; icon: LucideIcon; accent: string; tint: string }> = {
  production: {
    label: "Produção de Vídeo",
    short: "Produção",
    icon: Video,
    accent: "text-sky-600 dark:text-sky-400",
    tint: "bg-sky-500/10",
  },
  script: {
    label: "Roteiro",
    short: "Roteiro",
    icon: FileText,
    accent: "text-violet-600 dark:text-violet-400",
    tint: "bg-violet-500/10",
  },
  recording_day: {
    label: "Dia de Gravação",
    short: "Gravação",
    icon: ClipboardList,
    accent: "text-amber-600 dark:text-amber-400",
    tint: "bg-amber-500/10",
  },
};

// "script" foi removido da UI (agora vive na aba Roteiros).
// Mantemos o tipo em DailyKind para não quebrar dados legados.
export const DAILY_KINDS: DailyKind[] = ["production", "recording_day"];

// ---------- PROGRESSO ----------

function progressForItems(items: ProductionEquipItem[]) {
  return { total: items.length, done: items.filter((i) => i.checked).length };
}

/**
 * Calcula progresso 0-100 do item conforme seu kind.
 */
export function computeProgress(kind: DailyKind, data: Record<string, unknown>): number {
  if (kind === "production") {
    const d = data as unknown as ProductionData;
    const groups = [d.cameras, d.audio, d.stabilization, d.lighting, d.energy, d.config, d.finalization, d.extra_equipment];

    let total = 0;
    let done = 0;
    for (const g of groups) {
      if (!Array.isArray(g)) continue;
      const p = progressForItems(g as ProductionEquipItem[]);
      total += p.total;
      done += p.done;
    }
    return total > 0 ? Math.round((done / total) * 100) : 0;
  }
  if (kind === "script") {
    const d = data as unknown as ScriptData;
    if (!Array.isArray(d.checklist)) return 0;
    const p = progressForItems(d.checklist);
    return p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;
  }
  if (kind === "recording_day") {
    const d = data as unknown as RecordingDayData;
    if (!Array.isArray(d.videos) || d.videos.length === 0) return 0;
    const done = d.videos.filter((v) => v.done).length;
    return Math.round((done / d.videos.length) * 100);
  }
  return 0;
}

/**
 * Retorna contagem "done/total" (ex.: "12/14") para exibir na lista.
 */
export function progressLabel(kind: DailyKind, data: Record<string, unknown>): string {
  if (kind === "production") {
    const d = data as unknown as ProductionData;
    const groups = [d.cameras, d.audio, d.stabilization, d.lighting, d.energy, d.config, d.finalization, d.extra_equipment];
    let total = 0;
    let done = 0;
    for (const g of groups) {
      if (!Array.isArray(g)) continue;
      const p = progressForItems(g as ProductionEquipItem[]);
      total += p.total;
      done += p.done;
    }
    return `${done}/${total}`;
  }
  if (kind === "script") {
    const d = data as unknown as ScriptData;
    if (!Array.isArray(d.checklist)) return "0/0";
    const p = progressForItems(d.checklist);
    return `${p.done}/${p.total}`;
  }
  if (kind === "recording_day") {
    const d = data as unknown as RecordingDayData;
    const total = Array.isArray(d.videos) ? d.videos.length : 0;
    const done = total > 0 ? d.videos.filter((v) => v.done).length : 0;
    return `${done}/${total} vídeos`;
  }
  return "";
}

export function defaultDataFor(kind: DailyKind): Record<string, unknown> {
  if (kind === "production") return defaultProductionData() as unknown as Record<string, unknown>;
  if (kind === "script") return defaultScriptData() as unknown as Record<string, unknown>;
  return defaultRecordingDayData() as unknown as Record<string, unknown>;
}

// ---------- STATUS DERIVADO ----------

export type DailyStatus = "new" | "in_progress" | "done" | "overdue";

export interface StatusMeta {
  label: string;
  short: string;
  cls: string;      // pill class
  ring: string;     // outline class on cards
  dot: string;      // dot background
}

export const STATUS_META: Record<DailyStatus, StatusMeta> = {
  new:         { label: "Novo",          short: "Novo",  cls: "bg-muted text-muted-foreground",            ring: "",                            dot: "bg-muted-foreground/60" },
  in_progress: { label: "Em andamento",  short: "Ativo", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300", ring: "",                          dot: "bg-sky-500" },
  done:        { label: "Concluído",     short: "OK",    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", ring: "",              dot: "bg-emerald-500" },
  overdue:     { label: "Atrasado",      short: "Atrasado", cls: "bg-destructive/15 text-destructive",     ring: "ring-1 ring-destructive/60",  dot: "bg-destructive" },
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function deriveStatus(item: Pick<DailyItem, "progress" | "date" | "completed">): DailyStatus {
  if (item.completed || item.progress >= 100) return "done";
  if (item.date < todayISO() && item.progress < 100) return "overdue";
  if (item.progress > 0) return "in_progress";
  return "new";
}

// ---------- CLONE ----------

/** Deep-clone data with checkboxes reset (útil para "Duplicar") */
export function cloneItemDataReset(kind: DailyKind, data: Record<string, unknown>): Record<string, unknown> {
  const cloned = JSON.parse(JSON.stringify(data ?? {})) as Record<string, unknown>;
  const uncheck = (arr: unknown) => {
    if (Array.isArray(arr)) {
      for (const it of arr) {
        if (it && typeof it === "object") {
          const o = it as { checked?: boolean; done?: boolean };
          if ("checked" in o) o.checked = false;
          if ("done" in o) o.done = false;
        }
      }
    }
  };
  if (kind === "production") {
    const d = cloned as unknown as ProductionData;
    uncheck(d.cameras); uncheck(d.audio); uncheck(d.stabilization);
    uncheck(d.lighting); uncheck(d.energy); uncheck(d.config);
    uncheck(d.finalization); uncheck(d.extra_equipment);
  } else if (kind === "script") {
    const d = cloned as unknown as ScriptData;
    uncheck(d.checklist);
    d.notified_actor_ids = [];
  } else {
    const d = cloned as unknown as RecordingDayData;
    uncheck(d.videos);
  }
  return cloned;
}

// ---------- METADADOS DE CARD ----------

/** Resumo curto (2-3 tokens) exibido no card, específico por kind. */
export function cardMeta(item: Pick<DailyItem, "kind" | "data">): string[] {
  const out: string[] = [];
  if (item.kind === "production") {
    const d = item.data as unknown as ProductionData;
    if (d.usage) out.push(d.usage);
    const linked = (d.linked_equipment_ids ?? []).length;
    const extras = (d.extra_equipment ?? []).length;
    if (linked || extras) out.push(`${linked + extras} equip.`);
  } else if (item.kind === "script") {
    const d = item.data as unknown as ScriptData;
    if (d.estimated_duration_min) out.push(`${d.estimated_duration_min} min`);
    const actors = (d.actor_ids ?? []).length;
    if (actors) out.push(`${actors} ator${actors > 1 ? "es" : ""}`);
  } else {
    const d = item.data as unknown as RecordingDayData;
    if (d.location) out.push(d.location);
    if (d.start_time) out.push(d.start_time.slice(0, 5));
  }
  return out;
}

