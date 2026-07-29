import { useDeferredValue, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, Plus, Search, ExternalLink, Clock, Loader2 } from "lucide-react";
import { useScripts } from "@/hooks/use-scripts";
import { ScriptDialog } from "./ScriptDialog";
import type { Script } from "@/lib/scripts";
import { EmptyState } from "@/components/EmptyState";

export function ScriptsView() {
  const { scripts, loading, createScript, updateScript, deleteScript } = useScripts();
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState<Script | null>(null);

  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return scripts;
    return scripts.filter((s) =>
      `${s.title} ${s.tags.join(" ")} ${s.content.slice(0, 200)}`.toLowerCase().includes(q),
    );
  }, [scripts, deferredQuery]);

  function openNew() {
    setSelected(null);
    setDialogOpen(true);
  }

  function openEdit(s: Script) {
    setSelected(s);
    setDialogOpen(true);
  }

  async function handleSave(patch: Partial<Script> & { title: string }) {
    if (selected) {
      const updated = await updateScript(selected.id, patch);
      setSelected(updated);
    } else {
      await createScript(patch);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por título, tag ou conteúdo…"
            className="pl-9"
          />
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4 mr-1.5" /> Novo roteiro
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 mr-2 animate-spin" /> Carregando roteiros…
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={scripts.length === 0 ? "Nenhum roteiro ainda" : "Nada encontrado"}
          hints={
            scripts.length === 0
              ? ["Crie o primeiro roteiro colando o link de um Google Docs público."]
              : ["Tente outra busca."]
          }
          action={
            scripts.length === 0
              ? { label: "Novo roteiro", onClick: openNew, icon: Plus }
              : undefined
          }
        />

      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <ScriptCard key={s.id} script={s} onOpen={() => openEdit(s)} />
          ))}
        </div>
      )}

      <ScriptDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        script={selected}
        onSave={handleSave}
        onDelete={deleteScript}
      />
    </div>
  );
}

function ScriptCard({ script, onOpen }: { script: Script; onOpen: () => void }) {
  const preview = script.content.trim().slice(0, 220);
  const updated = new Date(script.updated_at);
  return (
    <Card
      className="cursor-pointer hover:border-primary/50 transition-colors"
      onClick={onOpen}
    >
      <CardContent className="p-4 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm truncate">{script.title}</div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                <Clock className="h-3 w-3" />
                {updated.toLocaleDateString("pt-BR")} · {script.content.length.toLocaleString("pt-BR")} chars
              </div>
            </div>
          </div>
          {script.drive_url && (
            <a
              href={script.drive_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-muted-foreground hover:text-primary shrink-0"
              aria-label="Abrir no Docs"
            >
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
        {preview ? (
          <p className="text-xs text-muted-foreground line-clamp-4 whitespace-pre-wrap">
            {preview}
          </p>
        ) : (
          <p className="text-xs italic text-muted-foreground">Sem conteúdo importado.</p>
        )}
        {script.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {script.tags.slice(0, 4).map((t) => (
              <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
