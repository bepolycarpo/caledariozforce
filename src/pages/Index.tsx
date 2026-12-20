import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Home,
  Menu,
  MessageCircle,
  MoreVertical,
  PanelLeftClose,
  Plus,
  Printer,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { useAuth } from "@/hooks/use-auth";
import { usePosts } from "@/hooks/use-posts";
import { useEvents } from "@/hooks/use-events";
import { useDailyItems } from "@/hooks/use-daily-items";
import { usePresence } from "@/hooks/use-presence";
import { useReminders } from "@/hooks/use-reminders";
import { usePostFiltering } from "@/hooks/use-post-filtering";
import { useCalendarNavigation } from "@/hooks/use-calendar-navigation";
import { useNotifications } from "@/hooks/use-notifications";
import { useChat } from "@/hooks/use-chat";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useActiveModal } from "@/hooks/use-active-modal";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";

import { AppHeader } from "@/components/AppHeader";
import { FilterChips } from "@/components/FilterChips";
import { NotificationBell } from "@/components/NotificationBell";
import { EnableNotificationsButton } from "@/components/EnableNotificationsButton";
import { LayoutSidebar as Sidebar, type ColorBy } from "@/components/LayoutSidebar";
import { SidebarRail } from "@/components/SidebarRail";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { ViewSelector, type ViewMode } from "@/components/ViewSelector";
import { OnboardingTip } from "@/components/OnboardingTip";
import { MissionsHomeBanner } from "@/components/rpg/MissionsHomeBanner";
import { TodayCommandCenter } from "@/components/TodayCommandCenter";
import { OverdueCheckIn } from "@/components/OverdueCheckIn";
import { CalendarSkeleton, ListSkeleton } from "@/components/LoadingSkeletons";
import { ViewSkeleton } from "@/components/ViewSkeleton";
import { DialogContainer } from "@/components/DialogContainer";

// Views usadas com muita frequência ficam no bundle inicial
// para trocas instantâneas de calendário ↔ semana ↔ lista.
import { CalendarView } from "@/components/CalendarView";
import { WeekView } from "@/components/WeekView";
import { ListView } from "@/components/ListView";

// Views pesadas e menos acessadas são carregadas sob demanda.
const EventsView = lazy(() => import("@/components/EventsView").then(m => ({ default: m.EventsView })));
const EquipmentView = lazy(() => import("@/components/EquipmentView").then(m => ({ default: m.EquipmentView })));
const EventEquipmentView = lazy(() => import("@/components/EventEquipmentView").then(m => ({ default: m.EventEquipmentView })));
const RecipientsView = lazy(() => import("@/components/RecipientsView").then(m => ({ default: m.RecipientsView })));
const ContactsView = lazy(() => import("@/components/ContactsView").then(m => ({ default: m.ContactsView })));
const LinksView = lazy(() => import("@/components/LinksView").then(m => ({ default: m.LinksView })));
const DailyView = lazy(() => import("@/components/DailyView").then(m => ({ default: m.DailyView })));
const IdeasView = lazy(() => import("@/components/ideas/IdeasView").then(m => ({ default: m.IdeasView })));
const BottlenecksView = lazy(() => import("@/components/BottlenecksView").then(m => ({ default: m.BottlenecksView })));
const ScriptsView = lazy(() => import("@/components/scripts/ScriptsView").then(m => ({ default: m.ScriptsView })));

const MissionAlertDialog = lazy(() => import("@/components/rpg/MissionAlertDialog").then(m => ({ default: m.MissionAlertDialog })));

import type { CreateNewKind } from "@/components/CreateNewMenu";
import { MobileBottomNav } from "@/components/MobileBottomNav";

import { type Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";
import type { DailyItem } from "@/lib/daily";
import { exportPostsCsv, printPosts } from "@/lib/export";
import { safeStorage } from "@/lib/safe-storage";
import { STORAGE_KEYS, APP_EVENTS, dispatchAppEvent } from "@/lib/app-keys";
import { BrandLogo } from "@/components/BrandLogo";

// ============================================================
// Constants & helpers
// ============================================================

const REMINDER_MIN = 0;
const REMINDER_MAX = 72;
const REMINDER_STEP = 0.5;

const clampReminder = (v: number) =>
  Math.min(REMINDER_MAX, Math.max(REMINDER_MIN, Number.isFinite(v) ? v : 0));

type ViewHeader = { title: string; subtitle: string };

function getViewHeader(view: ViewMode, monthLabel: string, weekLabel: string): ViewHeader {
  switch (view) {
    // O período (mês/semana) aparece uma vez só, no navegador de datas abaixo.
    case "calendar":        return { title: "Calendário do mês",         subtitle: "Agenda"       };
    case "week":            return { title: "Calendário da semana",      subtitle: "Agenda"       };
    case "list":            return { title: "Todas as postagens",        subtitle: "Lista"        };
    case "events":          return { title: "Eventos",                   subtitle: "Eventos"      };
    case "equipment":       return { title: "Equipamentos ZFORCE",       subtitle: "Equipamentos" };
    case "event-equipment": return { title: "Equipes & Equipamentos",    subtitle: "Equipes"      };
    case "recipients":      return { title: "E-mails de notificação",    subtitle: "Destinatários"};
    case "contacts":        return { title: "Contatos ZFORCE",           subtitle: "Contatos"     };
    case "links":           return { title: "Links importantes",         subtitle: "Links"        };
    case "daily":           return { title: "Dia a Dia ZFORCE",          subtitle: "Dia a dia"    };
    case "ideas":           return { title: "Central de Ideias",         subtitle: "Ideias"       };
    case "scripts":         return { title: "Roteiros",                  subtitle: "Roteiros"     };
    case "bottlenecks":     return { title: "Gargalos de produção",      subtitle: "Fluxo"        };
    default:                return { title: "",                          subtitle: "Painel"       };
  }
}

const isPostViewMode = (view: ViewMode) =>
  view === "calendar" || view === "week" || view === "list";

// ============================================================
// Main view renderer — agrupa contextos para reduzir prop drilling
// ============================================================

interface MainViewData {
  posts: Post[];
  lastUpdate: Date;
  events: EventItem[];
  dailyItems: DailyItem[];
  gridPosts: Post[];
  weekPosts: Post[];
  filtered: Post[];
  currentMonth: Date;
  weekStart: Date;
  colorBy: ColorBy;
  userName: string;
}

interface MainViewHandlers {
  onNavigateMonth: (d: Date) => void;
  onSelectPost: (p: Post) => void;
  onEditPost: (p: Post) => void;
  onSelectEvent: (ev: EventItem) => void;
  onSelectDaily: (it: DailyItem) => void;
  onCreatePostAt: (date?: string) => void;
  onCreateEvent: () => void;
}

interface MainViewProps {
  view: ViewMode;
  loading: boolean;
  data: MainViewData;
  handlers: MainViewHandlers;
}

function renderMainView({ view, loading, data, handlers }: MainViewProps) {
  const isPostView = isPostViewMode(view);

  if (loading && isPostView) {
    return view === "list" ? <ListSkeleton /> : <CalendarSkeleton />;
  }

  switch (view) {
    case "calendar":
      return (
        <CalendarView
          posts={data.gridPosts}
          events={data.events}
          dailyItems={data.dailyItems}
          currentMonth={data.currentMonth}
          colorBy={data.colorBy}
          onSelectPost={handlers.onSelectPost}
          onEditPost={handlers.onEditPost}
          onSelectEvent={handlers.onSelectEvent}
          onSelectDaily={handlers.onSelectDaily}
          onCreateAt={handlers.onCreatePostAt}
          onNavigateMonth={handlers.onNavigateMonth}
        />
      );
    case "week":
      return (
        <WeekView
          posts={data.weekPosts}
          events={data.events}
          dailyItems={data.dailyItems}
          weekStart={data.weekStart}
          colorBy={data.colorBy}
          onSelectPost={handlers.onSelectPost}
          onSelectEvent={handlers.onSelectEvent}
          onSelectDaily={handlers.onSelectDaily}
          onCreateAt={handlers.onCreatePostAt}
        />
      );
    case "list":
      return <ListView posts={data.filtered} onSelectPost={handlers.onSelectPost} />;
    case "events":
      return (
        <EventsView
          events={data.events}
          onSelectEvent={handlers.onSelectEvent}
          onCreate={handlers.onCreateEvent}
        />
      );
    case "equipment":       return <EquipmentView />;
    case "event-equipment": return <EventEquipmentView events={data.events} />;
    case "recipients":      return <RecipientsView />;
    case "daily":           return <DailyView defaultUserName={data.userName} />;
    case "contacts":        return <ContactsView defaultUserName={data.userName} />;
    case "links":           return <LinksView />;
    case "ideas":           return <IdeasView onOpenPost={handlers.onEditPost} />;
    case "scripts":         return <ScriptsView />;
    case "bottlenecks":
      return <BottlenecksView posts={data.posts} lastUpdate={data.lastUpdate} onOpenPost={handlers.onEditPost} />;
    default:                return null;
  }
}

// ============================================================
// Index page
// ============================================================

const Index = () => {
  // Data hooks
  const { posts, lastUpdate, loading } = usePosts();
  const { events } = useEvents();
  const { items: dailyItems } = useDailyItems();

  // View + calendar navigation
  const [view, setView] = useState<ViewMode>("calendar");
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    return safeStorage.get(STORAGE_KEYS.sidebarCollapsed) === "1";
  });
  useEffect(() => {
    safeStorage.set(STORAGE_KEYS.sidebarCollapsed, sidebarCollapsed ? "1" : "0");
  }, [sidebarCollapsed]);

  const nav = useCalendarNavigation(view === "week" ? "week" : "month");
  const {
    currentMonth, weekStart, setCurrentMonth,
    goPrev, goNext, goToday,
    monthLabel, weekLabel, monthTag, weekTag,
  } = nav;

  // Home button: sempre volta ao calendário do mês atual
  useEffect(() => {
    const handler = () => {
      setView("calendar");
      goToday();
    };
    window.addEventListener(APP_EVENTS.goHome, handler);
    return () => window.removeEventListener(APP_EVENTS.goHome, handler);
  }, [goToday]);

  // UI state
  const [colorBy, setColorBy] = useState<ColorBy>("type");
  const [reminderHours, setReminderHours] = useState<number>(() => {
    const raw = safeStorage.get(STORAGE_KEYS.reminderHours);
    const v = Number(raw);
    return raw !== null && Number.isFinite(v) ? clampReminder(v) : 1;
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Estado unificado dos modais (substitui múltiplos useState de dialogs)
  const modalCtl = useActiveModal();
  const { modal, isOpen: anyModalOpen, isOpenRef: anyModalOpenRef, open: openModal, close: closeModal, onOpenChangeFor } = modalCtl;

  // Refs / auth / derived hooks
  const desktopSearchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const { profile, isAdmin, signOut } = useAuth();
  const userName = profile?.display_name?.trim() || "Visitante";

  const presence = usePresence(userName);
  const notifications = useNotifications();
  const { totalUnread: chatUnread } = useChat();
  useReminders(posts, reminderHours);

  useEffect(() => {
    safeStorage.set(STORAGE_KEYS.reminderHours, String(reminderHours));
  }, [reminderHours]);

  const filtering = usePostFiltering(posts, currentMonth, weekStart);
  const { filtered, monthPosts, gridPosts, weekPosts, metrics } = filtering;

  // ==========================================================
  // Modal handlers (baseados no activeModal)
  // ==========================================================
  const openNew = useCallback((date?: string) => {
    openModal({ type: "post", post: null, defaultDate: date });
  }, [openModal]);

  const openEdit = useCallback((p: Post) => {
    if (p.podcast_id) {
      openModal({ type: "podcast", podcastId: p.podcast_id, defaultDate: undefined });
      return;
    }
    openModal({ type: "post", post: p, defaultDate: undefined });
  }, [openModal]);

  const openPreview = useCallback((p: Post) => {
    if (p.podcast_id) {
      openModal({ type: "podcast", podcastId: p.podcast_id, defaultDate: undefined });
      return;
    }
    openModal({ type: "preview", post: p });
  }, [openModal]);

  const handlePreviewEdit = useCallback((p: Post) => {
    openModal({ type: "post", post: p, defaultDate: undefined });
  }, [openModal]);

  const openNewPodcast = useCallback(() => {
    openModal({ type: "podcast", podcastId: null, defaultDate: undefined });
  }, [openModal]);

  const openEvent = useCallback((ev: EventItem) => {
    openModal({ type: "event", event: ev });
  }, [openModal]);

  const openNewEvent = useCallback(() => {
    openModal({ type: "event", event: null });
  }, [openModal]);

  const openDaily = useCallback((it: DailyItem) => {
    openModal({ type: "daily", item: it, defaultKind: it.kind });
  }, [openModal]);

  const openCmd = useCallback(() => openModal({ type: "cmd" }), [openModal]);
  const togglePalette = useCallback(() => {
    if (modal?.type === "cmd") closeModal();
    else openModal({ type: "cmd" });
  }, [modal, openModal, closeModal]);

  const openChat = useCallback((initialName: string | null = null) => {
    openModal({ type: "chat", initialName });
    setMobileNavOpen(false);
  }, [openModal]);

  const handleChatInitialConsumed = useCallback(() => {
    if (modal?.type === "chat" && modal.initialName) {
      openModal({ type: "chat", initialName: null });
    }
  }, [modal, openModal]);

  const handleCreateNew = useCallback((kind: CreateNewKind) => {
    switch (kind) {
      case "post":     openNew(); break;
      case "podcast":  openNewPodcast(); break;
      case "event":    openNewEvent(); break;
      case "daily":    openModal({ type: "daily", item: null, defaultKind: "production" }); break;
      case "contact":  openModal({ type: "contact" }); break;
      case "link":     openModal({ type: "link" }); break;
    }
    setMobileNavOpen(false);
  }, [openNew, openNewPodcast, openNewEvent, openModal]);

  // ==========================================================
  // Any overlay open? (modal OR mobile sheet)
  // ==========================================================
  const anyOverlayOpen = anyModalOpen || mobileNavOpen;
  const anyOverlayOpenRef = useRef(anyOverlayOpen);
  anyOverlayOpenRef.current = anyOverlayOpen;

  const isDesktopRef = useRef(isDesktop);
  useEffect(() => { isDesktopRef.current = isDesktop; }, [isDesktop]);

  // ==========================================================
  // Keyboard shortcuts (extraídos para hook dedicado)
  // ==========================================================
  useKeyboardShortcuts({
    anyDialogOpenRef: anyOverlayOpenRef,
    isDesktopRef,
    onTogglePalette: togglePalette,
    onNewPost: openNew,
    onFocusDesktopSearch: useCallback(() => desktopSearchRef.current?.focus(), []),
    onOpenMobileSidebar: useCallback(() => setMobileNavOpen(true), []),
  });
  // isOpenRef não muda de referência — silencia o linter mantendo dep implícita.
  void anyModalOpenRef;

  // ==========================================================
  // Derived UI helpers
  // ==========================================================
  const isPostView = isPostViewMode(view);
  const viewHeader = useMemo(
    () => getViewHeader(view, monthLabel, weekLabel),
    [view, monthLabel, weekLabel],
  );

  const handleExportCsv = useCallback(() => {
    if (!isPostView) return;
    const base = view === "week" ? weekPosts : view === "list" ? filtered : monthPosts;
    const tag = view === "list" ? "lista_completa" : view === "week" ? weekTag : monthTag;
    exportPostsCsv(base, `zforces_${tag}`);
  }, [isPostView, view, weekPosts, filtered, monthPosts, weekTag, monthTag]);

  const handlePrint = useCallback(() => {
    if (!isPostView) return;
    printPosts();
  }, [isPostView]);

  const renderSidebar = (ref: React.Ref<HTMLInputElement>) => (
    <Sidebar
      ref={ref}
      isAdmin={isAdmin}
      onSignOut={signOut}
      onCreateNew={handleCreateNew}
      onOpenInstagram={() => openModal({ type: "instagram" })}
      onOpenInstall={() => openModal({ type: "install" })}
      onOpenCommandPalette={openCmd}
      onOpenChat={() => openChat(null)}
      onOpenChatWith={(name) => openChat(name)}
      chatUnread={chatUnread}
      metrics={metrics}
      presence={presence}
      filtersActive={filtering.filtersActive}
      onClearFilters={filtering.clearFilters}
      search={filtering.search}
      onSearchChange={filtering.setSearch}
      filterType={filtering.filterType}
      onFilterTypeChange={filtering.setFilterType}
      filterStatus={filtering.filterStatus}
      onFilterStatusChange={filtering.setFilterStatus}
      filterCompleted={filtering.filterCompleted}
      onFilterCompletedChange={filtering.setFilterCompleted}
      colorBy={colorBy}
      onColorByChange={setColorBy}
      reminderHours={reminderHours}
      reminderMin={REMINDER_MIN}
      reminderMax={REMINDER_MAX}
      reminderStep={REMINDER_STEP}
      onReminderChange={setReminderHours}
      lastUpdate={lastUpdate}
    />
  );

  const chipsBase = view === "week" ? weekPosts : view === "list" ? filtered : monthPosts;

  // Auto-focus na busca ao abrir o Sheet mobile (substitui o loop RAF antigo).
  const handleMobileSheetAutoFocus = useCallback((e: Event) => {
    e.preventDefault();
    // Delay mínimo pra garantir que o input do sidebar já montou no portal do Sheet.
    requestAnimationFrame(() => mobileSearchRef.current?.focus());
  }, []);

  return (
    <>
      <Suspense fallback={null}><MissionAlertDialog /></Suspense>
      <div className="min-h-dvh bg-background flex flex-col md:flex-row">
        {/* ================= Mobile top bar ================= */}
        {!isDesktop && (
          <header
            className="md:hidden sticky top-0 z-30 bg-card border-b px-3 py-2 flex items-center gap-2 no-print"
            style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top, 0px))" }}
          >
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Abrir menu lateral">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-[88vw] max-w-sm p-0 overflow-y-auto"
                onOpenAutoFocus={handleMobileSheetAutoFocus}
              >
                <div className="p-5 space-y-5">{renderSidebar(mobileSearchRef)}</div>
              </SheetContent>
            </Sheet>
            <BrandLogo className="h-8 w-auto" />
            <div className="ml-auto flex items-center gap-0.5">
              <Link
                to="/"
                onClick={() => dispatchAppEvent(APP_EVENTS.goHome)}
                className="inline-flex items-center justify-center h-9 w-9 rounded-md hover:bg-accent/50"
                aria-label="Ir para a página inicial (calendário do mês)"
                title="Página inicial"
              >
                <Home className="h-5 w-5" />
              </Link>
              <EnableNotificationsButton compact />
              <NotificationBell onOpenPost={openEdit} shared={notifications} />
              <Button variant="ghost" size="icon" onClick={() => openChat(null)} aria-label="Abrir mensagens" className="relative">
                <MessageCircle className="h-5 w-5" />
                {chatUnread > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full text-[9px] pointer-events-none">
                    {chatUnread > 9 ? "9+" : chatUnread}
                  </Badge>
                )}
              </Button>
              <Button variant="ghost" size="icon" onClick={openCmd} aria-label="Abrir busca rápida">
                <Search className="h-5 w-5" />
              </Button>
              <Button size="icon" onClick={() => openNew()} aria-label="Nova postagem" className="rounded-full h-9 w-9 ml-1">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </header>
        )}

        {/* ================= Desktop sidebar ================= */}
        {isDesktop && (
          <aside
            className={`hidden md:flex flex-col border-r border-border/70 bg-sidebar/80 backdrop-blur-xl shrink-0 no-print overflow-y-auto sticky top-0 max-h-dvh shadow-[inset_-1px_0_0_0_hsl(var(--border)/0.4)] transition-[width] duration-200 ease-out ${
              sidebarCollapsed ? "w-16" : "w-72 lg:w-[19rem] p-5 lg:p-6 space-y-6"
            }`}
          >
            {sidebarCollapsed ? (
              <SidebarRail
                isAdmin={isAdmin}
                onExpand={() => setSidebarCollapsed(false)}
                onSignOut={signOut}
                onCreateNew={() => openNew()}
                onOpenChat={() => openChat(null)}
                onOpenInstagram={() => openModal({ type: "instagram" })}
                onOpenCommandPalette={openCmd}
                chatUnread={chatUnread}
              />
            ) : (
              <>
                <div className="flex justify-end -mb-2">
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => setSidebarCollapsed(true)}
                          aria-label="Recolher menu lateral"
                          className="h-8 w-8 rounded-md flex items-center justify-center hover:bg-accent/60 transition-colors focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <PanelLeftClose className="h-4 w-4" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">Recolher menu</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                {renderSidebar(desktopSearchRef)}
              </>
            )}
          </aside>
        )}

        {/* ================= Main content ================= */}
        <main
          className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 pb-28 md:pb-8 min-w-0 w-full"
          id="print-area"
        >
          <h1 className="sr-only">Agenda ZFORCE — Calendário editorial colaborativo</h1>

          <AppHeader
            title={viewHeader.title}
            subtitle={viewHeader.subtitle}
            onOpenCommandPalette={openCmd}
            onOpenPost={openEdit}
            notifications={notifications}
            helpTopicId={view === "daily" ? "daily-view" : view === "events" ? "events" : view === "equipment" ? "equipment" : view === "contacts" ? "contacts" : view === "links" ? "links" : "agenda"}
          />

          <div className="flex flex-col gap-4 mb-6 no-print">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {(view === "calendar" || view === "week") ? (
                  <>
                    <Button variant="outline" size="icon" aria-label="Anterior" onClick={goPrev} className="rounded-full h-9 w-9">
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="font-display text-2xl md:text-[1.75rem] font-bold first-letter:uppercase min-w-[200px] text-center tracking-tight">
                      {view === "week" ? weekLabel : monthLabel}
                    </h2>
                    <Button variant="outline" size="icon" aria-label="Próximo" onClick={goNext} className="rounded-full h-9 w-9">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToday} className="ml-1 rounded-full h-9">Hoje</Button>
                  </>
                ) : null}
              </div>

              {isPostView && (
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleExportCsv} aria-label="Exportar CSV">
                      <FileSpreadsheet className="h-4 w-4 mr-1.5" /> CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={handlePrint} aria-label="Exportar PDF / Imprimir">
                      <Printer className="h-4 w-4 mr-1.5" /> PDF
                    </Button>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="icon" className="sm:hidden h-9 w-9 shrink-0" aria-label="Mais ações">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={handleExportCsv}>
                        <FileSpreadsheet className="h-4 w-4 mr-2" /> Exportar CSV
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handlePrint}>
                        <Printer className="h-4 w-4 mr-2" /> Exportar PDF
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>

            <div className="w-full" data-help-id="agenda-view-selector">
              <ViewSelector view={view} onChange={setView} />
            </div>
          </div>

          {isPostView && (
            <>
              <div className="mb-4">
                <FilterChips
                  posts={chipsBase}
                  filterStatus={filtering.filterStatus}
                  onFilterStatusChange={filtering.setFilterStatus}
                  filterCompleted={filtering.filterCompleted}
                  onFilterCompletedChange={filtering.setFilterCompleted}
                />
              </div>

              <OverdueCheckIn posts={posts} userName={userName} onOpenPost={openEdit} />

              <div className="mb-4 space-y-3" data-help-id="agenda-today-center">
                <TodayCommandCenter
                  posts={posts}
                  events={events}
                  dailyItems={dailyItems}
                  onOpenToday={() => {
                    filtering.clearFilters();
                    filtering.setFilterCompleted("open");
                    setView("week");
                    goToday();
                  }}
                  onOpenOverdue={() => {
                    filtering.clearFilters();
                    filtering.setFilterCompleted("open");
                    setView("list");
                  }}
                  onOpenEditing={() => {
                    filtering.clearFilters();
                    filtering.setFilterStatus("Editando");
                    setView("list");
                  }}
                  onOpenAwaitingReview={() => {
                    filtering.clearFilters();
                    filtering.setFilterStatus("Edição finalizada");
                    setView("list");
                  }}
                  onOpenUpcomingEvents={() => setView("events")}
                  onOpenPendingDaily={() => setView("daily")}
                />
                <OnboardingTip />
                <MissionsHomeBanner />
              </div>
            </>
          )}

          <Suspense fallback={<ViewSkeleton variant="generic" />}>
            {renderMainView({
              view,
              loading,
              data: {
                posts,
                lastUpdate,
                events,
                dailyItems,
                gridPosts,
                weekPosts,
                filtered,
                currentMonth,
                weekStart,
                colorBy,
                userName,
              },
              handlers: {
                onNavigateMonth: setCurrentMonth,
                onSelectPost: openPreview,
                onEditPost: openEdit,
                onSelectEvent: openEvent,
                onSelectDaily: openDaily,
                onCreatePostAt: openNew,
                onCreateEvent: openNewEvent,
              },
            })}
          </Suspense>
        </main>
      </div>

      {/* Mobile bottom navigation (substitui o FAB solto) */}
      <MobileBottomNav
        view={view}
        onChangeView={setView}
        onGoToday={goToday}
        onOpenMenu={() => setMobileNavOpen(true)}
        onCreateNew={handleCreateNew}
      />

      {/* ================= Dialogs & overlays (lazy, montados sob demanda) ================= */}
      <DialogContainer
        modal={modal}
        onOpenChangeFor={onOpenChangeFor}
        close={closeModal}
        userName={userName}
        posts={posts}
        events={events}
        isAdmin={isAdmin}
        presence={presence}
        onNewPost={() => openNew()}
        onNewEvent={openNewEvent}
        onOpenPost={openEdit}
        onOpenEvent={openEvent}
        onChangeView={(v) => setView(v)}
        onGoToday={goToday}
        onExportCsv={handleExportCsv}
        onPrint={handlePrint}
        onSignOut={signOut}
        onPreviewEdit={handlePreviewEdit}
        onChatInitialConsumed={handleChatInitialConsumed}
      />
    </>
  );
};

export default Index;
