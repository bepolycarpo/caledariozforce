import { useMemo, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Newspaper, Plus, Settings, ExternalLink, Bookmark, Trash2, Sparkles, Filter, RefreshCw, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useZNews } from "@/hooks/use-z-news";
import {
  Z_NEWS_CATEGORIES,
  Z_NEWS_FORMATS,
  Z_NEWS_RELEVANCE,
  Z_NEWS_STATUSES,
  categoryLabel,
  formatToPostType,
  relevanceMeta,
  statusLabel,
  type ZNewsItem,
} from "@/lib/z-news";
import { ZNewsItemDialog } from "@/components/ZNewsItemDialog";
import { ZNewsSettingsDialog } from "@/components/ZNewsSettingsDialog";

export function ZNewsView() {
  const { items, loading, create, update, remove } = useZNews();
  const { isAdmin, profile } = useAuth();

  const [q, setQ] = useState("");
  const [fCategory, setFCategory] = useState("all");
  const [fRelevance, setFRelevance] = useState("all");
  const [fFormat, setFFormat] = useState("all");
  const [fStatus, setFStatus] = useState("all");
  const [fSource, setFSource] = useState("all");
  const [fDate, setFDate] = useState("");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ZNewsItem | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fetching, setFetching] = useState(false);

  const runFetch = async () => {
    setFetching(true);
    try {
      const { data, error } = await supabase.functions.invoke("fetch-z-news");
      if (error) throw error;
      const d = data as { inserted?: number; fresh_48h?: number; duplicates_skipped?: number };
      toast({
        title: d?.inserted ? `${d.inserted} nova(s) notícia(s) 🎉` : "Nenhuma novidade agora",
        description: `Encontradas ${d?.fresh_48h ?? 0} nas últimas 48h · ${d?.duplicates_skipped ?? 0} já existiam.`,
      });
    } catch (e: any) {
      toast({ title: "Erro ao buscar novidades", description: e?.message ?? String(e), variant: "destructive" });
    } finally {
      setFetching(false);
    }
  };

  const sources = useMemo(() => Array.from(new Set(items.map((i) => i.source_name).filter(Boolean) as string[])).sort(), [items]);

  const lastUpdate = useMemo(() => {
    const ts = items
      .map((i) => Date.parse((i as any).created_at ?? i.published_at ?? ""))
      .filter((n) => Number.isFinite(n));
    return ts.length ? new Date(Math.max(...ts)) : null;
  }, [items]);


  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (q && !`${i.title} ${i.summary ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
      if (fCategory !== "all" && i.category !== fCategory) return false;
      if (fRelevance !== "all" && i.relevance !== fRelevance) return false;
      if (fFormat !== "all" && i.suggested_format !== fFormat) return false;
      if (fStatus !== "all" && i.editorial_status !== fStatus) return false;
      if (fSource !== "all" && i.source_name !== fSource) return false;
      if (fDate && (!i.published_at || i.published_at.slice(0, 10) !== fDate)) return false;
      return true;
    });
  }, [items, q, fCategory, fRelevance, fFormat, fStatus, fSource, fDate]);

  const openNew = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (it: ZNewsItem) => { setEditing(it); setDialogOpen(true); };

  const handleSave = async (payload: Partial<ZNewsItem>) => {
    if (editing) {
      await update(editing.id, payload);
    } else {
      await create(payload);
    }
  };

  const transformToPost = async (n: ZNewsItem) => {
    const today = new Date().toISOString().slice(0, 10);
    const captionParts = [n.summary, n.original_url ? `Fonte: ${n.original_url}` : null].filter(Boolean);
    const notesParts = [
      n.zforce_angle ? `Ângulo ZForce: ${n.zforce_angle}` : null,
      n.hook_suggestion ? `Gancho: ${n.hook_suggestion}` : null,
      n.category ? `Categoria: ${categoryLabel(n.category)}` : null,
      n.source_name ? `Fonte: ${n.source_name}` : null,
    ].filter(Boolean);

    const { error } = await supabase.from("posts").insert({
      title: n.title,
      date: today,
      type: formatToPostType(n.suggested_format),
      status: "Ideia",
      caption: captionParts.join("\n\n") || null,
      notes: notesParts.join("\n") || null,
      cover_url: n.image_url ?? null,
      owner: profile?.display_name ?? null,
      updated_by: profile?.display_name ?? null,
    });

    if (error) {
      toast({ title: "Erro ao criar postagem", description: error.message, variant: "destructive" });
      return;
    }
    await update(n.id, { editorial_status: "transformada" });
    toast({ title: "Pauta enviada para a agenda ✨", description: `“${n.title}” virou uma postagem em planejamento.` });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-primary font-semibold text-xs uppercase tracking-[0.14em]">
            <Newspaper className="h-4 w-4" /> Z News
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-bold mt-1">Z News</h2>
          <p className="text-sm text-muted-foreground">Novidades do mundo nerd transformadas em pautas para a ZFORCE</p>
          <p className="text-xs text-muted-foreground/80 mt-1 inline-flex items-center gap-1.5">
            <Clock className="h-3 w-3" />
            {lastUpdate
              ? <>Última atualização {formatDistanceToNow(lastUpdate, { addSuffix: true, locale: ptBR })} · coleta automática todo dia às 8h</>
              : <>Coleta automática todo dia às 8h</>}
          </p>

        </div>
        <div className="flex gap-2 flex-wrap">
          {isAdmin && (
            <>
              <Button variant="outline" onClick={runFetch} disabled={fetching}>
                <RefreshCw className={`h-4 w-4 mr-1.5 ${fetching ? "animate-spin" : ""}`} />
                {fetching ? "Buscando…" : "Buscar novidades"}
              </Button>
              <Button variant="outline" onClick={() => setSettingsOpen(true)}>
                <Settings className="h-4 w-4 mr-1.5" /> Configurações
              </Button>
            </>
          )}
          <Button onClick={openNew} className="bg-gradient-primary">
            <Plus className="h-4 w-4 mr-1.5" /> Nova notícia
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex gap-2">
          <Input placeholder="Buscar notícia…" value={q} onChange={(e) => setQ(e.target.value)} />
          <Button variant="outline" className="md:hidden" onClick={() => setFiltersOpen((v) => !v)}>
            <Filter className="h-4 w-4" />
          </Button>
        </div>
        <div className={`grid grid-cols-2 md:grid-cols-6 gap-2 ${filtersOpen ? "" : "hidden md:grid"}`}>
          <Select value={fCategory} onValueChange={setFCategory}>
            <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas categorias</SelectItem>
              {Z_NEWS_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fRelevance} onValueChange={setFRelevance}>
            <SelectTrigger><SelectValue placeholder="Relevância" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toda relevância</SelectItem>
              {Z_NEWS_RELEVANCE.map((r) => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fFormat} onValueChange={setFFormat}>
            <SelectTrigger><SelectValue placeholder="Formato" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos formatos</SelectItem>
              {Z_NEWS_FORMATS.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fStatus} onValueChange={setFStatus}>
            <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos status</SelectItem>
              {Z_NEWS_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={fSource} onValueChange={setFSource}>
            <SelectTrigger><SelectValue placeholder="Fonte" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas fontes</SelectItem>
              {sources.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" value={fDate} onChange={(e) => setFDate(e.target.value)} />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="text-sm text-muted-foreground py-10 text-center">Carregando notícias…</div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center border-dashed">
          <Newspaper className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">Nenhuma notícia por aqui ainda</p>
          <p className="text-sm text-muted-foreground mb-4">
            Adicione a primeira novidade nerd para começar a alimentar a pauta ZForce.
          </p>
          <Button onClick={openNew} className="bg-gradient-primary">
            <Plus className="h-4 w-4 mr-1.5" /> Nova notícia
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((n) => {
            const rel = relevanceMeta(n.relevance);
            return (
              <Card key={n.id} className="overflow-hidden flex flex-col hover:shadow-premium transition-smooth border-border/60">
                {n.image_url && (
                  <button onClick={() => openEdit(n)} className="block w-full aspect-video bg-muted overflow-hidden">
                    <img src={n.image_url} alt={n.title} className="w-full h-full object-cover hover:scale-105 transition-transform" loading="lazy" />
                  </button>
                )}
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge style={{ backgroundColor: rel.color, color: "white" }} className="border-0 uppercase text-[10px] tracking-wide">
                      {rel.label}
                    </Badge>
                    {n.category && <Badge variant="secondary" className="text-[10px]">{categoryLabel(n.category)}</Badge>}
                    {n.suggested_format && <Badge variant="outline" className="text-[10px]">{n.suggested_format}</Badge>}
                    <Badge variant="outline" className="text-[10px] ml-auto">{statusLabel(n.editorial_status)}</Badge>
                  </div>

                  <button onClick={() => openEdit(n)} className="text-left">
                    <h3 className="font-display text-base font-semibold leading-snug line-clamp-2 hover:text-primary transition-colors">{n.title}</h3>
                  </button>

                  {n.summary && <p className="text-sm text-muted-foreground line-clamp-3">{n.summary}</p>}

                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 flex-wrap mt-auto">
                    {n.source_name && <span className="font-medium">{n.source_name}</span>}
                    {n.published_at && <span>· {format(new Date(n.published_at), "dd 'de' MMM", { locale: ptBR })}</span>}
                    {n.original_url && (
                      <a href={n.original_url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1 text-primary hover:underline">
                        Fonte <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-border/60">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => update(n.id, { editorial_status: n.editorial_status === "salva" ? "nova" : "salva" })}>
                      <Bookmark className={`h-3.5 w-3.5 mr-1 ${n.editorial_status === "salva" ? "fill-primary text-primary" : ""}`} />
                      {n.editorial_status === "salva" ? "Salva" : "Salvar"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => update(n.id, { editorial_status: "descartada" })} title="Descartar">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" className="flex-1 bg-gradient-primary" onClick={() => transformToPost(n)} disabled={n.editorial_status === "transformada"}>
                      <Sparkles className="h-3.5 w-3.5 mr-1" />
                      {n.editorial_status === "transformada" ? "Na agenda" : "Transformar"}
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ZNewsItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        item={editing}
        onSave={handleSave}
        onDelete={remove}
      />
      <ZNewsSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
