import { useMemo, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, List, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePosts } from "@/hooks/use-posts";
import { CalendarView } from "@/components/CalendarView";
import { ListView } from "@/components/ListView";
import { PostDialog } from "@/components/PostDialog";
import { POST_TYPES, POST_STATUSES, type Post } from "@/lib/posts";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

const Index = () => {
  const { posts, lastUpdate, loading } = usePosts();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [view, setView] = useState<"calendar" | "list">("calendar");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return posts.filter((p) => {
      if (filterType !== "all" && p.type !== filterType) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (q) {
        const hay = [p.title, p.campaign, p.caption, p.owner, p.type, p.status]
          .filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filterType, filterStatus, search]);

  const monthPosts = useMemo(() => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    return filtered.filter((p) => {
      const d = new Date(p.date + "T00:00:00");
      return d.getFullYear() === y && d.getMonth() === m;
    });
  }, [filtered, currentMonth]);

  const metrics = useMemo(() => {
    return {
      total: monthPosts.length,
      ideia: monthPosts.filter((p) => p.status === "Ideia" || p.status === "Roteiro").length,
      agendado: monthPosts.filter((p) => p.status === "Agendado").length,
    };
  }, [monthPosts]);

  const openNew = (date?: string) => {
    setEditingPost(null);
    setDefaultDate(date);
    setDialogOpen(true);
  };

  const openEdit = (p: Post) => {
    setEditingPost(p);
    setDefaultDate(undefined);
    setDialogOpen(true);
  };

  const monthLabel = currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-background">
      <div className="flex flex-col lg:flex-row min-h-screen">
        {/* Sidebar */}
        <aside className="w-full lg:w-80 lg:min-h-screen border-b lg:border-b-0 lg:border-r bg-card p-5 space-y-5 shrink-0">
          <div>
            <h1 className="text-xl font-bold text-primary">Calendários e ZForces</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Calendário editorial colaborativo</p>
          </div>

          <Button onClick={() => openNew()} className="w-full" size="lg">
            <Plus className="h-4 w-4 mr-2" /> Nova postagem
          </Button>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Resumo do mês</h2>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.total}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Total</div>
              </div>
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.ideia}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Rascunho</div>
              </div>
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.agendado}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Agendado</div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Filtros</h2>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar..."
                className="pl-8"
              />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger><SelectValue placeholder="Tipo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {POST_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.value}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Legenda</h2>
            <div className="flex flex-wrap gap-1.5">
              {POST_TYPES.map((t) => (
                <span key={t.value} className="text-[10px] px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: `hsl(var(--${t.color}))` }}>
                  {t.value}
                </span>
              ))}
            </div>
          </div>

          <div className="text-[11px] text-muted-foreground pt-2 border-t">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-publicado mr-1.5 align-middle animate-pulse" />
            Atualizado {formatDistanceToNow(lastUpdate, { locale: ptBR, addSuffix: true })}
          </div>
        </aside>

        {/* Main */}
        <main className="flex-1 p-4 sm:p-6 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-lg font-semibold capitalize min-w-[180px] text-center">{monthLabel}</h2>
              <Button variant="outline" size="icon" onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())} className="ml-1">Hoje</Button>
            </div>
            <div className="flex items-center gap-1 bg-muted rounded-md p-1 self-start sm:self-auto">
              <Button
                variant={view === "calendar" ? "default" : "ghost"}
                size="sm"
                onClick={() => setView("calendar")}
                className="h-8"
              >
                <Calendar className="h-4 w-4 mr-1.5" /> Calendário
              </Button>
              <Button
                variant={view === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setView("list")}
                className="h-8"
              >
                <List className="h-4 w-4 mr-1.5" /> Lista
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
          ) : view === "calendar" ? (
            <CalendarView
              posts={monthPosts}
              currentMonth={currentMonth}
              onSelectPost={openEdit}
              onCreateAt={openNew}
            />
          ) : (
            <ListView posts={filtered} onSelectPost={openEdit} />
          )}
        </main>
      </div>

      <PostDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        post={editingPost}
        defaultDate={defaultDate}
      />
    </div>
  );
};

export default Index;
