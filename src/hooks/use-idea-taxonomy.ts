import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import type { ContentLineRow, IdeaSubcategoryRow } from "@/lib/content-ideas";

const log = createLogger("idea-taxonomy");

export function useIdeaTaxonomy() {
  const [lines, setLines] = useState<ContentLineRow[]>([]);
  const [subcategories, setSubcategories] = useState<IdeaSubcategoryRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [{ data: l, error: le }, { data: s, error: se }] = await Promise.all([
        supabase.from("content_lines").select("*").order("sort_order", { ascending: true }),
        supabase.from("idea_subcategories").select("*").order("sort_order", { ascending: true }),
      ]);
      if (!alive) return;
      if (le) log.warn("lines fetch failed", le);
      if (se) log.warn("subcategories fetch failed", se);
      setLines((l ?? []) as ContentLineRow[]);
      setSubcategories((s ?? []) as IdeaSubcategoryRow[]);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, []);

  return { lines, subcategories, loading };
}
