import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import { normalizeUserProgress, type UserProgress } from "@/lib/gamification";

const log = createLogger("user-progress");

/**
 * Progresso individual do usuário autenticado. Fonte única leve; reage a
 * mudanças em `user_xp` em realtime. Não faz cálculo de XP no cliente — a
 * fonte de verdade é o banco.
 */
export function useUserProgress() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("user_xp")
      .select(
        "total_xp,level,current_streak,longest_streak,last_daily_reward_date,posts_created_count,posts_completed_count,guild_tasks_completed_count,quests_completed_count",
      )
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      log.warn("load failed", error);
      return;
    }
    setProgress(normalizeUserProgress(data ?? {}));
  }, [user]);

  useEffect(() => {
    if (!user) {
      setProgress(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const ch = supabase
      .channel(`user_progress_${user.id}_${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_xp", filter: `user_id=eq.${user.id}` },
        () => void load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  return { progress, loading, refresh: load };
}
