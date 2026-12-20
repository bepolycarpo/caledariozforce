import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { EventItem } from "@/lib/events";
import { toast } from "sonner";
import { fetchAllRows } from "@/lib/fetch-all";
import { createSharedHook } from "@/hooks/create-shared-hook";

function useEventsSource(enabled: boolean) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const readyRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;

    const fetchAll = async () => {
      const { data, error } = await fetchAllRows<EventItem>(() =>
        supabase
          .from("events" as any)
          .select("*")
          .order("date", { ascending: true })
          .order("id", { ascending: true }),
      );
      if (!mounted) return;
      if (!error && data) setEvents(data as unknown as EventItem[]);
      setLoading(false);
      setTimeout(() => { readyRef.current = true; }, 800);
    };

    fetchAll();

    const channel = supabase
      .channel(`events-realtime-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "events" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const ev = payload.new as EventItem;
            setEvents((prev) => prev.some((p) => p.id === ev.id) ? prev : [...prev, ev]);
            if (readyRef.current) toast.success(`Novo evento: ${ev.title}`);
          } else if (payload.eventType === "UPDATE") {
            setEvents((prev) => prev.map((p) => p.id === (payload.new as EventItem).id ? (payload.new as EventItem) : p));
          } else if (payload.eventType === "DELETE") {
            setEvents((prev) => prev.filter((p) => p.id !== (payload.old as EventItem).id));
          }
        }
      )
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(channel); };
  }, [enabled]);

  async function createEvent(input: Partial<EventItem> & { title: string; date: string }) {
    const { data, error } = await supabase.from("events" as any).insert(input as any).select("id").single();
    if (error) throw error;
    return ((data as unknown) as { id: string } | null)?.id ?? null;
  }

  async function updateEvent(id: string, patch: Partial<EventItem>) {
    const { error } = await supabase.from("events" as any).update(patch as any).eq("id", id);
    if (error) throw error;
  }


  async function deleteEvent(id: string) {
    const { error } = await supabase.from("events" as any).delete().eq("id", id);
    if (error) throw error;
  }

  return { events, loading, createEvent, updateEvent, deleteEvent };
}

const sharedEvents = createSharedHook(useEventsSource, "EventsData");
/** Provider no topo do app: uma busca e um canal para todos os componentes. */
export const EventsProvider = sharedEvents.Provider;
export const useEvents = sharedEvents.useShared;
