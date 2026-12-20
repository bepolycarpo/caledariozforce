/**
 * Lixeira: postagens apagadas nos últimos 30 dias, com quem apagou e quando.
 * "Restaurar" devolve a postagem ao calendário com os mesmos dados.
 */
import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { daysLeft, restoreRow, TRASH_DAYS } from "@/lib/trash";

interface Deleted {
  historyId: string;
  postId: string;
  deletedAt: string;
  deletedBy: string | null;
  snapshot: Record<string, unknown>;
}

export default function Trash() {
  const { profile, user } = useAuth();
  const [items, setItems] = useState<Deleted[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const since = new Date(Date.now() - TRASH_DAYS * 86_400_000).toISOString();
    const { data, error } = await supabase
      .from("post_history")
      .select("id, post_id, created_at, changed_by, snapshot")
      .eq("action", "delete")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) {
      toast.error("Não deu para abrir a lixeira.");
      setLoading(false);
      return;
    }
    const rows = (data ?? []).filter((r) => r.post_id && r.snapshot);
    // Esconde o que já foi restaurado (a postagem voltou a existir).
    const ids = Array.from(new Set(rows.map((r) => r.post_id as string)));
    const alive = new Set<string>();
    if (ids.length) {
      const { data: existing } = await supabase.from("posts").select("id").in("id", ids);
      for (const p of existing ?? []) alive.add(p.id);
    }
    const seen = new Set<string>();
    const out: Deleted[] = [];
    for (const r of rows) {
      const pid = r.post_id as string;
      if (alive.has(pid) || seen.has(pid)) continue;
      seen.add(pid);
      out.push({ historyId: r.id, postId: pid, deletedAt: r.created_at, deletedBy: r.changed_by, snapshot: r.snapshot as Record<string, unknown> });
    }
    setItems(out);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const restore = async (it: Deleted) => {
    setBusy(it.postId);
    const who = profile?.display_name || user?.email || "Alguém";
    const { error } = await supabase.from("posts").insert(restoreRow(it.snapshot, who) as never);
    setBusy(null);
    if (error) {
      toast.error("Não deu para restaurar essa postagem.");
      return;
    }
    toast.success(`"${String(it.snapshot.title ?? "Postagem")}" voltou para o calendário.`);
    setItems((prev) => prev.filter((x) => x.postId !== it.postId));
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b bg-card/70 backdrop-blur sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <BackHomeButtons />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-primary" /> Lixeira
            </h1>
            <p className="text-xs text-muted-foreground">Postagens apagadas nos últimos {TRASH_DAYS} dias. Dá para trazer de volta.</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5">
        {loading ? (
          <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Nenhuma postagem apagada nos últimos {TRASH_DAYS} dias.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((it) => {
              const s = it.snapshot;
              const date = typeof s.date === "string" ? s.date : null;
              return (
                <li key={it.historyId} className="flex items-center gap-3 rounded-xl border border-border/70 bg-card p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{String(s.title ?? "Sem título")}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {date ? `Era para ${date.slice(8, 10)}/${date.slice(5, 7)} · ` : ""}
                      Apagada {format(new Date(it.deletedAt), "dd/MM 'às' HH:mm", { locale: ptBR })}
                      {it.deletedBy ? ` por ${it.deletedBy}` : ""} · some em {daysLeft(it.deletedAt)} dias
                    </p>
                  </div>
                  <Button size="sm" variant="outline" disabled={busy === it.postId} onClick={() => restore(it)}>
                    <RotateCcw className="h-4 w-4 mr-1.5" /> Restaurar
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
