/**
 * Base compartilhada de coleções com atualização ao vivo (Onda 8.0).
 *
 * Substitui o padrão copiado em dezenas de hooks: busca inicial + canal
 * `postgres_changes` + merge manual de INSERT/UPDATE/DELETE + cleanup.
 *
 * Dois modos:
 *  - "merge" (padrão): aplica o payload do evento diretamente na lista em memória.
 *    Rápido e sem tráfego extra. Ideal para tabelas simples.
 *  - "reload": qualquer evento dispara nova busca. Use quando a consulta tem
 *    joins, filtros no servidor ou ordenação que o payload não reproduz.
 *
 * O canal é criado uma única vez por montagem e sempre removido no cleanup.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { createLogger } from "@/lib/logger";
import { fetchAllRows } from "@/lib/fetch-all";

export type RealtimeMode = "merge" | "reload";

export interface RealtimeCollectionOptions<T> {
  /** Nome da tabela no schema public. */
  table: string;
  /** Colunas — padrão "*". */
  select?: string;
  /** Ordenação aplicada na busca inicial (e em cada recarga). */
  order?: Array<{ column: string; ascending?: boolean }>;
  /** Filtros de igualdade aplicados na busca. */
  eq?: Record<string, string | number | boolean | null>;
  /** "merge" (padrão) ou "reload". */
  mode?: RealtimeMode;
  /** Onde inserir novas linhas na lista em modo merge. Padrão "end". */
  insertAt?: "start" | "end";
  /** Chave única da linha. Padrão `row.id`. */
  getId?: (row: T) => string;
  /** Desliga busca e canal (ex.: usuário não autenticado). */
  enabled?: boolean;
  /**
   * Chamado em INSERT recebido pelo canal. `ready` é falso durante o
   * backfill inicial (~800ms), evitando som/toast em massa ao abrir a tela.
   */
  onInsert?: (row: T, ready: boolean) => void;
  /** Chamado quando a busca inicial falha. */
  onError?: (error: unknown) => void;
}

export interface RealtimeCollection<T> {
  rows: T[];
  loading: boolean;
  lastUpdate: Date;
  reload: () => Promise<void>;
  setRows: React.Dispatch<React.SetStateAction<T[]>>;
}

const READY_DELAY_MS = 800;

export function useRealtimeCollection<T extends Record<string, unknown>>(
  options: RealtimeCollectionOptions<T>,
): RealtimeCollection<T> {
  const {
    table,
    select = "*",
    order,
    eq,
    mode = "merge",
    insertAt = "end",
    getId,
    enabled = true,
    onInsert,
    onError,
  } = options;

  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const log = useRef(createLogger(`realtime:${table}`)).current;
  const readyRef = useRef(false);
  const mountedRef = useRef(true);

  // Callbacks e opções mutáveis ficam em ref para o efeito não recriar o canal
  // a cada render do componente que usa o hook.
  const cfgRef = useRef({ select, order, eq, getId, onInsert, onError });
  cfgRef.current = { select, order, eq, getId, onInsert, onError };

  const identify = useCallback((row: T): string => {
    const fn = cfgRef.current.getId;
    return fn ? fn(row) : String((row as { id?: unknown }).id ?? "");
  }, []);

  const reload = useCallback(async () => {
    const cfg = cfgRef.current;
    const build = () => {
      let query = supabase.from(table as never).select(cfg.select ?? "*");
      for (const [column, value] of Object.entries(cfg.eq ?? {})) {
        query = (query as unknown as { eq: (c: string, v: unknown) => typeof query }).eq(column, value);
      }
      const rules = [...(cfg.order ?? [])];
      // Desempate estável para a paginação não pular nem repetir linhas.
      if (!cfg.getId && !rules.some((r) => r.column === "id")) rules.push({ column: "id" });
      for (const rule of rules) {
        query = (query as unknown as {
          order: (c: string, o: { ascending: boolean }) => typeof query;
        }).order(rule.column, { ascending: rule.ascending !== false });
      }
      return query;
    };

    // Paginado: sem isso o Supabase corta em 1.000 linhas em silêncio.
    const { data, error } = await fetchAllRows<T>(build);
    if (!mountedRef.current) return;
    if (error) {
      log.warn("falha ao carregar", error);
      cfg.onError?.(error);
    } else if (data) {
      setRows(data as unknown as T[]);
    }
    setLoading(false);
  }, [log, table]);

  useEffect(() => {
    mountedRef.current = true;
    readyRef.current = false;

    if (!enabled) {
      setRows([]);
      setLoading(false);
      return () => {
        mountedRef.current = false;
      };
    }

    void reload();
    const readyTimer = setTimeout(() => {
      readyRef.current = true;
    }, READY_DELAY_MS);

    const channel = supabase
      .channel(`${table}-rt-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          if (!mountedRef.current) return;
          setLastUpdate(new Date());

          if (mode === "reload") {
            void reload();
            if (payload.eventType === "INSERT") {
              cfgRef.current.onInsert?.(payload.new as T, readyRef.current);
            }
            return;
          }

          if (payload.eventType === "INSERT") {
            const row = payload.new as T;
            const id = identify(row);
            setRows((prev) =>
              prev.some((item) => identify(item) === id)
                ? prev
                : insertAt === "start"
                  ? [row, ...prev]
                  : [...prev, row],
            );
            cfgRef.current.onInsert?.(row, readyRef.current);
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as T;
            const id = identify(row);
            setRows((prev) => prev.map((item) => (identify(item) === id ? row : item)));
          } else if (payload.eventType === "DELETE") {
            const id = identify(payload.old as T);
            setRows((prev) => prev.filter((item) => identify(item) !== id));
          }
        },
      )
      .subscribe((status, err) => {
        // O cliente Supabase já reconecta sozinho — aqui só registramos.
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          log.warn(`canal realtime ${status.toLowerCase()}`, err);
        }
      });

    return () => {
      mountedRef.current = false;
      clearTimeout(readyTimer);
      supabase.removeChannel(channel);
    };
  }, [enabled, identify, insertAt, log, mode, reload, table]);

  return { rows, loading, lastUpdate, reload, setRows };
}
