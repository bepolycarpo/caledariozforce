import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetch-all";
import type { StatusTransition } from "@/lib/bottlenecks";
import { createLogger } from "@/lib/logger";

const log = createLogger("status-transitions");

/** Só o pedaço da API de consulta usado aqui. */
interface HistoryQuery {
  select(cols: string): HistoryQuery;
  in(col: string, values: string[]): HistoryQuery;
  gte(col: string, value: string): HistoryQuery;
  order(col: string, opts: { ascending: boolean }): HistoryQuery;
  range(from: number, to: number): PromiseLike<{ data: unknown[] | null; error: unknown }>;
}

interface Row {
  post_id: string | null;
  action: string;
  created_at: string;
  status_new: string | null;
  status_ins: string | null;
}

/**
 * Mudanças de status das postagens, a partir do histórico do banco
 * (`post_history`): a criação (status inicial) e cada troca de status.
 * Busca só as colunas necessárias, dos últimos 365 dias.
 */
export function useStatusTransitions(refreshKey: unknown) {
  const [transitions, setTransitions] = useState<StatusTransition[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const since = new Date(Date.now() - 365 * 86_400_000).toISOString();
    (async () => {
      const { data, error } = await fetchAllRows<Row>(() =>
        // Cast: o select com caminhos JSON estoura a inferência de tipos do supabase-js.
        (supabase.from("post_history") as unknown as HistoryQuery)
          .select("post_id, action, created_at, status_new:diff->status->>new, status_ins:snapshot->>status")
          .in("action", ["insert", "update"])
          .gte("created_at", since)
          .order("created_at", { ascending: true })
          .order("id", { ascending: true }),
      );
      if (!alive) return;
      if (error) log.warn("falha ao carregar histórico de status", error);
      const out: StatusTransition[] = [];
      for (const r of data) {
        if (!r.post_id) continue;
        const status = r.action === "insert" ? r.status_ins : r.status_new;
        if (status) out.push({ post_id: r.post_id, at: r.created_at, status });
      }
      setTransitions(out);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [refreshKey]);

  return { transitions, loading };
}
