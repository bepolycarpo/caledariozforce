import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import type { Database } from "@/integrations/supabase/types";

type Row = Database["public"]["Tables"]["rpg_character_sheets"]["Row"];
type Insert = Database["public"]["Tables"]["rpg_character_sheets"]["Insert"];
type Update = Database["public"]["Tables"]["rpg_character_sheets"]["Update"];

export type CharacterSheet = Row;

export function useRpgSheets() {
  const { user } = useAuth();
  const [sheets, setSheets] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("rpg_character_sheets")
      .select("*")
      .order("updated_at", { ascending: false });
    setSheets((data as Row[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    const ch = supabase
      .channel(`rpg_sheets_${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rpg_character_sheets" }, () => reload());
    ch.subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [reload]);

  const create = useCallback(
    async (partial?: Partial<Insert>) => {
      if (!user) throw new Error("Precisa estar autenticado.");
      const payload: Insert = {
        user_id: user.id,
        character_name: partial?.character_name ?? "Novo personagem",
        ...partial,
      };
      const { data, error } = await supabase
        .from("rpg_character_sheets")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data as Row;
    },
    [user],
  );

  const update = useCallback(async (id: string, patch: Update) => {
    const { data, error } = await supabase
      .from("rpg_character_sheets")
      .update(patch)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data as Row;
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.from("rpg_character_sheets").delete().eq("id", id);
    if (error) throw error;
  }, []);

  const duplicate = useCallback(
    async (id: string) => {
      if (!user) throw new Error("Precisa estar autenticado.");
      const src = sheets.find((s) => s.id === id);
      if (!src) throw new Error("Ficha não encontrada.");
      const { id: _omit, created_at: _c, updated_at: _u, ...rest } = src;
      void _omit; void _c; void _u;
      const payload: Insert = {
        ...rest,
        user_id: user.id,
        character_name: `${src.character_name} (cópia)`,
      };
      const { data, error } = await supabase
        .from("rpg_character_sheets")
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data as Row;
    },
    [sheets, user],
  );

  return { sheets, loading, create, update, remove, duplicate, reload };
}
