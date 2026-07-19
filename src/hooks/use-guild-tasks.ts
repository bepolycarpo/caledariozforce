import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import {
  compareGuildTasks,
  type GuildTask,
  type GuildTaskPriority,
  type GuildTaskStatus,
} from "@/lib/guild-tasks";

const log = createLogger("guild-tasks");

export interface CreateGuildTaskInput {
  title: string;
  description?: string | null;
  assigned_to: string;
  priority?: GuildTaskPriority;
  due_date?: string | null;
}

export interface UpdateGuildTaskInput {
  title?: string;
  description?: string | null;
  assigned_to?: string;
  priority?: GuildTaskPriority;
  status?: GuildTaskStatus;
  due_date?: string | null;
}

export function useGuildTasks() {
  const { user, isAdmin, isMaster } = useAuth();
  const [tasks, setTasks] = useState<GuildTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const canManage = isMaster || isAdmin;

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from("guild_tasks")
      .select("*")
      .order("created_at", { ascending: false });
    if (err) {
      log.error("load failed", err);
      setError(err.message);
      return;
    }
    setTasks((data ?? []) as GuildTask[]);
    setError(null);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    load().finally(() => setLoading(false));

    const channel = supabase
      .channel(`guild_tasks_${user.id}_${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "guild_tasks" },
        () => {
          void load();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, load]);

  const sorted = useMemo(() => [...tasks].sort(compareGuildTasks), [tasks]);

  const createTask = useCallback(
    async (input: CreateGuildTaskInput) => {
      if (!user) throw new Error("Não autenticado");
      const { data, error: err } = await supabase
        .from("guild_tasks")
        .insert({
          title: input.title.trim(),
          description: input.description?.trim() || null,
          assigned_to: input.assigned_to,
          created_by: user.id,
          priority: input.priority ?? "normal",
          due_date: input.due_date ?? null,
        })
        .select()
        .single();
      if (err) {
        log.error("create failed", err);
        throw err;
      }
      return data as GuildTask;
    },
    [user],
  );

  const updateTask = useCallback(
    async (id: string, input: UpdateGuildTaskInput) => {
      const patch: {
        title?: string;
        description?: string | null;
        assigned_to?: string;
        priority?: GuildTaskPriority;
        status?: GuildTaskStatus;
        due_date?: string | null;
      } = {};
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.description !== undefined)
        patch.description = input.description?.trim() || null;
      if (input.assigned_to !== undefined) patch.assigned_to = input.assigned_to;
      if (input.priority !== undefined) patch.priority = input.priority;
      if (input.status !== undefined) patch.status = input.status;
      if (input.due_date !== undefined) patch.due_date = input.due_date;

      const { data, error: err } = await supabase
        .from("guild_tasks")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (err) {
        log.error("update failed", err);
        throw err;
      }
      return data as GuildTask;
    },
    [],
  );

  const cancelTask = useCallback(async (id: string) => {
    const { error: err } = await supabase
      .from("guild_tasks")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (err) throw err;
  }, []);

  const deleteTask = useCallback(async (id: string) => {
    const { error: err } = await supabase.from("guild_tasks").delete().eq("id", id);
    if (err) throw err;
  }, []);

  /** Membro atualiza status da própria tarefa via RPC segura. */
  const setMyStatus = useCallback(async (id: string, status: GuildTaskStatus) => {
    const { data, error: err } = await supabase.rpc("set_my_guild_task_status", {
      _task_id: id,
      _new_status: status,
    });
    if (err) {
      log.error("set_my_status failed", err);
      throw err;
    }
    return data as unknown as GuildTask;
  }, []);

  return {
    tasks: sorted,
    loading,
    error,
    canManage,
    createTask,
    updateTask,
    cancelTask,
    deleteTask,
    setMyStatus,
    refresh: load,
  };
}
