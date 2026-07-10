import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { safeStorage } from "@/lib/safe-storage";
import { playNotificationPing } from "@/lib/bell";

export type NotificationItem = {
  id: string;
  postId: string;
  title: string;
  date: string;
  at: number;
  read: boolean;
};

const STORAGE_KEY = "zforces:notifications";
const READ_KEY = "zforces:notifications:lastRead";
const MAX_ITEMS = 30;

function load(): NotificationItem[] {
  const raw = safeStorage.get(STORAGE_KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function useNotifications(opts: { enabled?: boolean } = {}) {
  const enabled = opts.enabled ?? true;
  const [items, setItems] = useState<NotificationItem[]>(() => load());
  const [lastRead, setLastRead] = useState<number>(() => {
    const raw = safeStorage.get(READ_KEY);
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  });
  const readyRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    // small delay so realtime backfill doesn't spam notifications on mount
    const t = setTimeout(() => { readyRef.current = true; }, 1200);
    return () => clearTimeout(t);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const channel = supabase
      .channel(`posts-notifications-${Math.random().toString(36).slice(2, 10)}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          if (!readyRef.current) return;
          const p = payload.new as { id: string; title: string; date: string };
          setItems((prev) => {
            if (prev.some((it) => it.postId === p.id)) return prev;
            const next: NotificationItem[] = [
              {
                id: `n-${p.id}-${Date.now()}`,
                postId: p.id,
                title: p.title || "(sem título)",
                date: p.date,
                at: Date.now(),
                read: false,
              },
              ...prev,
            ].slice(0, MAX_ITEMS);
            safeStorage.set(STORAGE_KEY, JSON.stringify(next));
            // Toca o ping curto (som diferente do sino de missões)
            try { playNotificationPing(); } catch { /* noop */ }
            return next;
          });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [enabled]);

  const unread = items.filter((it) => it.at > lastRead).length;

  const markAllRead = useCallback(() => {
    const now = Date.now();
    setLastRead(now);
    safeStorage.set(READ_KEY, String(now));
  }, []);

  const clearAll = useCallback(() => {
    setItems([]);
    safeStorage.set(STORAGE_KEY, "[]");
    const now = Date.now();
    setLastRead(now);
    safeStorage.set(READ_KEY, String(now));
  }, []);

  return { items, unread, markAllRead, clearAll };
}
