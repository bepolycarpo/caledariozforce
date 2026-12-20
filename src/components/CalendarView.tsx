import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, Plus, ChevronDown, ChevronUp, Filter, X, Check, FileText, Pencil, Copy, CheckCircle2, MoreHorizontal } from "lucide-react";
import { DriveLinkPreview } from "@/components/DriveLinkPreview";
import { MobileAgenda } from "@/components/MobileAgenda";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { colorFor, statusColor, statusLabel, getDriveLinks, sortByTime, typeColor, POST_TYPES, PODCAST_STAGE_LABEL, PODCAST_STAGE_ICON, type Post } from "@/lib/posts";
import { getPlatform } from "@/lib/platforms";
import { KIND_META, DAILY_KINDS, type DailyItem, type DailyKind } from "@/lib/daily";
import { EVENT_CATEGORIES, EVENT_CATEGORY_META, type EventCategory, type EventItem } from "@/lib/events";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";
import { localDateISO } from "@/lib/task-core";

const log = createLogger("calendar-view");


interface Props {
  posts: Post[];
  events?: EventItem[];
  dailyItems?: DailyItem[];
  currentMonth: Date;
  colorBy: "type" | "status";
  onSelectPost: (p: Post) => void;
  onEditPost?: (p: Post) => void;
  onSelectEvent?: (e: EventItem) => void;
  onSelectDaily?: (d: DailyItem) => void;
  onCreateAt: (date: string) => void;
  onNavigateMonth?: (date: Date) => void;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarView({ posts, events = [], dailyItems = [], currentMonth, colorBy, onSelectPost, onEditPost, onSelectEvent, onSelectDaily, onCreateAt, onNavigateMonth }: Props) {
  const openEdit = onEditPost ?? onSelectPost;


  const [dragId, setDragId] = useState<string | null>(null);
  const [dragCopy, setDragCopy] = useState(false);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const toggleCard = (id: string) => setExpandedCards((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  // Densidade — preferência lembrada por usuário
  const DENSITY_KEY = "calendar:density";
  const [density, setDensity] = useState<"compact" | "comfortable">(() => {
    try { return (localStorage.getItem(DENSITY_KEY) as "compact" | "comfortable") || "comfortable"; } catch { return "comfortable"; }
  });
  useEffect(() => {
    try { localStorage.setItem(DENSITY_KEY, density); } catch { /* noop */ }
  }, [density]);
  const cellMinHeight = density === "compact" ? "min-h-[110px] sm:min-h-[140px]" : "min-h-[150px] sm:min-h-[190px]";
  // Máximo de cards visíveis por dia — o restante vai para um dropdown "+N mais"
  const cardsBefore = 3;


  // ---------- FILTROS POR TIPO ----------
  const allPostTypes = useMemo(() => POST_TYPES.map((t) => t.value), []);
  const [postTypes, setPostTypes] = useState<Set<string>>(() => new Set(allPostTypes));
  const [eventCats, setEventCats] = useState<Set<EventCategory>>(() => new Set(EVENT_CATEGORIES));
  const [dailyKinds, setDailyKinds] = useState<Set<DailyKind>>(() => new Set(DAILY_KINDS));

  const filteredPosts = useMemo(
    () => posts.filter((p) => postTypes.has(p.type)),
    [posts, postTypes],
  );
  const filteredEvents = useMemo(
    () => events.filter((e) => eventCats.has(e.category)),
    [events, eventCats],
  );
  const filteredDaily = useMemo(
    () => dailyItems.filter((it) => dailyKinds.has(it.kind)),
    [dailyItems, dailyKinds],
  );

  const totalActive =
    (postTypes.size ? filteredPosts.length : 0) +
    (eventCats.size ? filteredEvents.length : 0) +
    (dailyKinds.size ? filteredDaily.length : 0);
  const totalAll = posts.length + events.length + dailyItems.length;
  const filtersActive =
    postTypes.size !== allPostTypes.length ||
    eventCats.size !== EVENT_CATEGORIES.length ||
    dailyKinds.size !== DAILY_KINDS.length;

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const today = new Date();
  const todayStr = localDateISO(today);

  const cells: { date: string; day: number; outside: boolean }[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;
    const d = new Date(year, month, dayNum);
    const outside = dayNum < 1 || dayNum > daysInMonth;
    cells.push({ date: localDateISO(d), day: d.getDate(), outside });
  }

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    const isVisibleToday = cells.some((c) => c.date === todayStr && !c.outside);
    if (!isVisibleToday) return;

    let raf: number;
    const scrollToToday = () => {
      const todayCell = container.querySelector<HTMLElement>('[data-today="true"]');
      if (!todayCell) return;
      const cellWidth = todayCell.offsetWidth;
      const containerWidth = container.clientWidth;
      // offsetLeft é relativo ao offsetParent do elemento; normalizamos para o container.
      const cellLeft = todayCell.offsetLeft - container.offsetLeft;
      const target = cellLeft - containerWidth / 2 + cellWidth / 2;
      container.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(scrollToToday);
      });
    };
    schedule();
    return () => cancelAnimationFrame(raf);
  }, [cells, todayStr]);

  const postsByDate = filteredPosts.reduce<Record<string, Post[]>>((acc, p) => {
    (acc[p.date] ||= []).push(p);
    return acc;
  }, {});
  for (const d of Object.keys(postsByDate)) postsByDate[d] = sortByTime(postsByDate[d]);

  const eventsByDate = filteredEvents.reduce<Record<string, EventItem[]>>((acc, e) => {
    (acc[e.date] ||= []).push(e);
    return acc;
  }, {});
  for (const d of Object.keys(eventsByDate)) {
    eventsByDate[d].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  }

  const dailyByDate = filteredDaily.reduce<Record<string, DailyItem[]>>((acc, it) => {
    (acc[it.date] ||= []).push(it);
    return acc;
  }, {});

  // Podcast progress: map podcast_id -> Set of completed stages (across all posts, not filtered)
  const podcastProgress = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const p of posts) {
      if (!p.podcast_id || !p.podcast_stage) continue;
      if (!m.has(p.podcast_id)) m.set(p.podcast_id, new Set());
      if (p.completed) m.get(p.podcast_id)!.add(p.podcast_stage);
    }
    return m;
  }, [posts]);
  const STAGE_ORDER: Array<"gravacao" | "edicao" | "publicacao"> = ["gravacao", "edicao", "publicacao"];





  const handleDrop = async (date: string, copy: boolean) => {
    if (!dragId) return;
    const post = posts.find((p) => p.id === dragId);
    setDragId(null);
    setDragCopy(false);
    setHoverDate(null);
    if (!post || post.date === date) return;
    if (copy) {
      const { id, created_at, updated_at, google_event_id, completed, completed_at, completed_by, ...rest } = post as any;
      const { data, error } = await supabase
        .from("posts")
        .insert({ ...rest, date, completed: false, completed_at: null, completed_by: null })
        .select()
        .single();
      if (error) { toast.error("Não foi possível copiar a postagem"); return; }
      toast.success(`Copiada para ${new Date(date + "T00:00:00").toLocaleDateString("pt-BR")}`);
      if (data) {
        supabase.functions.invoke("sync-google-calendar", { body: { action: "upsert", post: data } }).catch((e) => log.warn("gcal upsert failed", e));
      }
      return;
    }
    const { data, error } = await supabase
      .from("posts")
      .update({ date })
      .eq("id", post.id)
      .select()
      .single();
    if (error) { toast.error("Não foi possível mover a postagem"); return; }
    toast.success(`Movida para ${new Date(date + "T00:00:00").toLocaleDateString("pt-BR")}`);
    if (data) {
      supabase.functions.invoke("sync-google-calendar", { body: { action: "upsert", post: data } }).catch((e) => log.warn("gcal upsert failed", e));
    }
  };

  const handleToggleComplete = async (post: Post) => {
    const next = !post.completed;
    const { error } = await supabase
      .from("posts")
      .update({
        completed: next,
        completed_at: next ? new Date().toISOString() : null,
      })
      .eq("id", post.id);
    if (error) { toast.error("Não foi possível atualizar"); return; }
    toast.success(next ? "Marcada como concluída" : "Reaberta");
  };

  const handleDuplicate = async (post: Post) => {
    const { id, created_at, updated_at, google_event_id, completed, completed_at, completed_by, ...rest } = post as any;
    const { data, error } = await supabase
      .from("posts")
      .insert({ ...rest, completed: false, completed_at: null, completed_by: null })
      .select()
      .single();
    if (error) { toast.error("Não foi possível duplicar"); return; }
    toast.success("Postagem duplicada");
    if (data) supabase.functions.invoke("sync-google-calendar", { body: { action: "upsert", post: data } }).catch((e) => log.warn("gcal upsert failed", e));
  };


  const filterBar = (
    <FilterBar
      postTypes={postTypes} setPostTypes={setPostTypes}
      eventCats={eventCats} setEventCats={setEventCats}
      dailyKinds={dailyKinds} setDailyKinds={setDailyKinds}
      posts={posts} events={events} dailyItems={dailyItems}
      filteredCount={totalActive} totalCount={totalAll}
      filtersActive={filtersActive}
      onReset={() => {
        setPostTypes(new Set(allPostTypes));
        setEventCats(new Set(EVENT_CATEGORIES));
        setDailyKinds(new Set(DAILY_KINDS));
      }}
    />
  );

  return (
    <>
      {/* Mobile agenda: 7-col grid is unreadable on phones */}
      <div className="md:hidden space-y-3">
        {filterBar}
        <MobileAgenda
          posts={filteredPosts}
          events={filteredEvents}
          dailyItems={filteredDaily}
          currentMonth={currentMonth}
          colorBy={colorBy}
          onSelectPost={onSelectPost}
          onSelectEvent={onSelectEvent}
          onSelectDaily={onSelectDaily}
          onCreateAt={onCreateAt}
        />
      </div>

    <div className="hidden md:block space-y-3">
      {filterBar}
      {posts.length === 0 && events.length === 0 && dailyItems.length === 0 && (
        <div className="rounded-2xl border border-dashed border-primary/25 bg-gradient-to-br from-primary/5 via-card to-card p-5 flex items-center gap-4 animate-fade-in">
          <div className="text-3xl" aria-hidden>🛸</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">Este mês está em branco — território novo pra desbravar.</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Passe o mouse sobre um dia e clique no <span className="inline-flex items-center justify-center h-4 w-4 rounded-full border align-[-3px]"><Plus className="h-2.5 w-2.5" /></span> para criar a primeira missão — ou use o atalho <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px] font-mono">N</kbd>.
            </p>
          </div>
          <Button size="sm" onClick={() => onCreateAt(todayStr)} className="btn-press">
            <Plus className="h-4 w-4 mr-1.5" /> Criar postagem de hoje
          </Button>
        </div>
      )}
      <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
        <span className="mr-1">Densidade:</span>
        <button
          type="button"
          onClick={() => setDensity("comfortable")}
          aria-pressed={density === "comfortable"}
          className={`px-2 py-0.5 rounded border transition-colors ${density === "comfortable" ? "bg-primary/10 border-primary/40 text-foreground font-medium" : "hover:bg-muted/60"}`}
        >
          Confortável
        </button>
        <button
          type="button"
          onClick={() => setDensity("compact")}
          aria-pressed={density === "compact"}
          className={`px-2 py-0.5 rounded border transition-colors ${density === "compact" ? "bg-primary/10 border-primary/40 text-foreground font-medium" : "hover:bg-muted/60"}`}
        >
          Compacto
        </button>
      </div>
      <div className="rounded-2xl border border-primary/40 border-t-4 border-t-primary bg-[hsl(var(--card))] overflow-hidden shadow-premium">
      <div ref={scrollRef} className="overflow-x-auto">
      <div className="min-w-[1120px]">
      <div className="grid grid-cols-7 border-b border-primary/25 bg-primary/[0.07]">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-3 py-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-foreground/70 text-center">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-px bg-border/30">
        {cells.map((cell, i) => {
          const dayPosts = postsByDate[cell.date] || [];
          const dayEvents = eventsByDate[cell.date] || [];
          const dayDaily = dailyByDate[cell.date] || [];

          const isToday = !cell.outside && cell.date === todayStr;
          const isHover = hoverDate === cell.date;
          const doneCount = dayPosts.filter((p) => p.completed).length;
          const pendingCount = dayPosts.length - doneCount;

          const handleOutsideClick = () => {
            if (!cell.outside || !onNavigateMonth) return;
            const [yy, mm] = cell.date.split("-").map(Number);
            onNavigateMonth(new Date(yy, mm - 1, 1));
          };
          return (
            <div
              key={i}
              data-date={cell.date}
              data-today={isToday ? "true" : undefined}
              onDragOver={(e) => { e.preventDefault(); if (e.altKey && !dragCopy) setDragCopy(true); if (!e.altKey && dragCopy) setDragCopy(false); setHoverDate(cell.date); }}
              onDragLeave={() => { if (hoverDate === cell.date) setHoverDate(null); }}
              onDrop={(e) => handleDrop(cell.date, e.altKey || dragCopy)}
              onClick={handleOutsideClick}
              className={`${cellMinHeight} p-2 group transition-colors duration-150 ${
                cell.outside
                  ? "bg-[hsl(var(--card))]/40 cursor-pointer hover:bg-muted/30"
                  : isHover
                    ? (dragCopy ? "bg-success/10 ring-2 ring-inset ring-success/50" : "bg-primary/5 ring-1 ring-inset ring-primary/30")
                    : isToday
                      ? "bg-primary/[0.12] shadow-[inset_0_0_0_2px_hsl(var(--primary))]"
                      : "bg-[hsl(var(--card))] hover:bg-muted/20"
              }`}
            >
              {/* Cabeçalho do dia — número + ponto do hoje + resumo + ação */}
              <div className="flex items-center gap-1.5 mb-1.5 px-0.5">
                <span
                  className={`text-[13px] font-semibold tabular-nums ${
                    cell.outside ? "text-muted-foreground/40" : isToday ? "inline-flex items-center justify-center min-w-[1.6rem] h-6 px-1 rounded bg-primary text-primary-foreground font-extrabold shadow-[2px_2px_0_hsl(var(--brand-pink))]" : "text-foreground/80"
                  }`}
                  aria-label={isToday ? `Hoje, dia ${cell.day}` : `Dia ${cell.day}`}
                >
                  {cell.day}
                </span>
                {isToday && (
                  <span aria-hidden className="text-[9px] font-semibold uppercase tracking-[0.16em] text-brand-pink">Hoje</span>
                )}
                {!cell.outside && dayPosts.length > 0 && (
                  <span className="text-[10px] text-muted-foreground/70 tabular-nums">
                    {dayPosts.length} {dayPosts.length === 1 ? "post" : "posts"}
                    {doneCount > 0 && <span className="text-success"> · {doneCount}✓</span>}
                    {pendingCount > 0 && doneCount > 0 && <span className="text-muted-foreground/60"> · {pendingCount}</span>}
                  </span>
                )}
                {!cell.outside && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Adicionar postagem em ${cell.date}`}
                    className="ml-auto h-6 w-6 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/15 text-muted-foreground hover:text-primary"
                    onClick={(e) => { e.stopPropagation(); onCreateAt(cell.date); }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              {/* Cards do dia */}
              <div className="space-y-1.5">
                {dayPosts.slice(0, cardsBefore).map((p) => {
                  const isCardOpen = expandedCards.has(p.id);
                  const driveLinks = getDriveLinks(p);
                  const accent = colorFor(p, colorBy);
                  const stColor = statusColor(p.status);
                  const stLabel = statusLabel(p.status);
                  if (density === "compact") {
                    return (
                      <div
                        key={p.id}
                        className="relative group/card"
                        draggable
                        onDragStart={() => setDragId(p.id)}
                        onDragEnd={() => { setDragId(null); setHoverDate(null); }}
                      >
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onSelectPost(p); }}
                          title={`${p.type} • ${stLabel} • ${p.title}${p.completed ? " (concluído)" : ""}`}
                          className={`flex min-h-[22px] w-full items-center gap-1.5 rounded-[4px] px-1.5 py-1 pr-6 text-left hover:bg-muted/60 transition-colors ${p.completed ? "opacity-60" : ""}`}
                        >
                          <span
                            aria-hidden
                            className="h-2.5 w-[3px] rounded-full shrink-0"
                            style={{ backgroundColor: accent }}
                          />
                          <span className={`min-w-0 flex-1 truncate text-[10px] font-medium leading-none ${p.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                            {p.title}
                          </span>
                          {p.time && (
                            <time className="shrink-0 text-[8px] leading-none text-muted-foreground/70 tabular-nums">
                              {p.time.slice(0, 5)}
                            </time>
                          )}
                        </button>
                        <button
                          type="button"
                          title="Editar postagem"
                          aria-label={`Editar ${p.title}`}
                          onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                          className="absolute right-0.5 top-1/2 -translate-y-1/2 h-4 w-4 flex items-center justify-center rounded-sm text-muted-foreground opacity-0 group-hover/card:opacity-100 focus:opacity-100 hover:bg-primary/15 hover:text-primary transition-opacity"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={p.id}
                      draggable
                      onDragStart={() => setDragId(p.id)}
                      onDragEnd={() => { setDragId(null); setHoverDate(null); }}
                      onClick={(e) => { e.stopPropagation(); onSelectPost(p); }}
                      className={`relative overflow-hidden rounded-[12px] bg-muted/40 hover:bg-muted/60 border border-border/40 shadow-[0_1px_2px_rgba(0,0,0,0.15)] hover:shadow-md transition-all duration-150 cursor-pointer animate-fade-in group/card ${p.completed ? "opacity-60" : ""}`}
                      title={`${p.type} • ${stLabel} • ${p.title}${p.completed ? " (concluído)" : ""}`}
                    >
                      {/* Faixa lateral colorida */}
                      <span
                        aria-hidden
                        className="absolute left-0 top-0 bottom-0 w-1"
                        style={{ backgroundColor: accent }}
                      />

                      <div className="pl-2.5 pr-2 py-2 space-y-1.5">
                        {/* Linha 1: título + horário */}
                        <div className="flex items-start gap-1.5">
                          {p.cover_url && (
                            <img src={p.cover_url} alt="" loading="lazy" className="h-8 w-8 rounded-md object-cover shrink-0 ring-1 ring-border/60" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start gap-1.5">
                              <h4 className={`text-[11px] font-medium leading-[1.25] min-w-0 flex-1 line-clamp-2 [overflow-wrap:normal] hyphens-none ${p.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                                {p.title}
                              </h4>
                              {p.time && (
                                <span className="text-[9px] tabular-nums text-muted-foreground/70 shrink-0 mt-0.5">
                                  {p.time.slice(0, 5)}
                                </span>
                              )}
                            </div>
                            {/* Linha 2: status capsula + tipo + plataformas */}
                            <div className="mt-1 flex items-center gap-1 flex-wrap">
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-medium leading-none border"
                                style={{
                                  color: stColor,
                                  borderColor: `${stColor}55`,
                                  backgroundColor: `${stColor}18`,
                                }}
                              >
                                <span aria-hidden className="h-1 w-1 rounded-full" style={{ backgroundColor: stColor }} />
                                {stLabel}
                              </span>
                              <span className="text-[9.5px] text-muted-foreground/70 truncate">{p.type}</span>
                              {p.script_id && <FileText className="h-3 w-3 text-muted-foreground/60" aria-label="Roteiro vinculado" />}
                              {p.podcast_stage && (
                                <span
                                  title={`Podcast · ${PODCAST_STAGE_LABEL[p.podcast_stage]}`}
                                  className="text-[10px] leading-none"
                                >
                                  {PODCAST_STAGE_ICON[p.podcast_stage]}
                                </span>
                              )}
                              {p.platforms && p.platforms.length > 0 && (
                                <span className="flex items-center gap-0.5 ml-auto">
                                  {p.platforms.slice(0, 4).map((pv) => {
                                    const pl = getPlatform(pv);
                                    if (!pl) return null;
                                    const Icon = pl.icon;
                                    return (
                                      <span
                                        key={pv}
                                        aria-label={pl.label}
                                        title={pl.label}
                                        className="h-3.5 w-3.5 rounded-[4px] flex items-center justify-center text-white shrink-0"
                                        style={{ backgroundColor: pl.color }}
                                      >
                                        <Icon className="h-2.5 w-2.5" />
                                      </span>
                                    );
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Ações rápidas — hover */}
                        <div className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity duration-150 bg-card/95 backdrop-blur-sm rounded-md border border-border/60 shadow-sm">
                          <button
                            type="button"
                            title={p.completed ? "Reabrir" : "Concluir"}
                            aria-label={p.completed ? "Reabrir" : "Concluir"}
                            onClick={(e) => { e.stopPropagation(); handleToggleComplete(p); }}
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-success/15 hover:text-success text-muted-foreground transition-colors"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Editar"
                            aria-label="Editar"
                            onClick={(e) => { e.stopPropagation(); openEdit(p); }}
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-primary/15 hover:text-primary text-muted-foreground transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Duplicar"
                            aria-label="Duplicar"
                            onClick={(e) => { e.stopPropagation(); handleDuplicate(p); }}
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-primary/15 hover:text-primary text-muted-foreground transition-colors"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title={isCardOpen ? "Recolher" : "Mais detalhes"}
                            aria-label={isCardOpen ? "Recolher" : "Mais detalhes"}
                            aria-expanded={isCardOpen}
                            onClick={(e) => { e.stopPropagation(); toggleCard(p.id); }}
                            className="h-6 w-6 flex items-center justify-center rounded-md hover:bg-muted text-muted-foreground transition-colors"
                          >
                            {isCardOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <MoreHorizontal className="h-3.5 w-3.5" />}
                          </button>
                        </div>

                        {/* Detalhes expandidos */}
                        {isCardOpen && (
                          <div className="pt-1.5 border-t border-border/40 space-y-1 animate-fade-in">
                            {p.owner && (
                              <div className="text-[10px] text-muted-foreground flex items-center gap-1.5">
                                <span
                                  className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-primary/15 text-primary text-[9px] font-bold uppercase leading-none"
                                >
                                  {p.owner.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").slice(0, 2)}
                                </span>
                                <span className="truncate">{p.owner}</span>
                              </div>
                            )}
                            {driveLinks.length > 0 && (
                              <div className="flex items-center gap-1 flex-wrap">
                                {driveLinks.slice(0, 4).map((link, idx) => (
                                  <DriveLinkPreview
                                    key={idx}
                                    url={link.url}
                                    label={link.label}
                                    className="px-1.5 py-0.5 bg-muted/70 text-foreground/80 hover:bg-muted rounded text-[10px]"
                                    iconClassName="hidden"
                                    onClick={(e) => e.stopPropagation()}
                                  />
                                ))}
                              </div>
                            )}
                            {p.podcast_id && (
                              <div
                                className="flex items-center gap-0.5"
                                aria-label="Progresso do podcast"
                                title={`Podcast · ${(podcastProgress.get(p.podcast_id)?.size ?? 0)}/3 etapa(s) concluída(s)`}
                              >
                                {STAGE_ORDER.map((stage) => {
                                  const done = podcastProgress.get(p.podcast_id!)?.has(stage);
                                  const isCurrent = p.podcast_stage === stage;
                                  return (
                                    <span
                                      key={stage}
                                      className={`h-1.5 rounded-full transition-all ${
                                        done ? "bg-primary w-4" : isCurrent ? "bg-primary/60 w-3" : "bg-muted w-2.5"
                                      }`}
                                    />
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {dayPosts.length > cardsBefore && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Ver mais ${dayPosts.length - cardsBefore} postagens`}
                        className="w-full flex items-center justify-center gap-1 text-[10px] text-muted-foreground hover:text-primary hover:bg-primary/5 rounded-md px-1 py-1 font-medium transition-colors"
                      >
                        <ChevronDown className="h-3 w-3" /> +{dayPosts.length - cardsBefore} mais
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-72 p-2 max-h-80 overflow-y-auto"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="px-1.5 pb-1.5 mb-1 border-b border-border/40 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {new Date(cell.date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} · {dayPosts.length} postagens
                      </div>
                      <ul className="space-y-0.5">
                        {dayPosts.slice(cardsBefore).map((p) => {
                          const accent = colorFor(p, colorBy);
                          const stColor = statusColor(p.status);
                          return (
                            <li key={p.id}>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); onSelectPost(p); }}
                                className={`w-full text-left flex items-center gap-2 rounded-md px-1.5 py-1.5 hover:bg-muted/60 transition-colors ${p.completed ? "opacity-60" : ""}`}
                              >
                                <span aria-hidden className="h-6 w-1 rounded-full shrink-0" style={{ backgroundColor: accent }} />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    {p.time && <span className="text-[10px] tabular-nums text-muted-foreground/70 shrink-0">{p.time.slice(0,5)}</span>}
                                    <span className={`text-[12px] font-medium truncate ${p.completed ? "line-through" : ""}`}>{p.title}</span>
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                                    <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: stColor }} />
                                    <span className="truncate">{p.type} · {statusLabel(p.status)}</span>
                                  </div>
                                </div>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </PopoverContent>
                  </Popover>
                )}
                {dayEvents.map((ev) => (
                  <button
                    key={`ev-${ev.id}`}
                    onClick={(e) => { e.stopPropagation(); onSelectEvent?.(ev); }}
                    className="w-full text-left rounded-[10px] px-2 py-1.5 bg-warning/10 border border-warning/30 hover:bg-warning/20 transition-colors flex items-center gap-1.5"
                    title={`Evento: ${ev.title}${ev.time ? " • " + ev.time.slice(0,5) : ""}`}
                  >
                    <CalendarClock className="h-3 w-3 shrink-0 text-warning" aria-hidden />
                    {ev.time && <span className="text-[10px] font-semibold tabular-nums text-warning">{ev.time.slice(0,5)}</span>}
                    <span className="truncate flex-1 text-[11px] font-medium">{ev.title}</span>
                  </button>
                ))}
                {dayDaily.map((it) => {
                  const meta = KIND_META[it.kind];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={`d-${it.id}`}
                      onClick={(e) => { e.stopPropagation(); onSelectDaily?.(it); }}
                      className={`w-full text-left rounded-[10px] px-2 py-1.5 border border-border/50 ${meta.tint} hover:brightness-110 transition flex items-center gap-1.5`}
                      title={`${meta.label}: ${it.title} · ${it.progress}%`}
                    >
                      <Icon className={`h-3 w-3 shrink-0 ${meta.accent}`} aria-hidden />
                      <span className={`text-[11px] font-medium truncate flex-1 ${it.progress >= 100 ? "line-through opacity-70" : ""}`}>{it.title}</span>
                      <span className="tabular-nums text-[10px] text-muted-foreground shrink-0">{it.progress}%</span>
                    </button>
                  );
                })}
              </div>

            </div>
          );
        })}
      </div>
      </div>
      </div>
    </div>
    </div>
    </>
  );
}


/* ------------------------------------------------------------------ */
/* Barra de filtros por tipo/categoria                                 */
/* ------------------------------------------------------------------ */
function FilterBar({
  postTypes, setPostTypes,
  eventCats, setEventCats,
  dailyKinds, setDailyKinds,
  posts, events, dailyItems,
  filteredCount, totalCount, filtersActive, onReset,
}: {
  postTypes: Set<string>;
  setPostTypes: (s: Set<string>) => void;
  eventCats: Set<EventCategory>;
  setEventCats: (s: Set<EventCategory>) => void;
  dailyKinds: Set<DailyKind>;
  setDailyKinds: (s: Set<DailyKind>) => void;
  posts: Post[];
  events: EventItem[];
  dailyItems: DailyItem[];
  filteredCount: number;
  totalCount: number;
  filtersActive: boolean;
  onReset: () => void;
}) {
  const postCount = (t: string) => posts.filter((p) => p.type === t).length;
  const evCount = (c: EventCategory) => events.filter((e) => e.category === c).length;
  const dailyCount = (k: DailyKind) => dailyItems.filter((it) => it.kind === k).length;

  const togglePost = (t: string) => {
    const n = new Set(postTypes);
    n.has(t) ? n.delete(t) : n.add(t);
    setPostTypes(n);
  };
  const toggleEv = (c: EventCategory) => {
    const n = new Set(eventCats);
    n.has(c) ? n.delete(c) : n.add(c);
    setEventCats(n);
  };
  const toggleDaily = (k: DailyKind) => {
    const n = new Set(dailyKinds);
    n.has(k) ? n.delete(k) : n.add(k);
    setDailyKinds(n);
  };

  const soloPost = (t: string) => setPostTypes(new Set([t]));
  const soloEv = (c: EventCategory) => { setEventCats(new Set([c])); setPostTypes(new Set()); setDailyKinds(new Set()); };
  const soloDaily = (k: DailyKind) => { setDailyKinds(new Set([k])); setPostTypes(new Set()); setEventCats(new Set()); };
  const soloAllPosts = () => { setPostTypes(new Set(POST_TYPES.map((t) => t.value))); setEventCats(new Set()); setDailyKinds(new Set()); };
  const soloAllEvents = () => { setEventCats(new Set(EVENT_CATEGORIES)); setPostTypes(new Set()); setDailyKinds(new Set()); };
  const soloAllDaily = () => { setDailyKinds(new Set(DAILY_KINDS)); setPostTypes(new Set()); setEventCats(new Set()); };

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card/60 backdrop-blur px-3 py-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant={filtersActive ? "default" : "outline"} size="sm" className="gap-1.5">
            <Filter className="h-3.5 w-3.5" />
            Filtros
            {filtersActive && (
              <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">
                {filteredCount}/{totalCount}
              </Badge>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-80 p-0">
          <div className="max-h-[70vh] overflow-y-auto">
            {/* Postagens */}
            <FilterSection
              title="Postagens"
              onSolo={soloAllPosts}
              rightAction={
                postTypes.size === POST_TYPES.length
                  ? { label: "Nenhuma", onClick: () => setPostTypes(new Set()) }
                  : { label: "Todas", onClick: () => setPostTypes(new Set(POST_TYPES.map((t) => t.value))) }
              }
            >
              {POST_TYPES.map((t) => {
                const checked = postTypes.has(t.value);
                return (
                  <FilterRow
                    key={t.value}
                    checked={checked}
                    label={t.value}
                    count={postCount(t.value)}
                    dotColor={typeColor(t.value)}
                    onToggle={() => togglePost(t.value)}
                    onSolo={() => { soloPost(t.value); setEventCats(new Set()); setDailyKinds(new Set()); }}
                  />
                );
              })}
            </FilterSection>

            {/* Eventos */}
            <FilterSection
              title="Eventos"
              onSolo={soloAllEvents}
              rightAction={
                eventCats.size === EVENT_CATEGORIES.length
                  ? { label: "Nenhum", onClick: () => setEventCats(new Set()) }
                  : { label: "Todos", onClick: () => setEventCats(new Set(EVENT_CATEGORIES)) }
              }
            >
              {EVENT_CATEGORIES.map((c) => {
                const meta = EVENT_CATEGORY_META[c];
                const Icon = meta.icon;
                const checked = eventCats.has(c);
                return (
                  <FilterRow
                    key={c}
                    checked={checked}
                    label={meta.label}
                    count={evCount(c)}
                    dotColor={meta.color}
                    icon={<Icon className="h-3.5 w-3.5" style={{ color: meta.color }} />}
                    onToggle={() => toggleEv(c)}
                    onSolo={() => soloEv(c)}
                  />
                );
              })}
            </FilterSection>

            {/* Dia a dia */}
            <FilterSection
              title="Dia a dia"
              onSolo={soloAllDaily}
              rightAction={
                dailyKinds.size === DAILY_KINDS.length
                  ? { label: "Nenhum", onClick: () => setDailyKinds(new Set()) }
                  : { label: "Todos", onClick: () => setDailyKinds(new Set(DAILY_KINDS)) }
              }
            >
              {DAILY_KINDS.map((k) => {
                const meta = KIND_META[k];
                const Icon = meta.icon;
                const checked = dailyKinds.has(k);
                return (
                  <FilterRow
                    key={k}
                    checked={checked}
                    label={meta.label}
                    count={dailyCount(k)}
                    icon={<Icon className={`h-3.5 w-3.5 ${meta.accent}`} />}
                    onToggle={() => toggleDaily(k)}
                    onSolo={() => soloDaily(k)}
                  />
                );
              })}
            </FilterSection>

            {filtersActive && (
              <div className="border-t p-2">
                <Button variant="ghost" size="sm" className="w-full" onClick={onReset}>
                  <X className="h-3.5 w-3.5 mr-1" /> Limpar filtros
                </Button>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>

      <span className="text-xs text-muted-foreground">
        Mostrando <b className="text-foreground tabular-nums">{filteredCount}</b> de {totalCount}
      </span>

      {filtersActive && (
        <Button variant="ghost" size="sm" onClick={onReset} className="h-7 text-xs ml-auto">
          <X className="h-3.5 w-3.5 mr-1" /> Limpar
        </Button>
      )}
    </div>
  );
}

function FilterSection({
  title, children, rightAction, onSolo,
}: {
  title: string;
  children: React.ReactNode;
  rightAction?: { label: string; onClick: () => void };
  onSolo?: () => void;
}) {
  return (
    <div className="border-b last:border-b-0">
      <div className="flex items-center justify-between px-3 py-2 bg-muted/40">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{title}</span>
          {onSolo && (
            <button
              type="button"
              onClick={onSolo}
              className="text-[10px] text-primary hover:underline"
              title="Ver só este grupo"
            >
              só isto
            </button>
          )}
        </div>
        {rightAction && (
          <button
            type="button"
            onClick={rightAction.onClick}
            className="text-[10px] text-muted-foreground hover:text-primary"
          >
            {rightAction.label}
          </button>
        )}
      </div>
      <div className="py-1">{children}</div>
    </div>
  );
}

function FilterRow({
  checked, label, count, dotColor, icon, onToggle, onSolo,
}: {
  checked: boolean;
  label: string;
  count: number;
  dotColor?: string;
  icon?: React.ReactNode;
  onToggle: () => void;
  onSolo: () => void;
}) {
  return (
    <div
      className={`group flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-accent/50 transition cursor-pointer ${count === 0 ? "opacity-50" : ""}`}
      onClick={onToggle}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
          checked ? "bg-primary border-primary text-primary-foreground" : "border-input bg-background"
        }`}
      >
        {checked && <Check className="h-3 w-3" />}
      </span>
      {icon ?? (dotColor && <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} />)}
      <span className="flex-1 truncate">{label}</span>
      <span className="tabular-nums text-[11px] text-muted-foreground">{count}</span>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); onSolo(); }}
        className="text-[10px] text-primary opacity-0 group-hover:opacity-100 hover:underline"
        title="Ver só este"
      >
        só
      </button>
    </div>
  );
}

