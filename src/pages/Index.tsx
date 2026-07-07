import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, FileSpreadsheet, FilterX, List, LogOut, Mail, Menu, Package, PartyPopper, Plus, Printer, Search, Shield, Users, Users2 } from "lucide-react";
import { CommandPalette } from "@/components/CommandPalette";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePosts } from "@/hooks/use-posts";
import { useEvents } from "@/hooks/use-events";
import { usePresence } from "@/hooks/use-presence";
import { useReminders } from "@/hooks/use-reminders";
import { CalendarView } from "@/components/CalendarView";
import { WeekView } from "@/components/WeekView";
import { ListView } from "@/components/ListView";
import { EventsView } from "@/components/EventsView";
import { EquipmentView } from "@/components/EquipmentView";
import { EventEquipmentView } from "@/components/EventEquipmentView";
import { RecipientsView } from "@/components/RecipientsView";
import { OverdueCheckIn } from "@/components/OverdueCheckIn";
import { PostDialog } from "@/components/PostDialog";
import { EventDialog } from "@/components/EventDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ProfileBadge } from "@/components/ProfileBadge";
import { POST_TYPES, POST_STATUSES, type Post } from "@/lib/posts";
import { PLATFORMS } from "@/lib/platforms";
import type { EventItem } from "@/lib/events";
import { exportPostsCsv, printPosts } from "@/lib/export";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import { safeStorage } from "@/lib/safe-storage";

const REMINDER_MIN = 0;
const REMINDER_MAX = 72;
const REMINDER_STEP = 0.5;
const clampReminder = (v: number) =>
  Math.min(REMINDER_MAX, Math.max(REMINDER_MIN, Number.isFinite(v) ? v : 0));

type ViewMode = "calendar" | "week" | "list" | "events" | "equipment" | "event-equipment" | "recipients";
type ColorBy = "type" | "status";

const toLocalISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function startOfWeek(d: Date): Date {
  // Semana inicia no DOMINGO (getDay() === 0). Manter em sincronia com CalendarView/WeekView.
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - r.getDay());
  return r;
}

const Index = () => {
  const { posts, lastUpdate, loading } = usePosts();
  const { events } = useEvents();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date()));
  const [view, setView] = useState<ViewMode>("calendar");
  const [colorBy, setColorBy] = useState<ColorBy>("type");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCompleted, setFilterCompleted] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [reminderHours, setReminderHours] = useState<number>(() => {
    const raw = safeStorage.get("zforces:reminderHours");
    const v = Number(raw);
    return raw !== null && Number.isFinite(v) ? clampReminder(v) : 1;
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { profile, isAdmin, signOut } = useAuth();
  const userName = profile?.display_name?.trim() || "Visitante";

  const presence = usePresence(userName);
  useReminders(posts, reminderHours);

  useEffect(() => {
    safeStorage.set("zforces:reminderHours", String(reminderHours));
  }, [reminderHours]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return posts.filter((p) => {
      if (filterType !== "all" && p.type !== filterType) return false;
      if (filterStatus !== "all" && p.status !== filterStatus) return false;
      if (filterCompleted === "done" && !p.completed) return false;
      if (filterCompleted === "open" && p.completed) return false;
      if (q) {
        const hay = [p.title, p.campaign, p.caption, p.owner, p.type, p.status].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, filterType, filterStatus, filterCompleted, search]);

  const filtersActive = filterType !== "all" || filterStatus !== "all" || filterCompleted !== "all" || search.trim() !== "";
  const clearFilters = () => { setFilterType("all"); setFilterStatus("all"); setFilterCompleted("all"); setSearch(""); };

  const monthPosts = useMemo(() => {
    const prefix = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
    return filtered.filter((p) => p.date.startsWith(prefix));
  }, [filtered, currentMonth]);

  const gridPosts = useMemo(() => {
    const y = currentMonth.getFullYear();
    const m = currentMonth.getMonth();
    const firstDay = new Date(y, m, 1);
    const startOffset = firstDay.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const start = new Date(y, m, 1 - startOffset);
    const end = new Date(y, m, totalCells - startOffset);
    const s = toLocalISO(start);
    const e = toLocalISO(end);
    return filtered.filter((p) => p.date >= s && p.date <= e);
  }, [filtered, currentMonth]);

  const weekPosts = useMemo(() => {
    const start = weekStart;
    const end = new Date(weekStart);
    end.setDate(end.getDate() + 6);
    const s = toLocalISO(start);
    const e = toLocalISO(end);
    return filtered.filter((p) => p.date >= s && p.date <= e);
  }, [filtered, weekStart]);

  const metrics = useMemo(() => ({
    total: monthPosts.length,
    ideia: monthPosts.filter((p) => p.status === "Ideia" || p.status === "Roteiro").length,
    agendado: monthPosts.filter((p) => p.status === "Agendado").length,
    concluidos: monthPosts.filter((p) => p.completed).length,
  }), [monthPosts]);
  const concluidosPct = metrics.total > 0 ? Math.round((metrics.concluidos / metrics.total) * 100) : 0;

  const openNew = useCallback((date?: string) => {
    setEditingPost(null);
    setDefaultDate(date);
    setDialogOpen(true);
  }, []);
  const openEdit = (p: Post) => { setEditingPost(p); setDefaultDate(undefined); setDialogOpen(true); };

  // Atalhos de teclado: "n" nova postagem, "/" foca busca, Cmd/Ctrl+K abre paleta
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault(); setCmdOpen((v) => !v); return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.key === "n" || e.key === "N") { e.preventDefault(); openNew(); }
      else if (e.key === "/") {
        e.preventDefault();
        if (window.matchMedia("(max-width: 767px)").matches) {
          setMobileNavOpen(true);
          setTimeout(() => searchInputRef.current?.focus(), 150);
        } else {
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openNew]);


  const monthLabel = currentMonth.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  const weekLabel = (() => {
    const end = new Date(weekStart); end.setDate(end.getDate() + 6);
    const f = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
    return `${f(weekStart)} – ${f(end)}`;
  })();

  const goPrev = () => {
    if (view === "week") {
      const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d);
    } else {
      setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));
    }
  };
  const goNext = () => {
    if (view === "week") {
      const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d);
    } else {
      setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));
    }
  };
  const goToday = () => {
    setCurrentMonth(new Date());
    setWeekStart(startOfWeek(new Date()));
  };

  const handleExportCsv = () => {
    const base = view === "week" ? weekPosts : view === "list" ? filtered : monthPosts;
    const tag =
      view === "list"
        ? "lista_completa"
        : view === "week"
        ? `semana_${toLocalISO(weekStart)}`
        : `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, "0")}`;
    exportPostsCsv(base, `zforces_${tag}`);
  };

  const sidebarBody = (
    <>
      <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <img src={zforceWordmark.url} alt="ZForce" className="h-9 w-auto mb-1.5" />
              <p className="sr-only">Calendários e ZForces — Calendário editorial colaborativo</p>
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">Calendário editorial</p>
            </div>
            <ThemeToggle />
          </div>

          <ProfileBadge />


          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Button asChild variant="outline" size="sm" className="flex-1">
                <Link to="/usuarios"><Shield className="h-4 w-4 mr-1.5" /> Usuários</Link>
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={signOut} className="flex-1">
              <LogOut className="h-4 w-4 mr-1.5" /> Sair
            </Button>
          </div>

          <Button onClick={() => openNew()} className="w-full" size="lg">
            <Plus className="h-4 w-4 mr-2" /> Nova postagem
          </Button>

          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="w-full flex items-center gap-2 text-xs text-muted-foreground border rounded-md px-3 py-2 hover:bg-accent/50 hover:text-foreground transition-colors"
            aria-label="Abrir paleta de comandos (Ctrl+K)"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Buscar ou pular para…</span>
            <kbd className="ml-auto text-[10px] font-mono bg-muted border rounded px-1.5 py-0.5">Ctrl K</kbd>
          </button>


          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Resumo do mês</h2>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.total}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Total</div>
              </div>
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.ideia}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Ideia/Roteiro</div>
              </div>
              <div className="bg-accent/50 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-primary">{metrics.agendado}</div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Agendado</div>
              </div>
              <div className="bg-success/10 rounded-md p-2.5 text-center">
                <div className="text-xl font-bold text-success flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-4 w-4" /> {metrics.concluidos}
                </div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5">Concluídos ({concluidosPct}%)</div>
              </div>
            </div>
            {metrics.total > 0 && (
              <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={concluidosPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${concluidosPct}% concluídos`}>
                <div className="h-full bg-success transition-all" style={{ width: `${concluidosPct}%` }} />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> Online agora ({presence.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {presence.slice(0, 12).map((u) => (
                <span
                  key={u.key}
                  title={u.name}
                  className="h-7 w-7 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold flex items-center justify-center"
                >
                  {(u.name || "?").slice(0, 2).toUpperCase()}
                </span>
              ))}
              {presence.length === 0 && <span className="text-xs text-muted-foreground">Apenas você.</span>}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Filtros</h2>
              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 px-1.5 text-[11px]" aria-label="Limpar filtros">
                  <FilterX className="h-3 w-3 mr-1" /> Limpar
                </Button>
              )}
            </div>
            <div className="relative">
              <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input ref={searchInputRef} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar (atalho: /)" className="pl-8" aria-label="Buscar postagens" />
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger aria-label="Filtrar por tipo"><SelectValue placeholder="Tipo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {POST_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.value}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger aria-label="Filtrar por status"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                {POST_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.value}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterCompleted} onValueChange={setFilterCompleted}>
              <SelectTrigger aria-label="Filtrar por conclusão"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Concluídos e pendentes</SelectItem>
                <SelectItem value="open">Apenas pendentes</SelectItem>
                <SelectItem value="done">Apenas concluídos</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Aparência</h2>
            <Select value={colorBy} onValueChange={(v) => setColorBy(v as ColorBy)}>
              <SelectTrigger aria-label="Colorir por"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="type">Colorir por tipo</SelectItem>
                <SelectItem value="status">Colorir por status</SelectItem>
              </SelectContent>
            </Select>

            {colorBy === "type" && (
              <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por tipo">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Tipo</div>
                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                  {POST_TYPES.map((t) => (
                    <div key={t.value} className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: `hsl(var(--${t.color}))` }}
                        aria-hidden="true"
                      />
                      <span className="text-xs text-foreground truncate">{t.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por status">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Status (bolinha no calendário)</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                {POST_STATUSES.map((s) => (
                  <div key={s.value} className="flex items-center gap-1.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-background"
                      style={{ backgroundColor: `hsl(var(--${s.color}))` }}
                      aria-hidden="true"
                    />
                    <span className="text-xs text-foreground truncate">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-muted/60 rounded-md p-2.5 space-y-1.5" aria-label="Legenda de cores por plataforma">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground font-semibold">Legenda · Onde vai ser postado</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                {PLATFORMS.map((p) => {
                  const Icon = p.icon;
                  return (
                    <div key={p.value} className="flex items-center gap-1.5">
                      <span
                        className="h-4 w-4 rounded-sm shrink-0 flex items-center justify-center text-white"
                        style={{ backgroundColor: p.color }}
                        aria-hidden="true"
                      >
                        <Icon className="h-3 w-3" />
                      </span>
                      <span className="text-xs text-foreground truncate">{p.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">Lembretes</h2>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={REMINDER_MIN}
                max={REMINDER_MAX}
                step={REMINDER_STEP}
                value={reminderHours}
                onChange={(e) => setReminderHours(clampReminder(Number(e.target.value)))}
                aria-label={`Horas antes do lembrete (entre ${REMINDER_MIN} e ${REMINDER_MAX})`}
                aria-invalid={reminderHours < REMINDER_MIN || reminderHours > REMINDER_MAX}
                className="w-20"
              />
              <span className="text-xs text-muted-foreground">horas antes (status Agendado) · máx {REMINDER_MAX}h</span>
            </div>
          </div>

          <div className="text-[11px] text-muted-foreground pt-2 border-t">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-status-publicado mr-1.5 align-middle animate-pulse" />
            Atualizado {formatDistanceToNow(lastUpdate, { locale: ptBR, addSuffix: true })}
          </div>
    </>
  );

  return (
    <>
    <div className="min-h-dvh bg-background flex flex-col md:flex-row">
      {/* Top bar — visible on phones only */}
      <header className="md:hidden sticky top-0 z-30 bg-card border-b px-3 py-2 flex items-center gap-2 no-print">
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Abrir menu lateral">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[88vw] max-w-sm p-0 overflow-y-auto">
            <div className="p-5 space-y-5">{sidebarBody}</div>
          </SheetContent>
        </Sheet>
        <img src={zforceWordmark.url} alt="ZForce" className="h-7 w-auto" />
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setCmdOpen(true)} aria-label="Abrir busca rápida">
            <Search className="h-5 w-5" />
          </Button>
          <Button size="sm" onClick={() => openNew()} aria-label="Nova postagem">
            <Plus className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Nova</span>
          </Button>
        </div>
      </header>

      <aside className="hidden md:flex flex-col w-72 lg:w-80 border-r bg-card p-4 lg:p-5 space-y-5 shrink-0 no-print overflow-y-auto sticky top-0 max-h-dvh">
        {sidebarBody}
      </aside>

      <main className="flex-1 p-3 sm:p-4 md:p-6 min-w-0" id="print-area">
          <h1 className="sr-only">Calendários e ZForces — Calendário editorial colaborativo</h1>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 no-print">
            <div className="flex items-center gap-2">
              {(view === "calendar" || view === "week") ? (
                <>
                  <Button variant="outline" size="icon" aria-label="Anterior" onClick={goPrev}><ChevronLeft className="h-4 w-4" /></Button>
                  <h2 className="text-lg font-semibold capitalize min-w-[180px] text-center">
                    {view === "week" ? weekLabel : monthLabel}
                  </h2>
                  <Button variant="outline" size="icon" aria-label="Próximo" onClick={goNext}><ChevronRight className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={goToday} className="ml-1">Hoje</Button>
                </>
              ) : (
                <h2 className="text-lg font-semibold capitalize min-w-[180px]">
                  {view === "list" && "Todas as postagens"}
                  {view === "events" && "Eventos"}
                  {view === "equipment" && "Equipamentos ZForce"}
                  {view === "event-equipment" && "Equipes & Equipamentos"}
                  {view === "recipients" && "E-mails de notificação"}
                </h2>
              )}
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap w-full sm:w-auto">
              <div className="flex items-center gap-1 bg-muted rounded-md p-1 overflow-x-auto max-w-full">
                <Button variant={view === "calendar" ? "default" : "ghost"} size="sm" onClick={() => setView("calendar")} className="h-8 shrink-0" aria-label="Visualização mensal">
                  <Calendar className="h-4 w-4 mr-1.5" /> Mês
                </Button>
                <Button variant={view === "week" ? "default" : "ghost"} size="sm" onClick={() => setView("week")} className="h-8 shrink-0" aria-label="Visualização semanal">
                  <CalendarDays className="h-4 w-4 mr-1.5" /> Semana
                </Button>
                <Button variant={view === "list" ? "default" : "ghost"} size="sm" onClick={() => setView("list")} className="h-8 shrink-0" aria-label="Visualização em lista">
                  <List className="h-4 w-4 mr-1.5" /> Lista
                </Button>
                <Button variant={view === "events" ? "default" : "ghost"} size="sm" onClick={() => setView("events")} className="h-8 shrink-0" aria-label="Eventos">
                  <PartyPopper className="h-4 w-4 mr-1.5" /> Eventos
                </Button>
                <Button variant={view === "equipment" ? "default" : "ghost"} size="sm" onClick={() => setView("equipment")} className="h-8 shrink-0" aria-label="Equipamentos ZForce">
                  <Package className="h-4 w-4 mr-1.5" /> Equipamentos ZForce
                </Button>
                <Button variant={view === "event-equipment" ? "default" : "ghost"} size="sm" onClick={() => setView("event-equipment")} className="h-8 shrink-0" aria-label="Equipamentos ZForce por evento">
                  <Users2 className="h-4 w-4 mr-1.5" /> Equip. Eventos
                </Button>
                <Button variant={view === "recipients" ? "default" : "ghost"} size="sm" onClick={() => setView("recipients")} className="h-8 shrink-0" aria-label="E-mails de notificação">
                  <Mail className="h-4 w-4 mr-1.5" /> E-mails
                </Button>
              </div>
              {(view === "calendar" || view === "week" || view === "list") && (
                <>
                  <Button variant="outline" size="sm" onClick={handleExportCsv} aria-label="Exportar CSV">
                    <FileSpreadsheet className="h-4 w-4 mr-1.5" /> CSV
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => printPosts()} aria-label="Exportar PDF / Imprimir">
                    <Printer className="h-4 w-4 mr-1.5" /> PDF
                  </Button>
                </>
              )}
            </div>
          </div>

          {(view === "calendar" || view === "week" || view === "list") && (
            <OverdueCheckIn posts={posts} userName={userName} onOpenPost={openEdit} />
          )}

          {loading ? (
            <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
          ) : view === "calendar" ? (
            <CalendarView posts={gridPosts} currentMonth={currentMonth} colorBy={colorBy} onSelectPost={openEdit} onCreateAt={openNew} onNavigateMonth={setCurrentMonth} />
          ) : view === "week" ? (
            <WeekView posts={weekPosts} weekStart={weekStart} colorBy={colorBy} onSelectPost={openEdit} onCreateAt={openNew} />
          ) : view === "events" ? (
            <EventsView
              events={events}
              onSelectEvent={(ev) => { setEditingEvent(ev); setEventDialogOpen(true); }}
              onCreate={() => { setEditingEvent(null); setEventDialogOpen(true); }}
            />
          ) : view === "equipment" ? (
            <EquipmentView />
          ) : view === "event-equipment" ? (
            <EventEquipmentView events={events} />
          ) : view === "recipients" ? (
            <RecipientsView />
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
        defaultUserName={userName}
      />
      <EventDialog
        open={eventDialogOpen}
        onOpenChange={setEventDialogOpen}
        event={editingEvent}
        defaultUserName={userName}
      />
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        posts={posts}
        events={events}
        isAdmin={isAdmin}
        onNewPost={() => openNew()}
        onNewEvent={() => { setEditingEvent(null); setEventDialogOpen(true); }}
        onOpenPost={openEdit}
        onOpenEvent={(ev) => { setEditingEvent(ev); setEventDialogOpen(true); }}
        onChangeView={(v) => setView(v)}
        onGoToday={goToday}
        onExportCsv={handleExportCsv}
        onPrint={() => printPosts()}
        onSignOut={signOut}
      />
    </>
  );
};

export default Index;
