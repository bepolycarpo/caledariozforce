import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import {
  buildChecklistPositionUpdates,
  computeChecklistProgress,
  moveChecklistItem,
  normalizeChecklistItem,
  sanitizeChecklistTitle,
  sortChecklistItems,
  validateChecklistTitle,
  type OperationalChecklistItem,
} from "@/lib/operational-checklist";

const log = createLogger("operational-checklist");

interface Options {
  postId?: string | null;
  dailyItemId?: string | null;
}

export function useOperationalChecklist({ postId, dailyItemId }: Options) {
  const [items, setItems] = useState<OperationalChecklistItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  // Exatamente um parent ID
  const parent = useMemo<{ column: "post_id" | "daily_item_id"; id: string } | null>(() => {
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

  const fetchItems = useCallback(async () => {
    if (!parent) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase
      .from("operational_checklist_items")
      .select("*")
      .eq(parent.column, parent.id)
      .order("position", { ascending: true });
    if (!mountedRef.current) return;
    if (err) {
      log.warn("fetch failed", err);
      setError("Não foi possível carregar o checklist.");
    } else {
      setItems(sortChecklistItems((data ?? []).map(normalizeChecklistItem)));
    }
    setLoading(false);
  }, [parent]);

  useEffect(() => {
    mountedRef.current = true;
    void fetchItems();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchItems]);

  // Realtime filtrado pelo pai
  useEffect(() => {
    if (!parent) return;
    const channel = supabase
      .channel(`op-checklist-${parent.column}-${parent.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "operational_checklist_items",
          filter: `${parent.column}=eq.${parent.id}`,
        },
        (payload) => {
          if (!mountedRef.current) return;
          setItems((prev) => {
            if (payload.eventType === "INSERT") {
              const it = normalizeChecklistItem(payload.new as never);
              if (prev.some((p) => p.id === it.id)) return prev;
              return sortChecklistItems([...prev, it]);
            }
            if (payload.eventType === "UPDATE") {
              const it = normalizeChecklistItem(payload.new as never);
              return sortChecklistItems(prev.map((p) => (p.id === it.id ? it : p)));
            }
            if (payload.eventType === "DELETE") {
              const oldId = (payload.old as { id?: string })?.id;
              if (!oldId) return prev;
              return prev.filter((p) => p.id !== oldId);
            }
            return prev;
          });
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

  const progress = useMemo(() => computeChecklistProgress(items), [items]);

  const addItem = useCallback(
    async (rawTitle: string, isRequired = false) => {
      if (!parent) return;
      const validationError = validateChecklistTitle(rawTitle);
      if (validationError) throw new Error(validationError);
      const title = sanitizeChecklistTitle(rawTitle);
      const nextPosition = items.length;
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id ?? null;
      const insert = {
        [parent.column]: parent.id,
        title,
        is_required: isRequired,
        position: nextPosition,
        created_by: userId,
      };
      const { data, error: err } = await supabase
        .from("operational_checklist_items")
        .insert(insert as never)
        .select()
        .single();
      if (err) {
        log.warn("add failed", err);
        throw new Error("Não foi possível adicionar a etapa.");
      }
      const norm = normalizeChecklistItem(data as never);
      setItems((prev) =>
        prev.some((p) => p.id === norm.id) ? prev : sortChecklistItems([...prev, norm]),
      );
    },
    [items.length, parent],
  );

  const updateItem = useCallback(
    async (id: string, patch: { title?: string; isRequired?: boolean }) => {
      const dbPatch: Record<string, unknown> = {};
      if (typeof patch.title === "string") {
        const validationError = validateChecklistTitle(patch.title);
        if (validationError) throw new Error(validationError);
        dbPatch.title = sanitizeChecklistTitle(patch.title);
      }
      if (typeof patch.isRequired === "boolean") dbPatch.is_required = patch.isRequired;
      if (Object.keys(dbPatch).length === 0) return;
      const { error: err } = await supabase
        .from("operational_checklist_items")
        .update(dbPatch as never)
        .eq("id", id);
      if (err) {
        log.warn("update failed", err);
        throw new Error("Não foi possível atualizar a etapa.");
      }
    },
    [],
  );

  const toggleItem = useCallback(
    async (id: string, nextCompleted: boolean) => {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id ?? null;
      const patch = nextCompleted
        ? { is_completed: true, completed_at: new Date().toISOString(), completed_by: userId }
        : { is_completed: false, completed_at: null, completed_by: null };
      const { error: err } = await supabase
        .from("operational_checklist_items")
        .update(patch as never)
        .eq("id", id);
      if (err) {
        log.warn("toggle failed", err);
        throw new Error("Não foi possível atualizar a etapa.");
      }
    },
    [],
  );

  const removeItem = useCallback(async (id: string) => {
    const { error: err } = await supabase
      .from("operational_checklist_items")
      .delete()
      .eq("id", id);
    if (err) {
      log.warn("remove failed", err);
      throw new Error("Não foi possível remover a etapa.");
    }
  }, []);

  const reorderItem = useCallback(
    async (id: string, direction: "up" | "down") => {
      const index = items.findIndex((i) => i.id === id);
      if (index === -1) return;
      const next = moveChecklistItem(items, index, direction);
      const updates = buildChecklistPositionUpdates(items, next);
      if (updates.length === 0) return;
      // Aplicação otimista
      setItems(next.map((it, idx) => ({ ...it, position: idx })));
      const results = await Promise.all(
        updates.map((u) =>
          supabase
            .from("operational_checklist_items")
            .update({ position: u.position } as never)
            .eq("id", u.id),
        ),
      );
      const firstErr = results.find((r) => r.error);
      if (firstErr?.error) {
        log.warn("reorder failed", firstErr.error);
        void fetchItems();
        throw new Error("Não foi possível reordenar as etapas.");
      }
    },
    [items, fetchItems],
  );

  return {
    items,
    loading,
    error,
    progress,
    addItem,
    updateItem,
    toggleItem,
    removeItem,
    reorderItem,
    refetch: fetchItems,
    parentReady: parent !== null,
  };
}
