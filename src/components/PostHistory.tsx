import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Entry {
  id: string;
  post_id: string;
  action: string;
  changed_by: string | null;
  diff: Record<string, { old: unknown; new: unknown }> | null;
  created_at: string;
}

const LABELS: Record<string, string> = {
  title: "Título",
  date: "Data",
  time: "Hora",
  type: "Tipo",
  status: "Status",
  owner: "Responsável",
  campaign: "Campanha",
  caption: "Legenda",
  notes: "Notas",
  cover_url: "Capa",
  google_event_id: "Google Calendar",
  updated_by: "Última alteração por",
};
const HIDDEN = new Set(["updated_at", "created_at", "google_event_id"]);

function fmt(v: unknown) {
  if (v == null || v === "") return "—";
  return String(v);
}

export function PostHistory({ postId }: { postId: string }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("post_history")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (alive) setEntries(((data ?? []) as unknown) as Entry[]);
    })();
    const ch = supabase
      .channel(`post-history-${postId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "post_history", filter: `post_id=eq.${postId}` },
        (payload) => {
          setEntries((prev) => [payload.new as Entry, ...(prev ?? [])]);
        },
      )
      .subscribe();
    return () => {
      alive = false;
      supabase.removeChannel(ch);
    };
  }, [postId]);

  if (entries === null) {
    return <div className="text-sm text-muted-foreground py-4">Carregando histórico…</div>;
  }
  if (entries.length === 0) {
    return <div className="text-sm text-muted-foreground py-4">Nenhuma alteração registrada ainda.</div>;
  }

  return (
    <ol className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
      {entries.map((e) => {
        const actionLabel = e.action === "insert" ? "Criou" : e.action === "delete" ? "Excluiu" : "Editou";
        return (
          <li key={e.id} className="rounded-md border bg-muted/30 p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="font-medium">
                <span className="text-primary">{e.changed_by || "Alguém"}</span>{" "}
                <span className="text-muted-foreground">{actionLabel.toLowerCase()}</span>
              </div>
              <time className="text-muted-foreground">
                {formatDistanceToNow(new Date(e.created_at), { locale: ptBR, addSuffix: true })}
              </time>
            </div>
            {e.action === "update" && e.diff && (
              <ul className="mt-2 space-y-1 text-xs">
                {Object.entries(e.diff)
                  .filter(([k]) => !HIDDEN.has(k))
                  .map(([k, v]) => (
                    <li key={k} className="flex flex-wrap gap-1">
                      <span className="font-medium">{LABELS[k] ?? k}:</span>
                      <span className="line-through text-muted-foreground">{fmt(v.old)}</span>
                      <span>→</span>
                      <span className="text-foreground">{fmt(v.new)}</span>
                    </li>
                  ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}
