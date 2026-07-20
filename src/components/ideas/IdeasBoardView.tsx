import { useDeferredValue, useMemo, useState, type DragEvent } from "react";
import { Search, Plus, PanelLeftClose, PanelLeft, Filter as FilterIcon, Link2, Pin, Lock, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useContentIdeas } from "@/hooks/use-content-ideas";
import { useIdeaTaxonomy } from "@/hooks/use-idea-taxonomy";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { IdeaPreviewDialog } from "./IdeaPreviewDialog";
import { IdeaDialog } from "./IdeaDialog";
import type { ContentIdeaRow } from "@/lib/content-ideas";
import type { Post } from "@/lib/posts";
import { BOARD_STAGES, computeInsertPosition, isBoardStage, type BoardStage } from "@/lib/idea-board";
import { cn } from "@/lib/utils";

interface Props {
  onOpenPost?: (post: Post) => void;
}

export function IdeasBoardView({ onOpenPost }: Props) {
  const { ideas, loading, createIdea, updateIdea, archiveIdea, discardIdea, togglePin, convertToPost, moveOnBoard } = useContentIdeas();
  const { lines, subcategories } = useIdeaTaxonomy();
  const { profiles } = useApprovedProfiles();

  const profileById = useMemo(() => new Map(profiles.map((p) => [p.id, p] as const)), [profiles]);
  const lineById = useMemo(() => new Map(lines.map((l) => [l.id, l] as const)), [lines]);
  const subById = useMemo(() => new Map(subcategories.map((s) => [s.id, s] as const)), [subcategories]);

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [lineFilter, setLineFilter] = useState<string>("all");
  const [strategyOpen, setStrategyOpen] = useState(true);

  const [preview, setPreview] = useState<ContentIdeaRow | null>(null);
  const [editing, setEditing] = useState<ContentIdeaRow | null>(null);
  const [converting, setConverting] = useState<string | null>(null);
  const [addingStage, setAddingStage] = useState<BoardStage | null>(null);
  const [addTitle, setAddTitle] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<BoardStage | null>(null);

  const visibleIdeas = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return ideas.filter((i) => {
      if (i.status === "archived" || i.status === "discarded") return false;
      if (lineFilter !== "all" && i.content_line_id !== lineFilter) return false;
      if (q) {
        const hay = [i.title, i.body, i.hook, i.approach, ...(i.tags ?? [])].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ideas, deferredSearch, lineFilter]);

  const byStage = useMemo(() => {
    const map = new Map<BoardStage, ContentIdeaRow[]>();
    for (const s of BOARD_STAGES) map.set(s.slug, []);
    for (const idea of visibleIdeas) {
      const stage: BoardStage = isBoardStage(idea.board_stage) ? idea.board_stage : "brainstorm";
      map.get(stage)!.push(idea);
    }
    for (const [, arr] of map) arr.sort((a, b) => (a.board_position ?? 0) - (b.board_position ?? 0));
    return map;
  }, [visibleIdeas]);

  const handleQuickAdd = async (stage: BoardStage) => {
    const title = addTitle.trim();
    if (!title) return;
    const list = byStage.get(stage) ?? [];
    const lastPos = list.length ? list[list.length - 1].board_position ?? 0 : 0;
    const created = await createIdea({ title });
    if (created && stage !== "brainstorm") {
      await moveOnBoard(created.id, stage, lastPos + 1000);
    } else if (created) {
      // criada já como brainstorm; ajusta posição para o final
      await moveOnBoard(created.id, stage, lastPos + 1000);
    }
    setAddTitle("");
    setAddingStage(null);
  };

  const handleConvert = async (idea: ContentIdeaRow) => {
    if (converting) return;
    setConverting(idea.id);
    const result = await convertToPost(idea.id);
    setConverting(null);
    if (!result) return;
    setPreview(null);
    if (onOpenPost) {
      const { data: post } = await supabase.from("posts").select("*").eq("id", result.postId).maybeSingle();
      if (post) onOpenPost(post as Post);
    }
  };

  const onCardDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
    setDragging(id);
  };
  const onCardDragEnd = () => { setDragging(null); setDropTarget(null); };

  const onColumnDragOver = (e: DragEvent, stage: BoardStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dropTarget !== stage) setDropTarget(stage);
  };
  const onColumnDrop = async (e: DragEvent, stage: BoardStage) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || dragging;
    setDropTarget(null);
    setDragging(null);
    if (!id) return;
    const list = byStage.get(stage) ?? [];
    const filtered = list.filter((i) => i.id !== id);
    const lastPos = filtered.length ? filtered[filtered.length - 1].board_position ?? 0 : null;
    const newPos = computeInsertPosition(lastPos, null);
    await moveOnBoard(id, stage, newPos);
  };

  return (
    <div className="flex gap-3 h-[calc(100vh-14rem)] min-h-[560px]">
      {/* Painel estratégico */}
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 rounded-xl border border-border/60 bg-card/60 backdrop-blur-sm transition-all",
          strategyOpen ? "w-[240px] p-3" : "w-12 p-2 items-center",
        )}
      >
        <div className="flex items-center justify-between w-full mb-2">
          {strategyOpen && <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Direção editorial</h2>}
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setStrategyOpen((v) => !v)} aria-label="Alternar painel">
            {strategyOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
          </Button>
        </div>
        {strategyOpen && (
          <div className="space-y-3 overflow-y-auto pr-1 flex-1">
            <StrategyBlock title="Linhas editoriais" items={lines.filter((l) => l.is_active).map((l) => l.name)} />
            <StrategyBlock title="Objetivo" items={["Engajamento", "Venda", "Autoridade", "Entretenimento"]} />
            <StrategyBlock title="Público" items={["Jovens adultos", "Fãs de games", "Cultura nerd"]} />
            <StrategyBlock title="Plataformas" items={["Instagram", "TikTok", "YouTube", "Kwai"]} />
            <p className="text-[10px] text-muted-foreground pt-2 border-t border-border/40">
              Referências rápidas para orientar a criação. Use o filtro de linha acima para segmentar o quadro.
            </p>
          </div>
        )}
      </aside>

      {/* Quadro */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Buscar ideias…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-9" />
          </div>
          <Select value={lineFilter} onValueChange={setLineFilter}>
            <SelectTrigger className="w-[160px] h-9"><FilterIcon className="h-3.5 w-3.5 mr-1" /><SelectValue placeholder="Linha" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as linhas</SelectItem>
              {lines.filter((l) => l.is_active).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
            </SelectContent>
          </Select>
          {(lineFilter !== "all" || search) && (
            <Button variant="ghost" size="sm" onClick={() => { setLineFilter("all"); setSearch(""); }}>Limpar</Button>
          )}
        </div>

        {loading ? (
          <div className="text-sm text-muted-foreground">Carregando quadro…</div>
        ) : (
          <div className="flex-1 overflow-x-auto overflow-y-hidden">
            <div className="flex gap-3 h-full pb-2">
              {BOARD_STAGES.map((stage, idx) => {
                const list = byStage.get(stage.slug) ?? [];
                return (
                  <div
                    key={stage.slug}
                    onDragOver={(e) => onColumnDragOver(e, stage.slug)}
                    onDrop={(e) => onColumnDrop(e, stage.slug)}
                    className={cn(
                      "flex flex-col w-[280px] shrink-0 rounded-xl border bg-muted/30 transition-colors",
                      dropTarget === stage.slug ? "border-primary/60 bg-primary/5" : "border-border/60",
                    )}
                  >
                    <div className="p-2.5 border-b border-border/40">
                      <div className={cn("h-1 rounded-full mb-2", stage.accent)} />
                      <div className="flex items-center justify-between">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-[10px] text-muted-foreground font-mono">{idx}</span>
                          <h3 className="text-xs font-semibold uppercase tracking-wide truncate" title={stage.title}>{stage.short}</h3>
                        </div>
                        <span className="text-[10px] tabular-nums bg-background/60 border border-border/50 rounded-full px-1.5 py-0.5">
                          {list.length}
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-2 space-y-2">
                      {list.map((idea) => (
                        <BoardCard
                          key={idea.id}
                          idea={idea}
                          lineName={idea.content_line_id ? lineById.get(idea.content_line_id)?.name : undefined}
                          lineColor={idea.content_line_id ? lineById.get(idea.content_line_id)?.color ?? undefined : undefined}
                          subName={idea.subcategory_id ? subById.get(idea.subcategory_id)?.name : undefined}
                          authorName={profileById.get(idea.created_by)?.display_name ?? undefined}
                          dragging={dragging === idea.id}
                          onDragStart={(e) => onCardDragStart(e, idea.id)}
                          onDragEnd={onCardDragEnd}
                          onOpen={() => setPreview(idea)}
                          onEdit={() => setEditing(idea)}
                        />
                      ))}
                      {list.length === 0 && addingStage !== stage.slug && (
                        <div className="text-[11px] text-muted-foreground text-center py-6 border border-dashed border-border/40 rounded-lg">
                          {stage.hint}
                        </div>
                      )}
                      {addingStage === stage.slug && (
                        <div className="rounded-lg border border-border/60 bg-card p-2 space-y-1.5">
                          <Input
                            autoFocus
                            value={addTitle}
                            onChange={(e) => setAddTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleQuickAdd(stage.slug); }
                              if (e.key === "Escape") { setAddingStage(null); setAddTitle(""); }
                            }}
                            placeholder="Título da ideia…"
                            className="h-8 text-sm"
                          />
                          <div className="flex gap-1.5">
                            <Button size="sm" className="h-7 text-xs" onClick={() => handleQuickAdd(stage.slug)}>Adicionar</Button>
                            <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => { setAddingStage(null); setAddTitle(""); }}>Cancelar</Button>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="p-1.5 border-t border-border/40">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full h-7 justify-start text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => { setAddingStage(stage.slug); setAddTitle(""); }}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar ideia
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <IdeaPreviewDialog
        idea={preview}
        line={preview?.content_line_id ? lineById.get(preview.content_line_id) : undefined}
        subcategory={preview?.subcategory_id ? subById.get(preview.subcategory_id) : undefined}
        authorName={preview ? profileById.get(preview.created_by)?.display_name ?? undefined : undefined}
        assignedName={preview?.assigned_to ? profileById.get(preview.assigned_to)?.display_name ?? undefined : undefined}
        onOpenChange={(o) => { if (!o) setPreview(null); }}
        onEdit={(i) => { setPreview(null); setEditing(i); }}
        onConvert={handleConvert}
        onTogglePin={togglePin}
        onArchive={(i) => { archiveIdea(i.id); setPreview(null); }}
        onDiscard={(i) => { discardIdea(i.id); setPreview(null); }}
      />
      <IdeaDialog
        idea={editing}
        lines={lines}
        subcategories={subcategories}
        onOpenChange={(o) => { if (!o) setEditing(null); }}
        onSave={(id, patch) => updateIdea(id, patch)}
      />
    </div>
  );
}

function StrategyBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1.5">{title}</div>
      <div className="flex flex-wrap gap-1">
        {items.map((it) => (
          <span key={it} className="text-[11px] px-1.5 py-0.5 rounded-md bg-background/70 border border-border/50">{it}</span>
        ))}
      </div>
    </div>
  );
}

interface BoardCardProps {
  idea: ContentIdeaRow;
  lineName?: string;
  lineColor?: string;
  subName?: string;
  authorName?: string;
  dragging: boolean;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onOpen: () => void;
  onEdit: () => void;
}

function BoardCard({ idea, lineName, lineColor, subName, authorName, dragging, onDragStart, onDragEnd, onOpen, onEdit }: BoardCardProps) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      className={cn(
        "group cursor-grab active:cursor-grabbing rounded-lg border border-border/60 bg-card hover:border-border shadow-xs p-2.5 transition-colors",
        dragging && "opacity-40",
      )}
    >
      <div className="flex items-start justify-between gap-1.5 mb-1">
        <h4 className="text-[13px] font-medium leading-snug line-clamp-2 flex-1">{idea.title}</h4>
        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="h-5 w-5 inline-flex items-center justify-center rounded hover:bg-muted"
            aria-label="Editar ideia"
          >
            <Pencil className="h-3 w-3 text-muted-foreground" />
          </button>
        </div>
      </div>
      {lineName && (
        <div className="text-[10px] mb-1.5">
          <span
            className="px-1.5 py-0.5 rounded"
            style={{ backgroundColor: `${lineColor ?? "#94a3b8"}20`, color: lineColor ?? undefined }}
          >
            {lineName}{subName ? ` · ${subName}` : ""}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
        {idea.is_pinned && <Pin className="h-3 w-3 text-amber-500 fill-amber-500" />}
        {idea.visibility === "private" && <Lock className="h-3 w-3" />}
        {idea.converted_post_id && (
          <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
            <Link2 className="h-3 w-3" /> postagem
          </span>
        )}
        <span className="ml-auto truncate">{authorName}</span>
      </div>
    </div>
  );
}
