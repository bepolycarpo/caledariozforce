import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { createLogger } from "@/lib/logger";
import { normalizeGamificationEvent, type GamificationEvent } from "@/lib/gamification";

const log = createLogger("gamification");

/** Últimos eventos de XP recebidos pelo usuário autenticado. */
export function useRecentXpEvents(limit = 20) {
  const { user } = useAuth();
  const [events, setEvents] = useState<GamificationEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("user_xp_events")
      .select("id,event_type,xp_amount,guild_xp,reference_type,reference_id,event_date,metadata,created_at")
      .eq("recipient_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) {
      log.warn("load failed", error);
      return;
    }
    const normalized = (data ?? [])
      .map((r) => normalizeGamificationEvent(r))
      .filter((e): e is GamificationEvent => e !== null);
    setEvents(normalized);
  }, [user, limit]);

  useEffect(() => {
    if (!user) {
      setEvents([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    load().finally(() => setLoading(false));

    const ch = supabase
      .channel(`xp_events_${user.id}_${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "user_xp_events",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        () => void load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user, load]);

  return { events, loading, refresh: load };
}
