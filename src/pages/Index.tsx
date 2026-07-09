import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Menu, MoreVertical, Plus, Printer, Search } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CommandPalette } from "@/components/CommandPalette";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { usePosts } from "@/hooks/use-posts";
import { useEvents } from "@/hooks/use-events";
import { useDailyItems } from "@/hooks/use-daily-items";
import { usePresence } from "@/hooks/use-presence";

import { useReminders } from "@/hooks/use-reminders";
import { usePostFiltering } from "@/hooks/use-post-filtering";
import { useCalendarNavigation } from "@/hooks/use-calendar-navigation";
import { CalendarView } from "@/components/CalendarView";
import { OnboardingTip } from "@/components/OnboardingTip";
import { TodaySummary } from "@/components/TodaySummary";

import { WeekView } from "@/components/WeekView";
import { ListView } from "@/components/ListView";
import { EventsView } from "@/components/EventsView";
import { EquipmentView } from "@/components/EquipmentView";
import { EventEquipmentView } from "@/components/EventEquipmentView";
import { RecipientsView } from "@/components/RecipientsView";
import { ContactsView } from "@/components/ContactsView";
import { LinksView } from "@/components/LinksView";
import { DailyView } from "@/components/DailyView";
import { ZNewsView } from "@/components/ZNewsView";
import { OverdueCheckIn } from "@/components/OverdueCheckIn";
import { PostDialog } from "@/components/PostDialog";
import { PodcastDialog } from "@/components/PodcastDialog";
import { Mic } from "lucide-react";
import { EventDialog } from "@/components/EventDialog";
import { DailyItemDialog } from "@/components/DailyItemDialog";
import { ContactDialog } from "@/components/ContactDialog";
import { InstagramDialog } from "@/components/InstagramDialog";
import { InstallDialog } from "@/components/InstallDialog";
import { AppHeader } from "@/components/AppHeader";
import { FilterChips } from "@/components/FilterChips";
import { NotificationBell } from "@/components/NotificationBell";
import { useNotifications } from "@/hooks/use-notifications";

import { Sidebar, type ColorBy } from "@/components/Sidebar";
import { ChatPanel } from "@/components/ChatPanel";
import { useChat } from "@/hooks/use-chat";
import { MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ViewSelector, type ViewMode } from "@/components/ViewSelector";
import { type Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";
import type { DailyItem, DailyKind } from "@/lib/daily";

import { exportPostsCsv, printPosts } from "@/lib/export";
import { CalendarSkeleton, ListSkeleton } from "@/components/LoadingSkeletons";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import { safeStorage } from "@/lib/safe-storage";

const REMINDER_MIN = 0;
const REMINDER_MAX = 72;
const REMINDER_STEP = 0.5;
const clampReminder = (v: number) =>
  Math.min(REMINDER_MAX, Math.max(REMINDER_MIN, Number.isFinite(v) ? v : 0));

const Index = () => {
  const { posts, lastUpdate, loading } = usePosts();
  const { events } = useEvents();
  const { items: dailyItems } = useDailyItems();

  const [view, setView] = useState<ViewMode>("calendar");
  const nav = useCalendarNavigation(view === "week" ? "week" : "month");
  const { currentMonth, weekStart, setCurrentMonth, goPrev, goNext, goToday, monthLabel, weekLabel, monthTag, weekTag } = nav;
  const [colorBy, setColorBy] = useState<ColorBy>("type");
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
  const [dailyDialogOpen, setDailyDialogOpen] = useState(false);
  const [editingDaily, setEditingDaily] = useState<DailyItem | null>(null);
  const [dailyDefaultKind, setDailyDefaultKind] = useState<DailyKind>("production");
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [instagramDialogOpen, setInstagramDialogOpen] = useState(false);
  const [installDialogOpen, setInstallDialogOpen] = useState(false);
  const [podcastDialogOpen, setPodcastDialogOpen] = useState(false);
  const [editingPodcastId, setEditingPodcastId] = useState<string | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatInitialName, setChatInitialName] = useState<string | null>(null);
  const { totalUnread: chatUnread } = useChat();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);


  const [cmdOpen, setCmdOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { profile, isAdmin, signOut } = useAuth();
  const userName = profile?.display_name?.trim() || "Visitante";

  const presence = usePresence(userName);
  const notifications = useNotifications();
  useReminders(posts, reminderHours);

  useEffect(() => {
    safeStorage.set("zforces:reminderHours", String(reminderHours));
  }, [reminderHours]);

  const filtering = usePostFiltering(posts, currentMonth, weekStart);
  const { filtered, monthPosts, gridPosts, weekPosts, metrics } = filtering;

  const openNew = useCallback((date?: string) => {
    setEditingPost(null);
    setDefaultDate(date);
    setDialogOpen(true);
  }, []);
  const openEdit = (p: Post) => {
    if (p.podcast_id) {
      setEditingPodcastId(p.podcast_id);
      setPodcastDialogOpen(true);
      return;
    }
    setEditingPost(p); setDefaultDate(undefined); setDialogOpen(true);
  };
  const openNewPodcast = () => { setEditingPodcastId(null); setPodcastDialogOpen(true); };
  const openEvent = (ev: EventItem) => { setEditingEvent(ev); setEventDialogOpen(true); };
  const openDaily = (it: DailyItem) => { setEditingDaily(it); setDailyDefaultKind(it.kind); setDailyDialogOpen(true); };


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




  const handleExportCsv = () => {
    const base = view === "week" ? weekPosts : view === "list" ? filtered : monthPosts;
    const tag = view === "list" ? "lista_completa" : view === "week" ? weekTag : monthTag;
    exportPostsCsv(base, `zforces_${tag}`);
  };

  const sidebar = (
    <Sidebar
      ref={searchInputRef}
      isAdmin={isAdmin}
      onSignOut={signOut}
      onNewPost={() => openNew()}
      onNewPodcast={openNewPodcast}
      onNewContact={() => setContactDialogOpen(true)}
      onOpenInstagram={() => setInstagramDialogOpen(true)}
      onOpenInstall={() => setInstallDialogOpen(true)}
      onOpenCommandPalette={() => setCmdOpen(true)}
      onOpenChat={() => { setChatInitialName(null); setChatOpen(true); setMobileNavOpen(false); }}
      onOpenChatWith={(name) => { setChatInitialName(name); setChatOpen(true); setMobileNavOpen(false); }}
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

  return (
    <>
    <div className="min-h-dvh bg-background flex flex-col md:flex-row">
      {/* Top bar — visible on phones only */}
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
          <SheetContent side="left" className="w-[88vw] max-w-sm p-0 overflow-y-auto">
            <div className="p-5 space-y-5">{sidebar}</div>
          </SheetContent>
        </Sheet>
        <img src={zforceWordmark.url} alt="ZForce" className="h-8 w-auto" />
        <div className="ml-auto flex items-center gap-0.5">
          <NotificationBell onOpenPost={openEdit} shared={notifications} />
          <Button variant="ghost" size="icon" onClick={() => setChatOpen(true)} aria-label="Abrir mensagens" className="relative">
            <MessageCircle className="h-5 w-5" />
            {chatUnread > 0 && (
              <Badge className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full text-[9px] pointer-events-none">
                {chatUnread > 9 ? "9+" : chatUnread}
              </Badge>
            )}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setCmdOpen(true)} aria-label="Abrir busca rápida">
            <Search className="h-5 w-5" />
          </Button>
          <Button size="icon" onClick={() => openNew()} aria-label="Nova postagem" className="rounded-full h-9 w-9 ml-1">
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <aside className="hidden md:flex flex-col w-72 lg:w-[19rem] border-r border-border/70 bg-sidebar/80 backdrop-blur-xl p-5 lg:p-6 space-y-6 shrink-0 no-print overflow-y-auto sticky top-0 max-h-dvh shadow-[inset_-1px_0_0_0_hsl(var(--border)/0.4)]">
        {sidebar}
      </aside>

      <main className="flex-1 p-4 sm:p-6 md:p-8 lg:p-10 pb-28 md:pb-8 min-w-0 max-w-[1600px] mx-auto w-full" id="print-area">
          <h1 className="sr-only">Calendários e ZForces — Calendário editorial colaborativo</h1>
          <AppHeader
            title={
              view === "calendar" ? monthLabel
              : view === "week" ? weekLabel
              : view === "list" ? "Todas as postagens"
              : view === "events" ? "Eventos"
              : view === "equipment" ? "Equipamentos ZForce"
              : view === "event-equipment" ? "Equipes & Equipamentos"
              : view === "recipients" ? "E-mails de notificação"
              : view === "contacts" ? "Contatos ZForce"
              : view === "links" ? "Links importantes"
              : view === "daily" ? "Dia a Dia ZForce"
              : view === "z-news" ? "Z News"
              : ""
            }
            subtitle={
              view === "calendar" ? "Calendário"
              : view === "week" ? "Semana"
              : view === "list" ? "Lista"
              : view === "events" ? "Eventos"
              : view === "equipment" ? "Equipamentos"
              : view === "event-equipment" ? "Equipes"
              : view === "recipients" ? "Destinatários"
              : view === "contacts" ? "Contatos"
              : view === "links" ? "Links"
              : view === "daily" ? "Dia a dia"
              : view === "z-news" ? "Notícias nerd"
              : "Painel"
            }
            onOpenCommandPalette={() => setCmdOpen(true)}
            onOpenPost={openEdit}
            notifications={notifications}
          />
          <div className="flex flex-col gap-4 mb-6 no-print">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {(view === "calendar" || view === "week") ? (
                  <>
                    <Button variant="outline" size="icon" aria-label="Anterior" onClick={goPrev} className="rounded-full h-9 w-9"><ChevronLeft className="h-4 w-4" /></Button>
                    <h2 className="font-display text-2xl md:text-[1.75rem] font-semibold capitalize min-w-[200px] text-center tracking-tight">
                      {view === "week" ? weekLabel : monthLabel}
                    </h2>
                    <Button variant="outline" size="icon" aria-label="Próximo" onClick={goNext} className="rounded-full h-9 w-9"><ChevronRight className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={goToday} className="ml-1 rounded-full">Hoje</Button>
                  </>
                ) : (
                  <h2 className="font-display text-2xl md:text-[1.75rem] font-semibold capitalize tracking-tight">
                    {view === "list" && "Todas as postagens"}
                    {view === "events" && "Eventos"}
                    {view === "equipment" && "Equipamentos ZForce"}
                    {view === "event-equipment" && "Equipes & Equipamentos"}
                    {view === "recipients" && "E-mails de notificação"}
                    {view === "contacts" && "Contatos ZForce"}
                    {view === "links" && "Links importantes"}
                  </h2>
                )}
              </div>


              {(view === "calendar" || view === "week" || view === "list") && (
                <div className="flex items-center gap-2">
                  <div className="hidden sm:flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={handleExportCsv} aria-label="Exportar CSV">
                      <FileSpreadsheet className="h-4 w-4 mr-1.5" /> CSV
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => printPosts()} aria-label="Exportar PDF / Imprimir">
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
                      <DropdownMenuItem onClick={() => printPosts()}>
                        <Printer className="h-4 w-4 mr-2" /> Exportar PDF
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>

            <div className="w-full">
              <ViewSelector view={view} onChange={setView} />
            </div>
          </div>

          {(view === "calendar" || view === "week" || view === "list") && (
            <div className="mb-4">
              <FilterChips
                posts={view === "week" ? weekPosts : view === "list" ? filtered : monthPosts}
                filterStatus={filtering.filterStatus}
                onFilterStatusChange={filtering.setFilterStatus}
                filterCompleted={filtering.filterCompleted}
                onFilterCompletedChange={filtering.setFilterCompleted}
              />
            </div>
          )}

          {(view === "calendar" || view === "week" || view === "list") && (
            <OverdueCheckIn posts={posts} userName={userName} onOpenPost={openEdit} />
          )}
          {(view === "calendar" || view === "week" || view === "list") && (
            <div className="mb-4 space-y-3">
              <TodaySummary posts={posts} events={events} onOpenPost={openEdit} />
              <OnboardingTip />
            </div>
          )}



          {loading ? (
            view === "list" ? <ListSkeleton /> : <CalendarSkeleton />
          ) : view === "calendar" ? (
            <CalendarView posts={gridPosts} events={events} dailyItems={dailyItems} currentMonth={currentMonth} colorBy={colorBy} onSelectPost={openEdit} onSelectEvent={openEvent} onSelectDaily={openDaily} onCreateAt={openNew} onNavigateMonth={setCurrentMonth} />
          ) : view === "week" ? (
            <WeekView posts={weekPosts} events={events} dailyItems={dailyItems} weekStart={weekStart} colorBy={colorBy} onSelectPost={openEdit} onSelectEvent={openEvent} onSelectDaily={openDaily} onCreateAt={openNew} />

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
          ) : view === "daily" ? (
            <DailyView defaultUserName={userName} />
          ) : view === "contacts" ? (
            <ContactsView defaultUserName={userName} />
          ) : view === "links" ? (
            <LinksView />
          ) : view === "z-news" ? (
            <ZNewsView />


          ) : (
            <ListView posts={filtered} onSelectPost={openEdit} />
          )}
        </main>
      </div>

      {/* Mobile Floating Action Button (respects iOS safe-area) */}
      <Button
        onClick={() => openNew()}
        size="icon"
        aria-label="Nova postagem"
        className="md:hidden fixed right-5 h-14 w-14 rounded-full shadow-lg z-40 no-print"
        style={{ bottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <Plus className="h-6 w-6" />
      </Button>


      <PostDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        post={editingPost}
        defaultDate={defaultDate}
        defaultUserName={userName}
      />
      <PodcastDialog
        open={podcastDialogOpen}
        onOpenChange={(o) => { setPodcastDialogOpen(o); if (!o) setEditingPodcastId(null); }}
        podcastId={editingPodcastId}
        defaultDate={defaultDate}
        defaultUserName={userName}
      />
      <EventDialog
        open={eventDialogOpen}
        onOpenChange={setEventDialogOpen}
        event={editingEvent}
        defaultUserName={userName}
      />
      <DailyItemDialog
        open={dailyDialogOpen}
        onOpenChange={setDailyDialogOpen}
        item={editingDaily}
        defaultKind={dailyDefaultKind}
        defaultUserName={userName}
      />
      <ContactDialog
        open={contactDialogOpen}
        onOpenChange={setContactDialogOpen}
        contact={null}
      />
      <InstagramDialog open={instagramDialogOpen} onOpenChange={setInstagramDialogOpen} />
      <InstallDialog open={installDialogOpen} onOpenChange={setInstallDialogOpen} />
      <ChatPanel
        open={chatOpen}
        onOpenChange={(o) => { setChatOpen(o); if (!o) setChatInitialName(null); }}
        presence={presence}
        initialUserName={chatInitialName}
        onInitialConsumed={() => setChatInitialName(null)}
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
