import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { FileText, Search, X, Copy, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { DailyItem, ScriptData } from "@/lib/daily";
import { Link as RouterLink } from "react-router-dom";

interface Props {
  scriptId: string | null;
  onChange: (scriptId: string | null) => void;
  onCopyToCaption?: (text: string) => void;
}

export function ScriptPicker({ scriptId, onChange, onCopyToCaption }: Props) {
  const [scripts, setScripts] = useState<DailyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data } = await supabase
        .from("daily_items" as any)
        .select("*")
        .eq("kind", "script")
        .order("date", { ascending: false })
        .limit(200);
      if (!mounted) return;
      if (data) setScripts(data as unknown as DailyItem[]);
      setLoading(false);
    })();
    return () => { mounted = false; };
  }, []);

  const selected = useMemo(
    () => scripts.find((s) => s.id === scriptId) ?? null,
    [scripts, scriptId]
  );

  const q = query.trim().toLowerCase();
  const filtered = q
    ? scripts.filter((s) => `${s.title} ${s.responsible ?? ""}`.toLowerCase().includes(q))
    : scripts.slice(0, 12);

  const copyScriptText = () => {
    if (!selected) return;
    const d = selected.data as unknown as ScriptData;
    const text = (d?.script_text ?? "").trim();
    if (!text) { toast.error("Este roteiro está sem texto"); return; }
    onCopyToCaption?.(text);
    toast.success("Roteiro copiado para a legenda");
  };

  return (
    <div className="rounded-lg border border-violet-500/30 bg-violet-500/5 p-3 space-y-2">
      <div className="flex items-start gap-2">
        <div className="h-8 w-8 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0">
          <FileText className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        </div>
        <div className="flex-1 min-w-0">
          <Label className="text-sm font-semibold">Roteiro vinculado</Label>
          <p className="text-xs text-muted-foreground mt-0.5">
            Puxe um roteiro salvo em Dia a dia para deixar produção e gravação alinhadas.
          </p>
        </div>
      </div>

      {selected ? (
        <div className="rounded-md border bg-background p-2.5 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-medium text-sm truncate">{selected.title}</div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                <Badge variant="secondary" className="h-4 text-[10px]">Roteiro</Badge>
                <span>{new Date(selected.date + "T00:00:00").toLocaleDateString("pt-BR")}</span>
                {selected.responsible && <span>· {selected.responsible}</span>}
                <span>· {selected.progress}%</span>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              onClick={() => onChange(null)}
              aria-label="Desvincular roteiro"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {onCopyToCaption && (
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={copyScriptText}>
                <Copy className="h-3 w-3 mr-1.5" /> Copiar texto para legenda
              </Button>
            )}
            <Button asChild type="button" size="sm" variant="outline" className="h-7 text-xs">
              <RouterLink to="/dia-a-dia" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3 w-3 mr-1.5" /> Abrir roteiro
              </RouterLink>
            </Button>
          </div>
        </div>
      ) : (
        <>
          {!expanded ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full h-8"
              onClick={() => setExpanded(true)}
            >
              <Search className="h-3.5 w-3.5 mr-1.5" /> Escolher roteiro
            </Button>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar por título ou responsável…"
                  className="h-8 pl-7 text-sm"
                />
              </div>
              <div className="max-h-52 overflow-y-auto rounded-md border bg-background divide-y">
                {loading ? (
                  <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 mr-2 animate-spin" /> Carregando…
                  </div>
                ) : filtered.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    {scripts.length === 0 ? "Nenhum roteiro salvo em Dia a dia ainda." : "Nenhum resultado."}
                  </p>
                ) : (
                  filtered.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => { onChange(s.id); setExpanded(false); setQuery(""); }}
                      className="w-full text-left px-2 py-1.5 text-sm hover:bg-muted/50 flex items-center justify-between gap-2"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="font-medium block truncate">{s.title}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(s.date + "T00:00:00").toLocaleDateString("pt-BR")}
                          {s.responsible ? ` · ${s.responsible}` : ""} · {s.progress}%
                        </span>
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
