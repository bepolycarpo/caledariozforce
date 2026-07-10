import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Database } from "@/integrations/supabase/types";
import type { RollBreakdown } from "@/lib/rpg";

type Row = Database["public"]["Tables"]["rpg_dice_rolls"]["Row"];

export type DiceRollRow = Row & { player_display?: string | null };

export function useRpgDice() {
  const { user } = useAuth();
  const [rolls, setRolls] = useState<DiceRollRow[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("rpg_dice_rolls")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    const raw = (data as Row[]) ?? [];
    // enriquecer com display_name
    const userIds = Array.from(new Set(raw.map((r) => r.user_id)));
    let names = new Map<string, string>();
    if (userIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, display_name")
        .in("id", userIds);
      names = new Map((profs ?? []).map((p: { id: string; display_name: string | null }) => [p.id, p.display_name ?? ""]));
    }
    setRolls(raw.map((r) => ({ ...r, player_display: names.get(r.user_id) ?? "Jogador" })));
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    const ch = supabase
      .channel(`rpg_dice_rolls_${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rpg_dice_rolls" }, () => reload());
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [reload]);

  const record = useCallback(
    async (breakdown: RollBreakdown, visibility: "public" | "private", opts?: { characterSheetId?: string; note?: string; rollType?: string }) => {
      if (!user) throw new Error("Precisa estar autenticado.");
      const { error, data } = await supabase
        .from("rpg_dice_rolls")
        .insert({
          user_id: user.id,
          character_sheet_id: opts?.characterSheetId ?? null,
          formula: breakdown.formula,
          dice_results_json: JSON.parse(JSON.stringify(breakdown.results)),
          modifier: breakdown.modifier,
          total: breakdown.total,
          visibility,
          note: opts?.note ?? null,
          roll_type: opts?.rollType ?? (breakdown.advantage ?? "custom"),
        })
        .select()
        .single();
      if (error) throw error;
      return data as Row;
    },
    [user],
  );

  const clearMine = useCallback(async () => {
    if (!user) throw new Error("Precisa estar autenticado.");
    const { error } = await supabase.from("rpg_dice_rolls").delete().eq("user_id", user.id);
    if (error) throw error;
  }, [user]);

  return { rolls, loading, record, clearMine };
}
