import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { localDateISO } from "@/lib/task-core";

export type OpsHorizon = "short" | "medium" | "long";
export type OpsStatus = "todo" | "in_progress" | "waiting" | "blocked" | "done" | "canceled";
export type OpsPriority = "low" | "normal" | "high" | "urgent";
export type OpsComplexity = "small" | "medium" | "large" | "strategic";

export interface OpsTopic { id: string; text: string; done: boolean; done_by?: string | null; done_at?: string | null; }

type FullRow = Database["public"]["Tables"]["operations_missions"]["Row"];
// Colunas calculadas (can_edit/can_view) não vêm no `select("*")`.
type Row = Omit<FullRow, Database["public"]["Tables"]["operations_missions"]["ComputedFields"]>;

export interface OpsMission extends Omit<Row, "topics"> {
  topics: OpsTopic[];
}

const HORIZON_LABELS: Record<OpsHorizon, string> = { short: "Curto Prazo", medium: "Médio Prazo", long: "Longo Prazo" };
const STATUS_LABELS: Record<OpsStatus, string> = {
  todo: "A fazer", in_progress: "Em andamento", waiting: "Aguardando",
  blocked: "Bloqueada", done: "Concluída", canceled: "Cancelada",
};
const PRIORITY_LABELS: Record<OpsPriority, string> = { low: "Baixa", normal: "Normal", high: "Alta", urgent: "Urgente" };
const COMPLEXITY_LABELS: Record<OpsComplexity, string> = { small: "Pequena", medium: "Média", large: "Grande", strategic: "Estratégica" };
export const OPS_LABELS = { horizon: HORIZON_LABELS, status: STATUS_LABELS, priority: PRIORITY_LABELS, complexity: COMPLEXITY_LABELS };

function normalize(r: Row): OpsMission {
  return { ...r, topics: Array.isArray(r.topics) ? (r.topics as unknown as OpsTopic[]) : [] };
}

export function useOperations() {
  const { user } = useAuth();
  const [missions, setMissions] = useState<OpsMission[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("operations_missions")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) setMissions(data.map(normalize));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user) return;
    load();
    const ch = supabase
      .channel(`ops-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "operations_missions" }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);

  const active = useMemo(() => missions.filter((m) => m.status !== "done" && m.status !== "canceled"), [missions]);
  const done = useMemo(() => missions.filter((m) => m.status === "done"), [missions]);
  const canceled = useMemo(() => missions.filter((m) => m.status === "canceled"), [missions]);
  const overdue = useMemo(() => {
    const today = localDateISO();
    return active.filter((m) => m.due_date && m.due_date < today);
  }, [active]);

  const createMission = useCallback(async (input: {
    title: string; description?: string | null; category?: string | null;
    owner_id?: string | null; collaborator_ids?: string[];
    horizon?: OpsHorizon; status?: OpsStatus; priority?: OpsPriority; complexity?: OpsComplexity;
    estimated_effort_min?: number | null; due_date?: string | null; due_time?: string | null;
    topics?: OpsTopic[];
  }) => {
    if (!user) return null;
    const { data, error } = await supabase.from("operations_missions").insert({
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category?.trim() || null,
      owner_id: input.owner_id ?? user.id,
      collaborator_ids: input.collaborator_ids ?? [],
      created_by: user.id,
      horizon: input.horizon ?? "short",
      status: input.status ?? "todo",
      priority: input.priority ?? "normal",
      complexity: input.complexity ?? "medium",
      estimated_effort_min: input.estimated_effort_min ?? null,
      due_date: input.due_date ?? null,
      due_time: input.due_time ?? null,
      topics: (input.topics ?? []) as unknown as Row["topics"],
    }).select("*").single();
    if (error) throw error;
    return data ? normalize(data) : null;
  }, [user]);

  const updateMission = useCallback(async (id: string, patch: Partial<Omit<OpsMission, "topics">> & { topics?: OpsTopic[] }) => {
    const p: Record<string, unknown> = { ...patch };
    if (patch.topics !== undefined) p.topics = patch.topics as unknown as Row["topics"];
    const { error } = await supabase.from("operations_missions").update(p as never).eq("id", id);
    if (error) throw error;
  }, []);

  const complete = useCallback(async (id: string, note?: string | null) => {
    const { error } = await supabase.rpc("complete_operations_mission", { _mission_id: id, _note: note ?? null });
    if (error) throw error;
  }, []);

  const reopen = useCallback(async (id: string, newStatus?: OpsStatus) => {
    const { error } = await supabase.rpc("reopen_operations_mission", { _mission_id: id, _new_status: newStatus ?? null });
    if (error) throw error;
  }, []);

  const move = useCallback(async (id: string, horizon: OpsHorizon) => {
    const { error } = await supabase.rpc("move_operations_mission", { _mission_id: id, _new_horizon: horizon });
    if (error) throw error;
  }, []);

  const toggleTopic = useCallback(async (mission: OpsMission, topicId: string) => {
    if (!user) return;
    const topics = mission.topics.map((t) => t.id === topicId
      ? { ...t, done: !t.done, done_by: !t.done ? user.id : null, done_at: !t.done ? new Date().toISOString() : null }
      : t
    );
    await updateMission(mission.id, { topics });
  }, [user, updateMission]);

  return {
    missions, active, done, canceled, overdue, loading,
    createMission, updateMission, complete, reopen, move, toggleTopic, reload: load,
  };
}
