import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import {
  computePersonalTaskSummary,
  normalizePersonalTask,
  sortPersonalTasks,
  type CreatePersonalTaskInput,
  type PersonalTask,
  type PersonalTaskSummary,
  type UpdatePersonalTaskInput,
} from "@/lib/personal-tasks";

const log = createLogger("personal-tasks");

export function usePersonalTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error: err } = await supabase
      .from("personal_tasks")
      .select("*")
      .eq("user_id", user.id) // defesa em profundidade — RLS já garante
      .order("created_at", { ascending: false });
    if (err) {
      log.error("load failed", err);
      setError(err.message);
      return;
    }
    setTasks(((data ?? []) as PersonalTask[]).map(normalizePersonalTask));
    setError(null);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setTasks([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const channel = supabase
      .channel(`personal_tasks_${user.id}_${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "personal_tasks",
          filter: `user_id=eq.${user.id}`,
        },
        () => void load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, load]);

  const sorted = useMemo(() => sortPersonalTasks(tasks), [tasks]);
  const summary = useMemo<PersonalTaskSummary>(() => computePersonalTaskSummary(tasks), [tasks]);

  const createTask = useCallback(
    async (input: CreatePersonalTaskInput): Promise<PersonalTask> => {
      if (!user) throw new Error("Não autenticado");
      const payload = {
        user_id: user.id,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        priority: input.priority ?? "normal",
        due_date: input.due_date ?? null,
        due_time: input.due_time ?? null,
        location: input.location?.trim() || null,
        contact_name: input.contact_name?.trim() || null,
        contact_phone: input.contact_phone?.trim() || null,
        reminder_at: input.reminder_at ?? null,
      };
      const { data, error: err } = await supabase
        .from("personal_tasks")
        .insert(payload)
        .select()
        .single();
      if (err) {
        log.error("create failed", err);
        throw err;
      }
      return normalizePersonalTask(data as PersonalTask);
    },
    [user],
  );

  const updateTask = useCallback(
    async (id: string, input: UpdatePersonalTaskInput): Promise<PersonalTask> => {
      type PersonalTaskPatch = {
        title?: string;
        description?: string | null;
        status?: PersonalTask["status"];
        completed_at?: string | null;
        priority?: PersonalTask["priority"];
        due_date?: string | null;
        due_time?: string | null;
        location?: string | null;
        contact_name?: string | null;
        contact_phone?: string | null;
        reminder_at?: string | null;
      };
      const patch: PersonalTaskPatch = {};
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.description !== undefined)
        patch.description = input.description?.trim() || null;
      if (input.status !== undefined) {
        patch.status = input.status;
        patch.completed_at = input.status === "completed" ? new Date().toISOString() : null;
      }
      if (input.priority !== undefined) patch.priority = input.priority;
      if (input.due_date !== undefined) patch.due_date = input.due_date;
      if (input.due_time !== undefined) patch.due_time = input.due_time;
      if (input.location !== undefined) patch.location = input.location?.trim() || null;
      if (input.contact_name !== undefined) patch.contact_name = input.contact_name?.trim() || null;
      if (input.contact_phone !== undefined)
        patch.contact_phone = input.contact_phone?.trim() || null;
      if (input.reminder_at !== undefined) patch.reminder_at = input.reminder_at;

      const { data, error: err } = await supabase
        .from("personal_tasks")
        .update(patch)
        .eq("id", id)
        .select()
        .single();
      if (err) {
        log.error("update failed", err);
        throw err;
      }
      return normalizePersonalTask(data as PersonalTask);
    },
    [],
  );

  const toggleComplete = useCallback(
    async (task: PersonalTask) => {
      return updateTask(task.id, {
        status: task.status === "completed" ? "pending" : "completed",
      });
    },
    [updateTask],
  );

  const deleteTask = useCallback(async (id: string) => {
    const { error: err } = await supabase.from("personal_tasks").delete().eq("id", id);
    if (err) {
      log.error("delete failed", err);
      throw err;
    }
  }, []);

  return {
    tasks: sorted,
    rawTasks: tasks,
    summary,
    loading,
    error,
    createTask,
    updateTask,
    toggleComplete,
    deleteTask,
    refresh: load,
  };
}
