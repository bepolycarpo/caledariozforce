import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import { toast } from "@/hooks/use-toast";
import type { ClaimDailyXpResult, UserXpSnapshot } from "@/lib/user-xp";

const log = createLogger("user-xp");

const LAST_CLAIM_KEY = "zforce_last_daily_xp_claim";

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function useUserXp() {
  const { user } = useAuth();
  const [xp, setXp] = useState<UserXpSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const claimGuard = useRef(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("user_xp")
      .select("total_xp,level,current_streak,longest_streak,last_daily_reward_date")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      log.error("load failed", error);
      return;
    }
    if (data) setXp(data as UserXpSnapshot);
    else setXp({ total_xp: 0, level: 1, current_streak: 0, longest_streak: 0, last_daily_reward_date: null });
  }, [user]);

  const claimDaily = useCallback(async (): Promise<ClaimDailyXpResult | null> => {
    if (!user) return null;
    const { data, error } = await supabase.rpc("claim_daily_xp");
    if (error) {
      log.warn("claim_daily_xp failed", error);
      return null;
    }
    const result = data as unknown as ClaimDailyXpResult;
    setXp({
      total_xp: result.total_xp,
      level: result.level,
      current_streak: result.current_streak,
      longest_streak: result.longest_streak,
      last_daily_reward_date: todayKey(),
    });
    return result;
  }, [user]);

  useEffect(() => {
    if (!user) {
      setXp(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const ch = supabase
      .channel(`user_xp_${user.id}_${crypto.randomUUID()}`)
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

  // Auto-claim uma vez por dia, na primeira sessão do usuário
  useEffect(() => {
    if (!user || claimGuard.current) return;
    const today = todayKey();
    try {
      const last = localStorage.getItem(`${LAST_CLAIM_KEY}_${user.id}`);
      if (last === today) return;
    } catch {
      /* storage indisponível — segue tentando */
    }
    claimGuard.current = true;
    void (async () => {
      const result = await claimDaily();
      if (!result) return;
      try {
        localStorage.setItem(`${LAST_CLAIM_KEY}_${user.id}`, today);
      } catch {
        /* ignore */
      }
      if (result.awarded) {
        const streakMsg =
          result.current_streak > 1
            ? ` · sequência de ${result.current_streak} dias 🔥`
            : "";
        toast({
          title: `+${result.xp_awarded} XP diário`,
          description: `Bem-vindo de volta, Agente! Nível ${result.level}${streakMsg}`,
        });
      }
    })();
  }, [user, claimDaily]);

  return { xp, loading, claimDaily, refresh: load };
}
