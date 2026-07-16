import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { playBellChime } from "@/lib/bell";

type MissionUpdate = Database["public"]["Tables"]["rpg_missions"]["Update"];
type Json = Database["public"]["Tables"]["rpg_missions"]["Row"]["topics"];

export interface MissionTopic {
  id: string;
  text: string;
  done: boolean;
  done_by?: string | null;
  done_at?: string | null;
}

export interface Mission {
  id: string;
  title: string;
  description: string | null;
  topics: MissionTopic[];
  status: "open" | "done";
  priority: "low" | "normal" | "high";
  created_by: string;
  completed_at: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
}

const SILENCE_KEY = "zforce:mission:silenced"; // sessionStorage — reseta a cada login

function readSilenced(): Set<string> {
  try {
    const raw = sessionStorage.getItem(SILENCE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}
function writeSilenced(set: Set<string>) {
  try {
    sessionStorage.setItem(SILENCE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // noop
  }
}

const AUTHORIZED_COMPLETER_EMAIL = "polycarpo@hotmail.com";

export function useMissions() {
  const { user, profile, isAdmin } = useAuth();
  const canCompleteMissions =
    isAdmin || (profile?.email?.toLowerCase() === AUTHORIZED_COMPLETER_EMAIL);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [silenced, setSilenced] = useState<Set<string>>(() => readSilenced());
  const alertedRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("rpg_missions")
      .select("*")
      .order("status", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) {
      console.error("load missions failed:", error);
      return;
    }
    const list = (data ?? []).map((m) => ({
      ...m,
      topics: Array.isArray(m.topics) ? (m.topics as unknown as MissionTopic[]) : [],
    })) as Mission[];
    setMissions(list);
    setLoading(false);
  }, [user]);

  // Realtime + carga inicial
  useEffect(() => {
    if (!user) return;
    load();
    const ch = supabase
      .channel(`missions-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "rpg_missions" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const m = payload.new as Mission;
            if (m.status === "open") {
              playBellChime();
            }
          }
          load();
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  // Toca sino UMA VEZ por sessão pra cada missão aberta não silenciada
  useEffect(() => {
    if (loading || !user) return;
    const openUnsilenced = missions.filter(
      (m) => m.status === "open" && !silenced.has(m.id) && !alertedRef.current.has(m.id),
    );
    if (openUnsilenced.length > 0) {
      playBellChime();
      openUnsilenced.forEach((m) => alertedRef.current.add(m.id));
    }
  }, [loading, missions, silenced, user]);

  const silence = useCallback((missionId: string) => {
    setSilenced((prev) => {
      const next = new Set(prev);
      next.add(missionId);
      writeSilenced(next);
      return next;
    });
  }, []);

  const createMission = useCallback(
    async (input: { title: string; description?: string; topics: string[]; priority?: Mission["priority"] }) => {
      if (!user) return null;
      const topics: MissionTopic[] = input.topics
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => ({ id: crypto.randomUUID(), text: t, done: false }));
      const { data, error } = await supabase
        .from("rpg_missions")
        .insert({
          title: input.title.trim(),
          description: input.description?.trim() || null,
          topics: topics as unknown as Json,
          priority: input.priority ?? "normal",
          created_by: user.id,
        })
        .select("*")
        .single();
      if (error) {
        console.error("create mission failed:", error);
        return null;
      }
      return data as unknown as Mission;
    },
    [user],
  );

  const updateMission = useCallback(
    async (id: string, patch: Partial<Pick<Mission, "title" | "description" | "priority" | "topics" | "status">>) => {
      const cleaned: MissionUpdate = { ...patch, topics: patch.topics as unknown as Json };
      if (patch.topics === undefined) delete cleaned.topics;
      const { error } = await supabase.from("rpg_missions").update(cleaned).eq("id", id);
      if (error) console.error("update mission failed:", error);
    },
    [],
  );

  const toggleTopic = useCallback(
    async (mission: Mission, topicId: string): Promise<{ ok: boolean; reason?: "unauthorized" }> => {
      if (!user) return { ok: false };
      const topics = mission.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              done: !t.done,
              done_by: !t.done ? user.id : null,
              done_at: !t.done ? new Date().toISOString() : null,
            }
          : t,
      );
      const allDone = topics.length > 0 && topics.every((t) => t.done);
      // Bloqueia conclusão da missão para usuários sem autorização
      if (allDone && mission.status !== "done" && !canCompleteMissions) {
        return { ok: false, reason: "unauthorized" };
      }
      if (!allDone && mission.status === "done" && !canCompleteMissions) {
        // Reabrir também exige autorização (evita destravar via desmarcar tópico)
        return { ok: false, reason: "unauthorized" };
      }
      const patch: MissionUpdate = { topics: topics as unknown as Json };
      if (allDone && mission.status !== "done") {
        patch.status = "done";
        patch.completed_at = new Date().toISOString();
        patch.completed_by = user.id;
      } else if (!allDone && mission.status === "done") {
        patch.status = "open";
        patch.completed_at = null;
        patch.completed_by = null;
      }
      const { error } = await supabase.from("rpg_missions").update(patch).eq("id", mission.id);
      if (error) {
        console.error("toggle topic failed:", error);
        return { ok: false };
      }
      return { ok: true };
    },
    [user, canCompleteMissions],
  );


  const deleteMission = useCallback(async (id: string) => {
    const { error } = await supabase.from("rpg_missions").delete().eq("id", id);
    if (error) console.error("delete mission failed:", error);
  }, []);

  const openMissions = useMemo(() => missions.filter((m) => m.status === "open"), [missions]);
  const doneMissions = useMemo(() => missions.filter((m) => m.status === "done"), [missions]);

  return {
    missions,
    openMissions,
    doneMissions,
    loading,
    silenced,
    silence,
    createMission,
    updateMission,
    toggleTopic,
    deleteMission,
    canCompleteMissions,
    reload: load,
  };
}

