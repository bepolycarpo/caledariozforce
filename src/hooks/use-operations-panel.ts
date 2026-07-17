/**
 * Hook orquestrador do Painel de Operações (Onda 6.1).
 *
 * Combina hooks já existentes (usePosts, useDailyItems, useEvents,
 * useNotifications) para expor uma visão derivada, memoizada e agnóstica
 * de UI. Não faz fetch novo, não cria subscriptions extras, não muta as
 * entidades de origem.
 */

import { useMemo } from "react";
import { usePosts } from "@/hooks/use-posts";
import { useDailyItems } from "@/hooks/use-daily-items";
import { useEvents } from "@/hooks/use-events";
import { useNotifications } from "@/hooks/use-notifications";
import {
  dailyToItem,
  eventToItem,
  postToItem,
  todayISO,
} from "@/components/operations-panel/utils";
import type { OperationItem } from "@/components/operations-panel/types";

export function useOperationsPanel() {
  const { posts, loading: postsLoading } = usePosts();
  const { items: daily, loading: dailyLoading } = useDailyItems();
  const { events, loading: eventsLoading } = useEvents();
  const notif = useNotifications();

  const today = todayISO();

  const items: OperationItem[] = useMemo(() => {
    const postItems = posts.map(postToItem);
    const dailyItems = daily.map((d) => dailyToItem(d, today));
    const eventItems = events.map((e) => eventToItem(e, today));
    return [...postItems, ...dailyItems, ...eventItems];
  }, [posts, daily, events, today]);

  return {
    items,
    posts,
    daily,
    events,
    alertsCount: notif.unread,
    loading: {
      posts: postsLoading,
      daily: dailyLoading,
      events: eventsLoading,
      any: postsLoading || dailyLoading || eventsLoading,
    },
  };
}
