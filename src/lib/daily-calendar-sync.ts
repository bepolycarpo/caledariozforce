/**
 * Sincronização unificada Dia a Dia ZForce ↔ Calendário.
 *
 * Cada tipo de checklist (produção, roteiro, dia de gravação) mantém um ou
 * mais eventos no calendário sempre atualizados. Este módulo é o único lugar
 * que constrói os drafts de evento — assim o formato fica consistente.
 */
import type { DailyItem, ProductionData, RecordingDayData, ScriptData } from "./daily";
import type { EventItem, EventCategory, EventStatus } from "./events";
import { createLogger } from "./logger";

const log = createLogger("daily-calendar-sync");

export type EventDraft = Partial<EventItem> & { title: string; date: string };

export interface SyncContext {
  events: EventItem[];
  createEvent: (input: EventDraft) => Promise<string | null>;
  updateEvent: (id: string, patch: Partial<EventItem>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  updateItem: (id: string, patch: Partial<DailyItem>) => Promise<void>;
  allItems: DailyItem[];
  updatedByName?: string | null;
}

// ---------------------------------------------------------------- BUILDERS

function truncate(s: string, max = 800) {
  if (!s) return "";
  return s.length > max ? `${s.slice(0, max).trimEnd()}…` : s;
}

/** Evento principal de um Roteiro (fase de escrita/planejamento). */
export function buildScriptEvent(
  title: string,
  date: string,
  data: ScriptData,
  actorNames: string[] = [],
  responsible?: string | null,
): EventDraft {
  const desc: string[] = [];
  if (data.estimated_duration_min) desc.push(`⏱️ Duração estimada: ${data.estimated_duration_min} min`);
  if (actorNames.length) desc.push(`👥 Elenco: ${actorNames.join(", ")}`);
  if (responsible) desc.push(`✍️ Responsável: ${responsible}`);
  if (data.script_text?.trim()) desc.push(`\n${truncate(data.script_text.trim())}`);
  const status: EventStatus = "planejado";
  return {
    title: `📝 Roteiro: ${title}`,
    date,
    time: null,
    end_time: null,
    category: "gravacao" as EventCategory,
    status,
    notes: desc.join("\n") || null,
  };
}

/** Evento da fase de Gravação de um roteiro específico (vinculado ao dia de gravação). */
export function buildScriptRecordingEvent(
  scriptTitle: string,
  date: string,
  startTime: string | null,
  endTime: string | null,
  location: string | null,
): EventDraft {
  return {
    title: `🎬 Gravação: ${scriptTitle}`,
    date,
    time: startTime,
    end_time: endTime,
    venue: location,
    location,
    category: "gravacao" as EventCategory,
    status: "confirmado" as EventStatus,
  };
}

/** Evento da fase de Edição de um roteiro. */
export function buildScriptEditingEvent(scriptTitle: string, date: string): EventDraft {
  return {
    title: `✂️ Edição: ${scriptTitle}`,
    date,
    time: null,
    end_time: null,
    category: "gravacao" as EventCategory,
    status: "concluido" as EventStatus,
    notes: "Fase de edição concluída.",
  };
}

/** Evento principal do Dia de Gravação (com horário, local, lista de vídeos). */
export function buildRecordingDayEvent(
  title: string,
  date: string,
  data: RecordingDayData,
  responsible?: string | null,
): EventDraft {
  const videos = (data.videos ?? []).filter(v => v.name?.trim());
  const desc: string[] = [];
  if (responsible) desc.push(`🎬 Responsável: ${responsible}`);
  if (videos.length) {
    const total = videos.length;
    const done = videos.filter(v => v.done).length;
    desc.push(`🎞️ Vídeos previstos (${done}/${total}):`);
    for (const v of videos) {
      const mark = v.done ? "✔" : "•";
      const dur = v.estimated_duration_min ? ` (${v.estimated_duration_min} min)` : "";
      desc.push(`  ${mark} ${v.name}${dur}`);
    }
  }
  const loc = data.location?.trim() || null;
  return {
    title: `🎬 Dia de Gravação: ${title}`,
    date,
    time: data.start_time,
    end_time: data.end_time,
    venue: loc,
    location: loc,
    category: "gravacao" as EventCategory,
    status: "confirmado" as EventStatus,
    notes: desc.join("\n") || null,
  };
}

/** Evento principal de uma Produção de vídeo. */
export function buildProductionEvent(
  title: string,
  date: string,
  data: ProductionData,
  progressPct: number,
  responsible?: string | null,
  notes?: string | null,
): EventDraft {
  const desc: string[] = [];
  if (data.usage) desc.push(`🎯 Utilização: ${data.usage}`);
  if (responsible) desc.push(`🎥 Responsável: ${responsible}`);
  const linked = (data.linked_equipment_ids ?? []).length;
  const extras = (data.extra_equipment ?? []).length;
  if (linked || extras) desc.push(`🎒 Equipamentos: ${linked + extras} item(ns)`);
  const configNo = (data.config ?? []).filter(c => c.answer === "no").length;
  const finNo = (data.finalization ?? []).filter(c => c.answer === "no").length;
  if (configNo) desc.push(`⚠️ Configuração: ${configNo} item(ns) marcados como "Não"`);
  if (finNo) desc.push(`⚠️ Finalização: ${finNo} item(ns) marcados como "Não"`);
  desc.push(`📊 Checklist: ${progressPct}% concluído`);
  if (notes?.trim()) desc.push(`\n${notes.trim()}`);
  const status: EventStatus = progressPct >= 100 ? "concluido" : "confirmado";
  return {
    title: `🎥 Produção: ${title}`,
    date,
    time: null,
    end_time: null,
    category: "gravacao" as EventCategory,
    status,
    notes: desc.join("\n") || null,
  };
}

// ---------------------------------------------------------------- UPSERT

/** Cria ou atualiza; se o id existente já não existe mais, recria. */
export async function upsertEvent(
  ctx: SyncContext,
  existingId: string | null | undefined,
  draft: EventDraft,
): Promise<string | null> {
  const stillExists = existingId && ctx.events.some(e => e.id === existingId);
  if (stillExists) {
    try {
      await ctx.updateEvent(existingId!, { ...draft, updated_by: ctx.updatedByName ?? null } as Partial<EventItem>);
      return existingId!;
    } catch (err) {
      console.error("upsertEvent update failed, will recreate:", err);
    }
  }
  const dup = ctx.events.find(e => e.date === draft.date && e.title === draft.title);
  if (dup) return dup.id;
  try {
    return await ctx.createEvent({ ...draft, updated_by: ctx.updatedByName ?? null });
  } catch (err) {
    console.error("upsertEvent create failed:", err);
    return null;
  }
}

async function safeDelete(ctx: SyncContext, id: string | null | undefined) {
  if (!id) return;
  if (!ctx.events.some(e => e.id === id)) return;
  try { await ctx.deleteEvent(id); }
  catch (err) { console.error("delete event failed:", err); }
}

// ---------------------------------------------------------------- ORCHESTRATORS

/**
 * Sincroniza um item do tipo "script" com o calendário.
 * Retorna a `data` atualizada (com event ids preenchidos).
 */
export async function syncScript(
  ctx: SyncContext,
  title: string,
  date: string,
  data: ScriptData,
  actorNames: string[],
  responsible: string | null,
): Promise<ScriptData> {
  let next: ScriptData = { ...data };

  // 1) evento principal do roteiro
  const mainDraft = buildScriptEvent(title, date, next, actorNames, responsible);
  const mainId = await upsertEvent(ctx, next.calendar_event_id, mainDraft);
  next = { ...next, calendar_event_id: mainId };

  // 2) fase de edição
  if (next.edited && next.edited_date) {
    const editDraft = buildScriptEditingEvent(title, next.edited_date);
    const editId = await upsertEvent(ctx, next.edited_calendar_event_id, editDraft);
    next = { ...next, edited_calendar_event_id: editId };
  } else if (!next.edited && next.edited_calendar_event_id) {
    await safeDelete(ctx, next.edited_calendar_event_id);
    next = { ...next, edited_calendar_event_id: null };
  }

  // 3) evento da fase de gravação (se marcada manualmente via título/data no roteiro)
  if (next.recording_date) {
    const recDraft = buildScriptRecordingEvent(title, next.recording_date, null, null, null);
    const recId = await upsertEvent(ctx, next.recording_calendar_event_id, recDraft);
    next = { ...next, recording_calendar_event_id: recId };
  }

  return next;
}

/**
 * Sincroniza um item "recording_day": cria/atualiza o evento principal do dia
 * E os eventos por roteiro anexado (para roteiros com `done`).
 */
export async function syncRecordingDay(
  ctx: SyncContext,
  itemTitle: string,
  date: string,
  data: RecordingDayData,
  responsible: string | null,
): Promise<RecordingDayData> {
  let next: RecordingDayData = { ...data };

  // evento principal do dia
  const mainDraft = buildRecordingDayEvent(itemTitle, date, next, responsible);
  const mainId = await upsertEvent(ctx, next.calendar_event_id, mainDraft);
  next = { ...next, calendar_event_id: mainId };

  // por roteiro anexado com done
  for (const v of next.videos ?? []) {
    if (!v.done || !v.script_id) continue;
    const script = ctx.allItems.find(i => i.id === v.script_id);
    if (!script) continue;
    const sData = (script.data ?? {}) as unknown as ScriptData;
    const recDraft = buildScriptRecordingEvent(
      script.title,
      date,
      next.start_time,
      next.end_time,
      next.location?.trim() || null,
    );
    const eid = await upsertEvent(ctx, sData.recording_calendar_event_id, recDraft);
    if (eid && (sData.recording_calendar_event_id !== eid || sData.recording_date !== date)) {
      try {
        await ctx.updateItem(script.id, {
          data: { ...sData, recording_calendar_event_id: eid, recording_date: date },
        });
      } catch (err) {
        console.error("failed to write back recording info on script:", err);
      }
    }
  }

  return next;
}

/** Sincroniza item "production" com o calendário. */
export async function syncProduction(
  ctx: SyncContext,
  title: string,
  date: string,
  data: ProductionData,
  progressPct: number,
  responsible: string | null,
  notes: string | null,
): Promise<ProductionData> {
  const draft = buildProductionEvent(title, date, data, progressPct, responsible, notes);
  const id = await upsertEvent(ctx, data.calendar_event_id, draft);
  return { ...data, calendar_event_id: id };
}

// ---------------------------------------------------------------- CASCADE DELETE

export async function deleteLinkedEvents(ctx: SyncContext, item: DailyItem) {
  const d = (item.data ?? {}) as unknown as ScriptData & RecordingDayData & ProductionData;
  const ids = [
    d.calendar_event_id,
    d.edited_calendar_event_id,
    d.recording_calendar_event_id,
  ].filter(Boolean) as string[];
  for (const id of ids) await safeDelete(ctx, id);
}

/** Coleta ids de eventos vinculados (para UI mostrar "abrir no calendário"). */
export function collectLinkedEventIds(item: Pick<DailyItem, "data">): string[] {
  const d = (item.data ?? {}) as unknown as ScriptData & RecordingDayData & ProductionData;
  return [d.calendar_event_id, d.edited_calendar_event_id, d.recording_calendar_event_id]
    .filter(Boolean) as string[];
}
