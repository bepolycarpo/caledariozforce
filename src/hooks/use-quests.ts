import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import {
  mergeQuestProgress,
  sortQuests,
  type Quest,
  type QuestWithProgress,
  type UserQuestProgress,
} from "@/lib/quests";

const log = createLogger("quests");

interface ClaimResult {
  claimed?: boolean;
  already_claimed?: boolean;
  xp_awarded?: number;
  total_xp?: number;
  level?: number;
  error?: string;
}

export function useQuests() {
  const { user } = useAuth();
  const [quests, setQuests] = useState<Quest[]>([]);
  const [progress, setProgress] = useState<UserQuestProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    const [qRes, pRes] = await Promise.all([
      supabase.from("quests").select("*").eq("status", "active").order("created_at", { ascending: false }),
      supabase.from("user_quest_progress").select("*").eq("user_id", user.id),
    ]);
    if (qRes.error) {
      log.error("load quests failed", qRes.error);
      setError(qRes.error.message);
      return;
    }
    if (pRes.error) {
      log.warn("load progress failed", pRes.error);
    }
    setQuests((qRes.data ?? []) as Quest[]);
    setProgress((pRes.data ?? []) as UserQuestProgress[]);
    setError(null);
  }, [user]);

  useEffect(() => {
    if (!user) {
      setQuests([]);
      setProgress([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const ch = supabase
      .channel(`quests_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_quest_progress",
          filter: `user_id=eq.${user.id}`,
        },
        () => void load(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "quests" },
        () => void load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  const merged = useMemo<QuestWithProgress[]>(
    () => sortQuests(mergeQuestProgress(quests, progress)),
    [quests, progress],
  );

  const claim = useCallback(async (questId: string): Promise<ClaimResult> => {
    const { data, error: err } = await supabase.rpc("claim_quest_reward", {
      _quest_id: questId,
    });
    if (err) {
      log.error("claim failed", err);
      throw err;
    }
    return (data as unknown as ClaimResult) ?? {};
  }, []);

  return { quests: merged, loading, error, claim, refresh: load };
}
