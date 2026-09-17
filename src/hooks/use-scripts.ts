import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeCollection } from "@/hooks/use-realtime-collection";
import type { Script } from "@/lib/scripts";

export function useScripts() {
  // Modo "reload": a consulta de roteiros é recarregada a cada evento para
  // manter a ordenação por criação e eventuais campos derivados.
  const { rows, loading, reload } = useRealtimeCollection<Script & Record<string, unknown>>({
    table: "scripts",
    order: [{ column: "created_at", ascending: false }],
    mode: "reload",
  });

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

  return {
    scripts: rows as Script[],
    loading,
    reload,
    createScript,
    updateScript,
    deleteScript,
  };
}
