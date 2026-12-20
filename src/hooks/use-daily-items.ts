import { useEffect, useRef, useState } from "react";
import { fetchAllRows } from "@/lib/fetch-all";
import { createSharedHook } from "@/hooks/create-shared-hook";
import { supabase } from "@/integrations/supabase/client";
import { cloneItemDataReset, computeProgress, type DailyItem, type DailyKind } from "@/lib/daily";
import { toast } from "sonner";

function useDailyItemsSource(enabled: boolean) {
  const [items, setItems] = useState<DailyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const readyRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;

    const fetchAll = async () => {
      const { data, error } = await fetchAllRows<DailyItem>(() =>
        supabase
          .from("daily_items" as any)
          .select("*")
          .order("date", { ascending: false })
          .order("id", { ascending: true }),
      );
      if (!mounted) return;
      if (!error && data) setItems(data as unknown as DailyItem[]);
      setLoading(false);
      setTimeout(() => { readyRef.current = true; }, 800);
    };

    fetchAll();

    const channel = supabase
      .channel(`daily-items-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "daily_items" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const it = payload.new as DailyItem;
            setItems((prev) => (prev.some((p) => p.id === it.id) ? prev : [it, ...prev]));
            if (readyRef.current) toast.success(`Novo checklist: ${it.title}`);
          } else if (payload.eventType === "UPDATE") {
            const it = payload.new as DailyItem;
            setItems((prev) => prev.map((p) => (p.id === it.id ? it : p)));
          } else if (payload.eventType === "DELETE") {
            setItems((prev) => prev.filter((p) => p.id !== (payload.old as DailyItem).id));
          }
        }
      )
      .subscribe();

    return () => { mounted = false; supabase.removeChannel(channel); };
  }, [enabled]);

  async function createItem(input: {
    kind: DailyKind;
    title: string;
    date: string;
    responsible?: string | null;
    notes?: string | null;
    data: Record<string, unknown>;
    updated_by?: string | null;
    priority?: string | null;
    is_blocked?: boolean | null;
    blocked_reason?: string | null;
    next_action?: string | null;
    unblock_expected_at?: string | null;
  }) {
    const { data: auth } = await supabase.auth.getUser();
    const owner_id = auth.user?.id ?? null;
    const progress = computeProgress(input.kind, input.data);
    const { error, data } = await supabase
      .from("daily_items" as any)
      .insert({
        kind: input.kind,
        title: input.title,
        date: input.date,
        responsible: input.responsible ?? null,
        notes: input.notes ?? null,
        data: input.data,
        progress,
        owner_id,
        updated_by: input.updated_by ?? null,
        priority: input.priority ?? "normal",
        is_blocked: input.is_blocked ?? false,
        blocked_reason: input.blocked_reason ?? null,
        next_action: input.next_action ?? null,
        unblock_expected_at: input.unblock_expected_at ?? null,
      } as any)
      .select()
      .single();
    if (error) throw error;
    return data as unknown as DailyItem;
  }

  async function updateItem(id: string, patch: Partial<DailyItem>) {
    const finalPatch: Record<string, unknown> = { ...patch };
    if (patch.data && patch.kind === undefined) {
      // Precisa do kind atual para recalcular progresso.
      const current = items.find((i) => i.id === id);
      if (current) finalPatch.progress = computeProgress(current.kind, patch.data);
    } else if (patch.data && patch.kind) {
      finalPatch.progress = computeProgress(patch.kind, patch.data);
    }
    const { error } = await supabase.from("daily_items" as any).update(finalPatch as any).eq("id", id);
    if (error) throw error;
  }

  async function deleteItem(id: string) {
    const { error } = await supabase.from("daily_items" as any).delete().eq("id", id);
    if (error) throw error;
  }

  async function duplicateItem(id: string): Promise<DailyItem | null> {
    const src = items.find((i) => i.id === id);
    if (!src) return null;
    const clonedData = cloneItemDataReset(src.kind, src.data ?? {});
    return await createItem({
      kind: src.kind,
      title: `${src.title} (cópia)`,
      date: src.date,
      responsible: src.responsible,
      notes: src.notes,
      data: clonedData,
      updated_by: src.updated_by,
    });
  }

  async function completeItem(id: string, note?: string | null) {
    // Onda 6.2: concluir limpa o bloqueio (dependência deixou de ser relevante).
    const cur = items.find((i) => i.id === id);
    if (cur?.is_blocked) {
      await supabase
        .from("daily_items" as any)
        .update({
          is_blocked: false,
          blocked_reason: null,
          next_action: null,
          unblock_expected_at: null,
        } as any)
        .eq("id", id);
    }
    const { data, error } = await supabase.rpc("complete_daily_item", { _item_id: id, _note: note ?? null });
    if (error) throw error;
    return data as unknown as DailyItem;
  }

  async function uncompleteItem(id: string) {
    const { data, error } = await supabase.rpc("uncomplete_daily_item", { _item_id: id });
    if (error) throw error;
    return data as unknown as DailyItem;
  }

  return { items, loading, createItem, updateItem, deleteItem, duplicateItem, completeItem, uncompleteItem };
}

const sharedDaily = createSharedHook(useDailyItemsSource, "DailyItemsData");
/** Provider no topo do app: uma busca e um canal para todos os componentes. */
export const DailyItemsProvider = sharedDaily.Provider;
export const useDailyItems = sharedDaily.useShared;
