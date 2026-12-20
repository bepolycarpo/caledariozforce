import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { fetchAllRows } from "@/lib/fetch-all";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/hooks/use-auth";
import { playBellChime } from "@/lib/bell";

type MissionRow = Database["public"]["Tables"]["rpg_missions"]["Row"] & {
  due_date?: string | null;
};
type MissionUpdate = Database["public"]["Tables"]["rpg_missions"]["Update"] & {
  due_date?: string | null;
};
type Json = MissionRow["topics"];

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
  due_date: string | null;
  created_at: string;
  updated_at: string;
}


const SILENCE_KEY = "zforce:mission:silenced";
export const GUILD_MASTER_ROLE = "guild_master";

type SilenceMap = Record<string, string>; // missionId -> until ISO

function readSilenceCache(): SilenceMap {
  try {
    const raw = localStorage.getItem(SILENCE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SilenceMap;
    const now = Date.now();
    const cleaned: SilenceMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (new Date(v).getTime() > now) cleaned[k] = v;
    }
    return cleaned;
  } catch {
    return {};
  }
}
function writeSilenceCache(map: SilenceMap) {
  try {
    localStorage.setItem(SILENCE_KEY, JSON.stringify(map));
  } catch {
    /* noop */
  }
}
function tomorrowMorningIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(6, 0, 0, 0);
  return d.toISOString();
}

/** Valida topics vindas do banco (jsonb sem schema) sem quebrar a UI. */
function parseTopics(raw: unknown): MissionTopic[] {
  if (!Array.isArray(raw)) return [];
  const out: MissionTopic[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const t = item as Record<string, unknown>;
    if (typeof t.id !== "string" || typeof t.text !== "string") continue;
    out.push({
      id: t.id,
      text: t.text,
      done: Boolean(t.done),
      done_by: typeof t.done_by === "string" ? t.done_by : null,
      done_at: typeof t.done_at === "string" ? t.done_at : null,
    });
  }
  return out;
}

function normalize(row: MissionRow): Mission {
  return {
    ...row,
    due_date: (row as { due_date?: string | null }).due_date ?? null,
    topics: parseTopics(row.topics),
  } as Mission;
}


type ToggleResult = { ok: boolean; reason?: "unauthorized" };

interface MissionsContextValue {
  missions: Mission[];
  openMissions: Mission[];
  doneMissions: Mission[];
  loading: boolean;
  silenced: Set<string>;
  silence: (id: string, mode?: "session" | "until_tomorrow") => Promise<void>;
  unsilence: (id: string) => Promise<void>;
  createMission: (input: {
    title: string;
    description?: string;
    topics: string[];
    priority?: Mission["priority"];
    due_date?: string | null;
  }) => Promise<Mission | null>;
  updateMission: (
    id: string,
    patch: Partial<Pick<Mission, "title" | "description" | "priority" | "topics" | "status" | "due_date">>,
  ) => Promise<void>;
  toggleTopic: (mission: Mission, topicId: string) => Promise<ToggleResult>;
  completeAllTopics: (mission: Mission) => Promise<ToggleResult>;
  reopenMission: (mission: Mission) => Promise<ToggleResult>;
  deleteMission: (id: string) => Promise<void>;
  canCompleteMissions: boolean;
  reload: () => Promise<void>;
}


const MissionsContext = createContext<MissionsContextValue | undefined>(undefined);

export function MissionsProvider({ children }: { children: ReactNode }) {
  const { user, isAdmin, roles } = useAuth();
  const canCompleteMissions = isAdmin || roles.includes(GUILD_MASTER_ROLE);

  const [missions, setMissions] = useState<Mission[]>([]);
  const [loading, setLoading] = useState(true);
  const [silenceMap, setSilenceMap] = useState<SilenceMap>(() => readSilenceCache());
  const silenced = useMemo(() => {
    const now = Date.now();
    return new Set(Object.entries(silenceMap).filter(([, u]) => new Date(u).getTime() > now).map(([k]) => k));
  }, [silenceMap]);

  const alertedRef = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await fetchAllRows<MissionRow>(() =>
      supabase
        .from("rpg_missions")
        .select("*")
        .order("status", { ascending: true })
        .order("created_at", { ascending: false })
        .order("id", { ascending: true }),
    );
    if (error) {
      console.error("load missions failed:", error);
      toast.error("Não foi possível carregar as missões da guilda.");
      return;
    }
    setMissions((data ?? []).map(normalize));
    setLoading(false);
  }, [user]);

  // Realtime — atualiza estado local em vez de recarregar tudo.
  useEffect(() => {
    if (!user) {
      setMissions([]);
      setLoading(false);
      return;
    }
    load();
    const ch = supabase
      .channel(`missions-shared-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "rpg_missions" },
        (payload) => {
          const row = normalize(payload.new as MissionRow);
          setMissions((prev) =>
            prev.some((m) => m.id === row.id) ? prev : [row, ...prev],
          );
          if (row.status === "open") playBellChime();
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rpg_missions" },
        (payload) => {
          const row = normalize(payload.new as MissionRow);
          setMissions((prev) => prev.map((m) => (m.id === row.id ? row : m)));
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "rpg_missions" },
        (payload) => {
          const old = payload.old as { id?: string };
          if (!old?.id) return;
          setMissions((prev) => prev.filter((m) => m.id !== old.id));
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  // Toca sino UMA vez por sessão por missão aberta não silenciada.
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

  // Carrega silêncios persistentes do usuário
  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("rpg_mission_silences" as never)
        .select("mission_id, until")
        .eq("user_id", user.id)
        .gt("until", new Date().toISOString());
      if (!data) return;
      const rows = data as unknown as Array<{ mission_id: string; until: string }>;
      const next: SilenceMap = {};
      for (const r of rows) next[r.mission_id] = r.until;
      setSilenceMap((prev) => {
        const merged = { ...prev, ...next };
        writeSilenceCache(merged);
        return merged;
      });
    })();
  }, [user]);

  const silence = useCallback<MissionsContextValue["silence"]>(
    async (missionId, mode = "until_tomorrow") => {
      const until = mode === "session"
        ? new Date(Date.now() + 12 * 3600 * 1000).toISOString()
        : tomorrowMorningIso();
      setSilenceMap((prev) => {
        const next = { ...prev, [missionId]: until };
        writeSilenceCache(next);
        return next;
      });
      if (user && mode === "until_tomorrow") {
        await supabase
          .from("rpg_mission_silences" as never)
          .upsert(
            { user_id: user.id, mission_id: missionId, until } as never,
            { onConflict: "user_id,mission_id" } as never,
          );
      }
    },
    [user],
  );

  const unsilence = useCallback<MissionsContextValue["unsilence"]>(
    async (missionId) => {
      setSilenceMap((prev) => {
        const next = { ...prev };
        delete next[missionId];
        writeSilenceCache(next);
        return next;
      });
      if (user) {
        await supabase
          .from("rpg_mission_silences" as never)
          .delete()
          .eq("user_id", user.id)
          .eq("mission_id", missionId);
      }
    },
    [user],
  );


  const createMission = useCallback<MissionsContextValue["createMission"]>(
    async (input) => {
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
          due_date: input.due_date ?? null,
        })
        .select("*")
        .single();

      if (error) {
        console.error("create mission failed:", error);
        toast.error("Não foi possível criar a missão.");
        return null;
      }
      return normalize(data as MissionRow);
    },
    [user],
  );

  const updateMission = useCallback<MissionsContextValue["updateMission"]>(
    async (id, patch) => {
      const cleaned: MissionUpdate = { ...patch, topics: patch.topics as unknown as Json };
      if (patch.topics === undefined) delete cleaned.topics;
      const { error } = await supabase.from("rpg_missions").update(cleaned).eq("id", id);
      if (error) {
        console.error("update mission failed:", error);
        toast.error("Não foi possível salvar a missão.");
      }
    },
    [],
  );

  const toggleTopic = useCallback<MissionsContextValue["toggleTopic"]>(
    async (mission, topicId) => {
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
      if (allDone && mission.status !== "done" && !canCompleteMissions) {
        return { ok: false, reason: "unauthorized" };
      }
      if (!allDone && mission.status === "done" && !canCompleteMissions) {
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
        toast.error("Não foi possível atualizar o tópico.");
        return { ok: false };
      }
      return { ok: true };
    },
    [user, canCompleteMissions],
  );

  const completeAllTopics = useCallback<MissionsContextValue["completeAllTopics"]>(
    async (mission) => {
      if (!user) return { ok: false };
      if (!canCompleteMissions) return { ok: false, reason: "unauthorized" };
      const nowIso = new Date().toISOString();
      const topics = mission.topics.map((t) =>
        t.done ? t : { ...t, done: true, done_by: user.id, done_at: nowIso },
      );
      const patch: MissionUpdate = {
        topics: topics as unknown as Json,
        status: "done",
        completed_at: nowIso,
        completed_by: user.id,
      };
      const { error } = await supabase.from("rpg_missions").update(patch).eq("id", mission.id);
      if (error) {
        console.error("complete all failed:", error);
        toast.error("Não foi possível concluir a missão.");
        return { ok: false };
      }
      return { ok: true };
    },
    [user, canCompleteMissions],
  );

  const reopenMission = useCallback<MissionsContextValue["reopenMission"]>(
    async (mission) => {
      if (!user) return { ok: false };
      if (!canCompleteMissions) return { ok: false, reason: "unauthorized" };
      // Reabre missão E desmarca todos os tópicos, pra desfazer completamente
      const topics = mission.topics.map((t) => ({
        ...t,
        done: false,
        done_by: null,
        done_at: null,
      }));
      const patch: MissionUpdate = {
        topics: topics as unknown as Json,
        status: "open",
        completed_at: null,
        completed_by: null,
      };
      const { error } = await supabase.from("rpg_missions").update(patch).eq("id", mission.id);
      if (error) {
        console.error("reopen mission failed:", error);
        toast.error("Não foi possível reabrir a missão.");
        return { ok: false };
      }
      return { ok: true };
    },
    [user, canCompleteMissions],
  );

  const deleteMission = useCallback<MissionsContextValue["deleteMission"]>(async (id) => {
    const { error } = await supabase.from("rpg_missions").delete().eq("id", id);
    if (error) {
      console.error("delete mission failed:", error);
      toast.error("Não foi possível remover a missão.");
    }
  }, []);

  const openMissions = useMemo(() => missions.filter((m) => m.status === "open"), [missions]);
  const doneMissions = useMemo(() => missions.filter((m) => m.status === "done"), [missions]);

  const value: MissionsContextValue = {
    missions,
    openMissions,
    doneMissions,
    loading,
    silenced,
    silence,
    unsilence,

    createMission,
    updateMission,
    toggleTopic,
    completeAllTopics,
    reopenMission,
    deleteMission,
    canCompleteMissions,
    reload: load,
  };

  return <MissionsContext.Provider value={value}>{children}</MissionsContext.Provider>;
}

export function useMissions(): MissionsContextValue {
  const ctx = useContext(MissionsContext);
  if (!ctx) {
    throw new Error("useMissions must be used within MissionsProvider");
  }
  return ctx;
}
