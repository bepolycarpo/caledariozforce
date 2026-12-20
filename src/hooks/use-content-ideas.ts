import { useEffect, useState } from "react";
import { fetchAllRows } from "@/lib/fetch-all";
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
      const { data, error } = await fetchAllRows<ContentIdeaRow>(() =>
        supabase
          .from("content_ideas")
          .select("*")
          .order("is_pinned", { ascending: false })
          .order("created_at", { ascending: false })
          .order("id", { ascending: true }),
      );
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

  /**
   * Converte uma ideia em postagem via RPC transacional.
   * O banco cria o post, marca `converted_post_id`/`converted_at` e move a
   * ideia para status `planned`. Retorna o id do post recém-criado (ou o
   * existente, se já convertida) para que o chamador abra o PostDialog.
   */
  const convertToPost = async (
    ideaId: string,
    overrides?: {
      title?: string;
      date?: string;
      time?: string | null;
      type?: string;
      status?: string;
      owner?: string | null;
      caption?: string | null;
      notes?: string | null;
      platforms?: string[];
    },
  ): Promise<{ postId: string; alreadyConverted: boolean } | null> => {
    if (!user) {
      toast.error("Faça login para converter ideias.");
      return null;
    }
    const payload: Record<string, unknown> = {};
    if (overrides) {
      for (const [k, v] of Object.entries(overrides)) {
        if (v !== undefined && v !== null && v !== "") payload[k] = v;
      }
    }
    const { data, error } = await supabase.rpc("convert_idea_to_post", {
      _idea_id: ideaId,
      _post_payload: payload as never,
    });
    if (error) {
      log.error("convert failed", error);
      toast.error(error.message ?? "Não foi possível converter a ideia.");
      return null;
    }
    const result = (data ?? {}) as { post_id?: string; already_converted?: boolean; converted?: boolean };
    if (!result.post_id) {
      toast.error("Conversão não retornou um post válido.");
      return null;
    }
    if (result.already_converted) {
      toast.info("Esta ideia já estava vinculada a uma postagem. Abrindo a existente.");
    } else {
      toast.success("Ideia convertida em postagem. Refine os detalhes e salve.");
    }
    return { postId: result.post_id, alreadyConverted: !!result.already_converted };
  };

  /**
   * Move (ou reordena) uma ideia no quadro. Atualização otimista com rollback
   * em caso de falha. A RPC valida permissões no banco.
   */
  const moveOnBoard = async (ideaId: string, stage: string, position: number) => {
    const prev = ideas;
    setIdeas((cur) => cur.map((i) => (i.id === ideaId ? { ...i, board_stage: stage, board_position: position } : i)));
    const { error } = await supabase.rpc("move_idea_on_board", {
      _idea_id: ideaId,
      _stage: stage,
      _position: position,
    });
    if (error) {
      log.error("move failed", error);
      toast.error(error.message ?? "Não foi possível mover a ideia.");
      setIdeas(prev);
      return false;
    }
    return true;
  };

  return { ideas, loading, createIdea, updateIdea, archiveIdea, discardIdea, togglePin, setStatus, convertToPost, moveOnBoard };
}
