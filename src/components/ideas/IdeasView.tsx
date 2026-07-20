import { useDeferredValue, useMemo, useState } from "react";
import { Search, Inbox, Library, Filter as FilterIcon, LayoutGrid, List as ListIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { supabase } from "@/integrations/supabase/client";
import { useContentIdeas } from "@/hooks/use-content-ideas";
import { useIdeaTaxonomy } from "@/hooks/use-idea-taxonomy";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { IdeaQuickCapture } from "./IdeaQuickCapture";
import { IdeaCard } from "./IdeaCard";
import { IdeaPreviewDialog } from "./IdeaPreviewDialog";
import { IdeaDialog } from "./IdeaDialog";
import { IdeasBoardView } from "./IdeasBoardView";
import type { ContentIdeaRow, IdeaStatus } from "@/lib/content-ideas";
import { IDEA_STATUS_LABELS, IDEA_STATUS_ORDER } from "@/lib/content-ideas";
import type { Post } from "@/lib/posts";

type Mode = "inbox" | "library";
type Layout = "board" | "list";

interface Props {
  /** Chamado após conversão bem-sucedida — Index abre o PostDialog para refinar. */
  onOpenPost?: (post: Post) => void;
}

export function IdeasView({ onOpenPost }: Props = {}) {
  const { ideas, loading, createIdea, updateIdea, archiveIdea, discardIdea, togglePin, convertToPost } = useContentIdeas();
  const { lines, subcategories } = useIdeaTaxonomy();
  const { profiles } = useApprovedProfiles();
  const profileById = useMemo(() => new Map(profiles.map((p) => [p.id, p] as const)), [profiles]);
  const lineById = useMemo(() => new Map(lines.map((l) => [l.id, l] as const)), [lines]);
  const subById = useMemo(() => new Map(subcategories.map((s) => [s.id, s] as const)), [subcategories]);

  const [layout, setLayout] = useState<Layout>("board");
  const [mode, setMode] = useState<Mode>("inbox");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [lineFilter, setLineFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [preview, setPreview] = useState<ContentIdeaRow | null>(null);
  const [editing, setEditing] = useState<ContentIdeaRow | null>(null);
  const [converting, setConverting] = useState<string | null>(null);

  const handleConvert = async (idea: ContentIdeaRow) => {
    if (converting) return;
    setConverting(idea.id);
    const result = await convertToPost(idea.id);
    setConverting(null);
    if (!result) return;
    setPreview(null);
    if (onOpenPost) {
      // Busca o post recém-criado e delega ao Index para abrir o PostDialog em modo edição.
      const { data: post } = await supabase.from("posts").select("*").eq("id", result.postId).maybeSingle();
      if (post) onOpenPost(post as Post);
    }
  };

  const filtered = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return ideas.filter((i) => {
      if (mode === "inbox" && i.status !== "inbox") return false;
      if (mode === "library" && (i.status === "archived" || i.status === "discarded")) return false;
      if (lineFilter !== "all" && i.content_line_id !== lineFilter) return false;
      if (statusFilter !== "all" && i.status !== statusFilter) return false;
      if (q) {
        const hay = [i.title, i.body, i.hook, i.approach, ...(i.tags ?? [])]
          .filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ideas, mode, lineFilter, statusFilter, deferredSearch]);

  const inboxCount = ideas.filter((i) => i.status === "inbox").length;
  const developingCount = ideas.filter((i) => i.status === "developing").length;
  const readyCount = ideas.filter((i) => i.status === "ready").length;
  const plannedCount = ideas.filter((i) => i.status === "planned").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <div className="inline-flex rounded-full border border-border/60 bg-muted/40 p-0.5">
          <Button size="sm" variant={layout === "board" ? "default" : "ghost"} className="h-7 rounded-full text-xs" onClick={() => setLayout("board")}>
            <LayoutGrid className="h-3.5 w-3.5 mr-1" /> Quadro
          </Button>
          <Button size="sm" variant={layout === "list" ? "default" : "ghost"} className="h-7 rounded-full text-xs" onClick={() => setLayout("list")}>
            <ListIcon className="h-3.5 w-3.5 mr-1" /> Lista
          </Button>
        </div>
      </div>

      {layout === "board" ? (
        <IdeasBoardView onOpenPost={onOpenPost} />
      ) : (
        <>

      <div className="grid gap-3 md:grid-cols-[1fr_auto]">
        <IdeaQuickCapture onCreate={(title) => createIdea({ title })} />
        <div className="hidden md:flex items-center gap-2 rounded-xl border border-border/60 bg-card/50 px-3">
          <div className="text-center px-2">
            <div className="text-xl font-semibold">{inboxCount}</div>
            <div className="text-[10px] text-muted-foreground">Caixa de entrada</div>
          </div>
          <div className="text-center px-2 border-l border-border/50">
            <div className="text-xl font-semibold">{developingCount}</div>
            <div className="text-[10px] text-muted-foreground">Em desenvolvimento</div>
          </div>
          <div className="text-center px-2 border-l border-border/50">
            <div className="text-xl font-semibold">{readyCount}</div>
            <div className="text-[10px] text-muted-foreground">Prontas</div>
          </div>
          <div className="text-center px-2 border-l border-border/50">
            <div className="text-xl font-semibold">{plannedCount}</div>
            <div className="text-[10px] text-muted-foreground">Planejadas</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Tabs value={mode} onValueChange={(v) => setMode(v as Mode)}>
          <TabsList>
            <TabsTrigger value="inbox"><Inbox className="h-4 w-4 mr-1.5" /> Caixa de entrada</TabsTrigger>
            <TabsTrigger value="library"><Library className="h-4 w-4 mr-1.5" /> Biblioteca</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por título, tag, gancho…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-9" />
        </div>

        <Select value={lineFilter} onValueChange={setLineFilter}>
          <SelectTrigger className="w-[160px] h-9"><FilterIcon className="h-3.5 w-3.5 mr-1" /><SelectValue placeholder="Linha" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as linhas</SelectItem>
            {lines.filter((l) => l.is_active).map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
          </SelectContent>
        </Select>

        {mode === "library" && (
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] h-9"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              {IDEA_STATUS_ORDER.map((s) => <SelectItem key={s} value={s}>{IDEA_STATUS_LABELS[s]}</SelectItem>)}
            </SelectContent>
          </Select>
        )}

        {(lineFilter !== "all" || statusFilter !== "all" || search) && (
          <Button variant="ghost" size="sm" onClick={() => { setLineFilter("all"); setStatusFilter("all"); setSearch(""); }}>
            Limpar
          </Button>
        )}
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground">Carregando ideias…</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title={mode === "inbox" ? "Nenhuma ideia esperando organização." : "Nenhuma ideia encontrada."}
          hints={["Registre temas, referências e conceitos aqui. Quando estiverem prontos, transforme-os em uma postagem da agenda."]}
        />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((idea) => (
            <IdeaCard
              key={idea.id}
              idea={idea}
              line={idea.content_line_id ? lineById.get(idea.content_line_id) : undefined}
              subcategory={idea.subcategory_id ? subById.get(idea.subcategory_id) : undefined}
              authorName={profileById.get(idea.created_by)?.display_name ?? undefined}
              onOpen={setPreview}
            />
          ))}
        </div>
      )}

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
        </>
      )}
    </div>
  );
}
