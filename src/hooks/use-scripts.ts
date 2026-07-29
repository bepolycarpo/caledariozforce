import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";

const logger = createLogger("use-scripts");
import type { Script } from "@/lib/scripts";

export function useScripts() {
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("scripts" as any)
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      logger.error("useScripts.load", error);
      setLoading(false);
      return;
    }
    setScripts((data ?? []) as unknown as Script[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel(`scripts-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "scripts" },
        () => { load(); },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [load]);

  const createScript = useCallback(
    async (patch: Partial<Script> & { title: string }) => {
      const { data: user } = await supabase.auth.getUser();
      const uid = user.user?.id;
      if (!uid) throw new Error("Não autenticado");
      const { data, error } = await supabase
        .from("scripts" as any)
        .insert({ ...patch, created_by: uid })
        .select("*")
        .single();
      if (error) throw error;
      return data as unknown as Script;
    },
    [],
  );

  const updateScript = useCallback(
    async (id: string, patch: Partial<Script>) => {
      const { data, error } = await supabase
        .from("scripts" as any)
        .update(patch)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as unknown as Script;
    },
    [],
  );

  const deleteScript = useCallback(async (id: string) => {
    const { error } = await supabase.from("scripts" as any).delete().eq("id", id);
    if (error) throw error;
  }, []);

  return { scripts, loading, reload: load, createScript, updateScript, deleteScript };
}
