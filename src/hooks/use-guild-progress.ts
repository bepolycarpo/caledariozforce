import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import { normalizeGuildProgress, type GuildProgress } from "@/lib/gamification";

const log = createLogger("guild-progress");

const SINGLETON_ID = "00000000-0000-0000-0000-000000000001";

/** Progresso coletivo da Guilda (singleton). */
export function useGuildProgress() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<GuildProgress | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("guild_progress" as never)
      .select("total_xp,level,completed_posts_count,completed_tasks_count,completed_quests_count")
      .eq("id", SINGLETON_ID)
      .maybeSingle();
    if (error) {
      log.warn("load failed", error);
      return;
    }
    setProgress(normalizeGuildProgress(data ?? {}));
  }, []);

  useEffect(() => {
    if (!user) {
      setProgress(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const ch = supabase
      .channel(`guild_progress_${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "guild_progress" },
        () => void load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  return { progress, loading, refresh: load };
}
