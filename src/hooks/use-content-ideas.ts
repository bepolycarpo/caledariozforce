import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import { useAuth } from "@/hooks/use-auth";
import type { ContentIdeaRow } from "@/lib/content-ideas";
import { toast } from "sonner";

const log = createLogger("content-ideas");

export function useContentIdeas() {
  const { user } = useAuth();
  const [ideas, setIdeas] = useState<ContentIdeaRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("content_ideas")
        .select("*")
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });
      if (!alive) return;
      if (error) log.warn("fetch failed", error);
      else setIdeas((data ?? []) as ContentIdeaRow[]);
      setLoading(false);
    })();

    const channel = supabase
      .channel(`content-ideas-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "content_ideas" }, (payload) => {
        if (payload.eventType === "INSERT") {
          setIdeas((prev) => {
            const row = payload.new as ContentIdeaRow;
            if (prev.some((p) => p.id === row.id)) return prev;
            return [row, ...prev];
          });
        } else if (payload.eventType === "UPDATE") {
          setIdeas((prev) => prev.map((p) => (p.id === (payload.new as ContentIdeaRow).id ? (payload.new as ContentIdeaRow) : p)));
        } else if (payload.eventType === "DELETE") {
          setIdeas((prev) => prev.filter((p) => p.id !== (payload.old as ContentIdeaRow).id));
        }
      })
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const createIdea = async (input: {
    title: string;
    body?: string | null;
    content_line_id?: string | null;
    subcategory_id?: string | null;
    visibility?: "team" | "private";
  }) => {
    if (!user) {
      toast.error("Faça login para criar ideias.");
      return null;
    }
    const title = input.title.trim();
    if (!title) return null;
    const { data, error } = await supabase
      .from("content_ideas")
      .insert({
        title,
        body: input.body ?? null,
        content_line_id: input.content_line_id ?? null,
        subcategory_id: input.subcategory_id ?? null,
        visibility: input.visibility ?? "team",
        created_by: user.id,
        status: "inbox",
      })
      .select()
      .single();
    if (error) {
      log.error("create failed", error);
      toast.error("Não foi possível criar a ideia.");
      return null;
    }
    return data as ContentIdeaRow;
  };

  const updateIdea = async (id: string, patch: Partial<ContentIdeaRow>) => {
    const { error } = await supabase.from("content_ideas").update(patch).eq("id", id);
    if (error) {
      log.error("update failed", error);
      toast.error("Não foi possível atualizar a ideia.");
      return false;
    }
    return true;
  };

  const archiveIdea = (id: string) => updateIdea(id, { status: "archived" });
  const discardIdea = (id: string) => updateIdea(id, { status: "discarded" });
  const togglePin = (idea: ContentIdeaRow) => updateIdea(idea.id, { is_pinned: !idea.is_pinned });
  const setStatus = (id: string, status: ContentIdeaRow["status"]) => updateIdea(id, { status });

  return { ideas, loading, createIdea, updateIdea, archiveIdea, discardIdea, togglePin, setStatus };
}
