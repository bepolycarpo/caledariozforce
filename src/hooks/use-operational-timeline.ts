import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import {
  mergeTimeline,
  normalizeActivity,
  normalizeComment,
  sanitizeCommentBody,
  validateCommentBody,
  type OperationalActivity,
  type OperationalComment,
  type TimelineEntry,
} from "@/lib/operational-timeline";

const log = createLogger("operational-timeline");

interface Options {
  postId?: string | null;
  dailyItemId?: string | null;
}

interface Parent { column: "post_id" | "daily_item_id"; id: string }

export interface UseOperationalTimelineResult {
  comments: OperationalComment[];
  activities: OperationalActivity[];
  timeline: TimelineEntry[];
  loading: boolean;
  error: string | null;
  parentReady: boolean;
  addComment: (body: string) => Promise<void>;
  editComment: (id: string, body: string) => Promise<void>;
  removeComment: (id: string) => Promise<void>;
  refetch: () => Promise<void>;
}

export function useOperationalTimeline({ postId, dailyItemId }: Options): UseOperationalTimelineResult {
  const [comments, setComments] = useState<OperationalComment[]>([]);
  const [activities, setActivities] = useState<OperationalActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const parent = useMemo<Parent | null>(() => {
    const hasPost = typeof postId === "string" && postId.length > 0;
    const hasDaily = typeof dailyItemId === "string" && dailyItemId.length > 0;
    if (hasPost && hasDaily) {
      log.warn("both postId and dailyItemId provided; ignoring");
      return null;
    }
    if (hasPost) return { column: "post_id", id: postId! };
    if (hasDaily) return { column: "daily_item_id", id: dailyItemId! };
    return null;
  }, [postId, dailyItemId]);

  const fetchAll = useCallback(async () => {
    if (!parent) {
      setComments([]);
      setActivities([]);
      return;
    }
    setLoading(true);
    setError(null);
    const [c, a] = await Promise.all([
      supabase
        .from("operational_comments")
        .select("*")
        .eq(parent.column, parent.id)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false }),
      supabase
        .from("operational_activity")
        .select("*")
        .eq(parent.column, parent.id)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    if (!mountedRef.current) return;
    if (c.error) {
      log.warn("fetch comments failed", c.error);
      setError("Não foi possível carregar os comentários.");
    } else {
      setComments((c.data ?? []).map(normalizeComment));
    }
    if (a.error) {
      log.warn("fetch activity failed", a.error);
    } else {
      setActivities((a.data ?? []).map(normalizeActivity));
    }
    setLoading(false);
  }, [parent]);

  useEffect(() => {
    mountedRef.current = true;
    void fetchAll();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchAll]);

  useEffect(() => {
    if (!parent) return;
    const filter = `${parent.column}=eq.${parent.id}`;
    const channel = supabase
      .channel(`op-timeline-${parent.column}-${parent.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "operational_comments", filter },
        (payload) => {
          if (!mountedRef.current) return;
          setComments((prev) => {
            if (payload.eventType === "INSERT") {
              const it = normalizeComment(payload.new as never);
              if (it.isDeleted) return prev;
              return prev.some((p) => p.id === it.id) ? prev : [it, ...prev];
            }
            if (payload.eventType === "UPDATE") {
              const it = normalizeComment(payload.new as never);
              if (it.isDeleted) return prev.filter((p) => p.id !== it.id);
              return prev.map((p) => (p.id === it.id ? it : p));
            }
            if (payload.eventType === "DELETE") {
              const oldId = (payload.old as { id?: string })?.id;
              return oldId ? prev.filter((p) => p.id !== oldId) : prev;
            }
            return prev;
          });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "operational_activity", filter },
        (payload) => {
          if (!mountedRef.current) return;
          const it = normalizeActivity(payload.new as never);
          setActivities((prev) => (prev.some((p) => p.id === it.id) ? prev : [it, ...prev]));
        },
      )
      .subscribe((status, err) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          log.warn(`realtime ${status.toLowerCase()}`, err);
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [parent]);

  const timeline = useMemo(() => mergeTimeline(comments, activities), [comments, activities]);

  const addComment = useCallback(
    async (raw: string) => {
      if (!parent) return;
      const err = validateCommentBody(raw);
      if (err) throw new Error(err);
      const body = sanitizeCommentBody(raw);
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Você precisa estar autenticado.");
      const insert = { [parent.column]: parent.id, body, created_by: userId };
      const { error } = await supabase
        .from("operational_comments")
        .insert(insert as never);
      if (error) {
        log.warn("insert comment failed", error);
        throw new Error("Não foi possível salvar o comentário.");
      }
    },
    [parent],
  );

  const editComment = useCallback(
    async (id: string, raw: string) => {
      const err = validateCommentBody(raw);
      if (err) throw new Error(err);
      const body = sanitizeCommentBody(raw);
      const { error } = await supabase
        .from("operational_comments")
        .update({ body, edited_at: new Date().toISOString() } as never)
        .eq("id", id);
      if (error) {
        log.warn("update comment failed", error);
        throw new Error("Não foi possível editar o comentário.");
      }
    },
    [],
  );

  const removeComment = useCallback(async (id: string) => {
    const { error } = await supabase
      .from("operational_comments")
      .update({ is_deleted: true } as never)
      .eq("id", id);
    if (error) {
      log.warn("delete comment failed", error);
      throw new Error("Não foi possível remover o comentário.");
    }
  }, []);

  return {
    comments,
    activities,
    timeline,
    loading,
    error,
    parentReady: parent !== null,
    addComment,
    editComment,
    removeComment,
    refetch: fetchAll,
  };
}
