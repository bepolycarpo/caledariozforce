import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import type { ZNewsItem } from "@/lib/z-news";

export function useZNews() {
  const [items, setItems] = useState<ZNewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("z_news_items")
      .select("*")
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    if (error) {
      toast({ title: "Erro ao carregar Z News", description: error.message, variant: "destructive" });
    } else {
      setItems((data ?? []) as ZNewsItem[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const ch = supabase
      .channel("z_news_items_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "z_news_items" }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [load]);

  const create = useCallback(async (payload: Partial<ZNewsItem>) => {
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("z_news_items").insert({
      title: payload.title ?? "Sem título",
      summary: payload.summary ?? null,
      category: payload.category ?? null,
      source_name: payload.source_name ?? null,
      source_url: payload.source_url ?? null,
      original_url: payload.original_url ?? null,
      image_url: payload.image_url ?? null,
      published_at: payload.published_at ?? new Date().toISOString(),
      relevance: payload.relevance ?? "media",
      suggested_format: payload.suggested_format ?? null,
      editorial_status: payload.editorial_status ?? "nova",
      zforce_angle: payload.zforce_angle ?? null,
      hook_suggestion: payload.hook_suggestion ?? null,
      caption_suggestion: payload.caption_suggestion ?? null,
      created_by: u.user?.id ?? null,
    });
    if (error) toast({ title: "Erro ao criar notícia", description: error.message, variant: "destructive" });
  }, []);

  const update = useCallback(async (id: string, patch: Partial<ZNewsItem>) => {
    const { error } = await supabase.from("z_news_items").update(patch).eq("id", id);
    if (error) toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" });
  }, []);

  const remove = useCallback(async (id: string) => {
    const { error } = await supabase.from("z_news_items").delete().eq("id", id);
    if (error) toast({ title: "Erro ao remover", description: error.message, variant: "destructive" });
  }, []);

  return { items, loading, reload: load, create, update, remove };
}
