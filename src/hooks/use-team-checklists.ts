import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import type { ChecklistArea, ChecklistCategory, ChecklistData, ChecklistHistory, ChecklistStatus, ChecklistBlockReason, ChecklistTask, TaskInput, TeamChecklist } from "@/lib/team-checklists";
import { localDateISO } from "@/lib/task-core";

const log = createLogger("team-checklists");

export function useTeamChecklists() {
  const [data, setData] = useState<ChecklistData>({ areas: [], categories: [], checklists: [], tasks: [], supporters: [], profiles: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const today = new Date();
    const through = new Date(today); through.setDate(through.getDate() + 30);
    const { error: generationError } = await supabase.rpc("generate_checklist_occurrences", { _through: localDateISO(through) });
    if (generationError) log.warn("occurrence generation failed", generationError);
    const [areas, categories, checklists, tasks, supporters, profiles] = await Promise.all([
      supabase.from("checklist_areas").select("*").order("position"),
      supabase.from("checklist_categories").select("*").order("position"),
      supabase.from("team_checklists").select("*").order("position"),
      supabase.from("checklist_tasks").select("*").eq("is_recurrence_template", false).order("scheduled_date").order("position"),
      supabase.from("checklist_task_supporters").select("task_id,user_id"),
      supabase.from("profiles").select("id,display_name,email,avatar_url").eq("approved", true).order("display_name"),
    ]);
    const firstError = [areas.error, categories.error, checklists.error, tasks.error, supporters.error, profiles.error].find(Boolean);
    if (firstError) { log.error("load failed", firstError); setError("Não foi possível carregar os checklists."); return; }
    setData({ areas: areas.data ?? [], categories: categories.data ?? [], checklists: checklists.data ?? [], tasks: tasks.data ?? [], supporters: supporters.data ?? [], profiles: profiles.data ?? [] });
    setError(null);
  }, []);

  useEffect(() => {
    setLoading(true); void load().finally(() => setLoading(false));
    const channel = supabase.channel(`team-checklists-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "checklist_areas" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "checklist_categories" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "team_checklists" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "checklist_tasks" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "checklist_task_supporters" }, () => void load()).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [load]);

  const createTask = useCallback(async (input: TaskInput) => {
    const recurring = input.recurrence !== "none";
    const payload = {
      checklist_id: input.checklist_id, title: input.title.trim(), description: input.description?.trim() || null,
      responsible_id: input.responsible_id, scheduled_date: input.scheduled_date, scheduled_time: input.scheduled_time || null,
      time_slots: input.time_slots ?? [], due_at: input.due_at || null, priority: input.priority, recurrence: input.recurrence,
      recurrence_config: input.recurrence_config ?? {}, is_recurrence_template: recurring, status: input.status ?? "not_started",
      note: input.note?.trim() || null, position: input.position ?? 0,
    };
    const { data: task, error: taskError } = await supabase.from("checklist_tasks").insert(payload).select().single();
    if (taskError) throw taskError;
    if (input.supporter_ids?.length) {
      const { error: supportError } = await supabase.from("checklist_task_supporters").insert(input.supporter_ids.map((user_id) => ({ task_id: task.id, user_id })));
      if (supportError) throw supportError;
    }
    if (recurring) {
      const { error: generationError } = await supabase.rpc("generate_checklist_occurrences", {});
      if (generationError) throw generationError;
    }
    await load(); return task;
  }, [load]);

  const updateTask = useCallback(async (id: string, input: TaskInput) => {
    const { supporter_ids = [], ...taskInput } = input;
    const { error } = await supabase.from("checklist_tasks").update({
      ...taskInput, title: taskInput.title.trim(), description: taskInput.description?.trim() || null,
      scheduled_time: taskInput.scheduled_time || null, due_at: taskInput.due_at || null, note: taskInput.note?.trim() || null,
    }).eq("id", id);
    if (error) throw error;
    const { error: deleteSupportError } = await supabase.from("checklist_task_supporters").delete().eq("task_id", id);
    if (deleteSupportError) throw deleteSupportError;
    if (supporter_ids.length) {
      const { error: supportError } = await supabase.from("checklist_task_supporters").insert(supporter_ids.map((user_id) => ({ task_id: id, user_id })));
      if (supportError) throw supportError;
    }
    await load();
  }, [load]);

  const setStatus = useCallback(async (taskId: string, status: ChecklistStatus, options?: { note?: string; blockReason?: ChecklistBlockReason; other?: string; needsHelp?: boolean; helpFrom?: string }) => {
    const { error } = await supabase.rpc("set_checklist_task_status", { _task_id: taskId, _status: status, _note: options?.note, _block_reason: options?.blockReason, _block_reason_other: options?.other, _needs_help: options?.needsHelp, _help_requested_from: options?.helpFrom });
    if (error) throw error; await load();
  }, [load]);

  const transfer = useCallback(async (taskId: string, responsibleId: string, reason: string, note?: string) => {
    const { error } = await supabase.rpc("transfer_checklist_task", { _task_id: taskId, _new_responsible: responsibleId, _reason: reason, _note: note });
    if (error) throw error; await load();
  }, [load]);

  const deleteTask = useCallback(async (id: string) => { const { error } = await supabase.from("checklist_tasks").delete().eq("id", id); if (error) throw error; await load(); }, [load]);
  const archiveTask = useCallback(async (id: string, archived = true) => { const { error } = await supabase.from("checklist_tasks").update({ is_archived: archived }).eq("id", id); if (error) throw error; await load(); }, [load]);

  const saveArea = useCallback(async (input: Partial<ChecklistArea> & { name: string }) => {
    const payload = { name: input.name.trim(), description: input.description?.trim() || null, color: input.color ?? "primary", icon: input.icon ?? "folder-check", position: input.position ?? data.areas.length * 10 };
    const result = input.id ? await supabase.from("checklist_areas").update(payload).eq("id", input.id) : await supabase.from("checklist_areas").insert(payload);
    if (result.error) throw result.error; await load();
  }, [data.areas.length, load]);
  const saveCategory = useCallback(async (input: Partial<ChecklistCategory> & { area_id: string; name: string }) => {
    const payload = { area_id: input.area_id, name: input.name.trim(), description: input.description?.trim() || null, position: input.position ?? data.categories.filter((c) => c.area_id === input.area_id).length * 10 };
    const result = input.id ? await supabase.from("checklist_categories").update(payload).eq("id", input.id) : await supabase.from("checklist_categories").insert(payload);
    if (result.error) throw result.error; await load();
  }, [data.categories, load]);
  const saveChecklist = useCallback(async (input: Partial<TeamChecklist> & { category_id: string; name: string }) => {
    const payload = { category_id: input.category_id, name: input.name.trim(), description: input.description?.trim() || null, position: input.position ?? data.checklists.filter((c) => c.category_id === input.category_id).length * 10 };
    const result = input.id ? await supabase.from("team_checklists").update(payload).eq("id", input.id) : await supabase.from("team_checklists").insert(payload);
    if (result.error) throw result.error; await load();
  }, [data.checklists, load]);
  const setArchived = useCallback(async (table: "checklist_areas" | "checklist_categories" | "team_checklists", id: string, is_archived: boolean) => { const { error } = await supabase.from(table).update({ is_archived }).eq("id", id); if (error) throw error; await load(); }, [load]);
  const removeStructure = useCallback(async (table: "checklist_areas" | "checklist_categories" | "team_checklists", id: string) => { const { error } = await supabase.from(table).delete().eq("id", id); if (error) throw new Error("Este item possui conteúdo. Mova o conteúdo ou arquive antes de excluir."); await load(); }, [load]);
  const reorder = useCallback(async (table: "checklist_areas" | "checklist_categories" | "team_checklists", ids: string[]) => { const results = await Promise.all(ids.map((id, index) => supabase.from(table).update({ position: (index + 1) * 10 }).eq("id", id))); const reorderError = results.find((result) => result.error)?.error; if (reorderError) throw reorderError; await load(); }, [load]);

  const getHistory = useCallback(async (taskId: string): Promise<ChecklistHistory[]> => { const { data: rows, error: historyError } = await supabase.from("checklist_task_history").select("*").eq("task_id", taskId).order("created_at", { ascending: false }); if (historyError) throw historyError; return rows ?? []; }, []);

  return useMemo(() => ({ ...data, loading, error, refresh: load, createTask, updateTask, setStatus, transfer, deleteTask, archiveTask, saveArea, saveCategory, saveChecklist, setArchived, removeStructure, reorder, getHistory }), [data, loading, error, load, createTask, updateTask, setStatus, transfer, deleteTask, archiveTask, saveArea, saveCategory, saveChecklist, setArchived, removeStructure, reorder, getHistory]);
}