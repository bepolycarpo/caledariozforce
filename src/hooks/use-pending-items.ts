/**
 * Onda 6.3 — Hook da Visão Completa de Pendências.
 *
 * Reutiliza useOperationsPanel para não abrir subscriptions duplicadas.
 * Deriva apenas o subconjunto de posts + daily_items relevantes.
 */

import { useMemo } from "react";
import { useOperationsPanel } from "@/hooks/use-operations-panel";
import type { OperationItem } from "@/components/operations-panel/types";
import { collectPendingItems } from "@/lib/pending-items";

export interface UsePendingItemsResult {
  items: OperationItem[];
  loading: { posts: boolean; daily: boolean; any: boolean };
}

export function usePendingItems(): UsePendingItemsResult {
  const { items, loading } = useOperationsPanel();
  const pending = useMemo(
    () => collectPendingItems(items.filter((i) => i.source === "post" || i.source === "daily")),
    [items],
  );
  return {
    items: pending,
    loading: {
      posts: loading.posts,
      daily: loading.daily,
      any: loading.posts || loading.daily,
    },
  };
}
