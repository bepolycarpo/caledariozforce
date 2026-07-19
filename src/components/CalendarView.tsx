import { useEffect, useMemo, useState } from "react";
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

const log = createLogger("calendar-view");


interface Props {
  posts: Post[];
  events?: EventItem[];
  dailyItems?: DailyItem[];
  currentMonth: Date;
  colorBy: "type" | "status";
  onSelectPost: (p: Post) => void;
  onSelectEvent?: (e: EventItem) => void;
  onSelectDaily?: (d: DailyItem) => void;
  onCreateAt: (date: string) => void;
  onNavigateMonth?: (date: Date) => void;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function CalendarView({ posts, events = [], dailyItems = [], currentMonth, colorBy, onSelectPost, onSelectEvent, onSelectDaily, onCreateAt, onNavigateMonth }: Props) {

  const [dragId, setDragId] = useState<string | null>(null);
  const [dragCopy, setDragCopy] = useState(false);
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpanded = (d: string) => setExpanded((s) => { const n = new Set(s); n.has(d) ? n.delete(d) : n.add(d); return n; });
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
  const cardsBefore = density === "compact" ? 3 : 4;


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
  const todayStr = today.toISOString().slice(0, 10);

  const cells: { date: string; day: number; outside: boolean }[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayNum = i - startOffset + 1;
    const d = new Date(year, month, dayNum);
    const outside = dayNum < 1 || dayNum > daysInMonth;
    cells.push({ date: d.toISOString().slice(0, 10), day: d.getDate(), outside });
  }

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
      <div className="bg-card rounded-2xl border border-border/70 overflow-hidden shadow-premium">
      <div className="grid grid-cols-7 border-b bg-muted/40">
        {WEEKDAYS.map((d) => (
          <div key={d} className="px-2 py-2 text-xs font-medium text-muted-foreground text-center">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, i) => {
          const dayPosts = postsByDate[cell.date] || [];
          const dayEvents = eventsByDate[cell.date] || [];
          const dayDaily = dailyByDate[cell.date] || [];

          const isToday = !cell.outside && cell.date === todayStr;
          const isHover = hoverDate === cell.date;
          const handleOutsideClick = () => {
            if (!cell.outside || !onNavigateMonth) return;
            const [yy, mm] = cell.date.split("-").map(Number);
            onNavigateMonth(new Date(yy, mm - 1, 1));
          };
          return (
            <div
              key={i}
              onDragOver={(e) => { e.preventDefault(); if (e.altKey && !dragCopy) setDragCopy(true); if (!e.altKey && dragCopy) setDragCopy(false); setHoverDate(cell.date); }}
              onDragLeave={() => { if (hoverDate === cell.date) setHoverDate(null); }}
              onDrop={(e) => handleDrop(cell.date, e.altKey || dragCopy)}
              onClick={handleOutsideClick}
              className={`${cellMinHeight} border-r border-b last:border-r-0 p-2 group transition-all duration-200 ${
                cell.outside
                  ? "bg-muted/30 cursor-pointer hover:bg-muted/50"
                  : isHover
                    ? (dragCopy ? "bg-success/20 ring-2 ring-success/50" : "bg-accent/60")
                    : isToday
                      ? "today-cell"
                      : "bg-card hover:bg-accent/20"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-semibold ${
                  isToday
                    ? "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center shadow-sm"
                    : cell.outside
                      ? "text-muted-foreground/60 px-1 font-medium"
                      : "text-foreground/80 px-1 font-medium"
                }`} aria-label={isToday ? `Hoje, dia ${cell.day}` : `Dia ${cell.day}`}>
                  {cell.day}
                </span>
                {!cell.outside && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={`Adicionar postagem em ${cell.date}`}
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => { e.stopPropagation(); onCreateAt(cell.date); }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
              <div className="space-y-1">
                {(expanded.has(cell.date) ? dayPosts : dayPosts.slice(0, cardsBefore)).map((p) => {
                  const isCardOpen = expandedCards.has(p.id);
                  const driveLinks = getDriveLinks(p);
                  return (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={() => setDragId(p.id)}
                    onDragEnd={() => { setDragId(null); setHoverDate(null); }}
                    className={`w-full text-left text-xs leading-tight rounded text-white transition-all animate-fade-in ${p.completed ? "opacity-60" : ""}`}
                    style={{ backgroundColor: colorFor(p, colorBy) }}
                    title={`${p.type} • ${statusLabel(p.status)} • ${p.title}${p.podcast_stage ? ` • Podcast: ${PODCAST_STAGE_LABEL[p.podcast_stage]}` : ""}${p.completed ? " (concluído)" : ""}`}
                  >
                    {/* Linha principal: título limpo + chevron */}
                    <div className="w-full flex items-stretch gap-0.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onSelectPost(p); }}
                        className="flex-1 min-w-0 px-2 py-1.5 flex items-center gap-1.5 hover:bg-white/10 hover:-translate-y-px transition-all rounded-l cursor-grab active:cursor-grabbing text-left"
                      >
                        {p.completed && <span aria-hidden className="shrink-0">✓</span>}
                        {p.podcast_stage && (
                          <span
                            aria-label={`Podcast: ${PODCAST_STAGE_LABEL[p.podcast_stage]}`}
                            title={`Podcast · ${PODCAST_STAGE_LABEL[p.podcast_stage]}`}
                            className="shrink-0 inline-flex items-center rounded-sm bg-white/25 px-1 text-[10px] leading-none font-semibold"
                          >
                            <span aria-hidden>{PODCAST_STAGE_ICON[p.podcast_stage]}</span>
                          </span>
                        )}
                        {p.cover_url && (
                          <img src={p.cover_url} alt="" loading="lazy" className="h-5 w-5 rounded-sm object-cover shrink-0" />
                        )}
                        <span className={`truncate flex-1 font-medium ${p.completed ? "line-through" : ""}`}>{p.title}</span>
                        {p.time && (
                          <span className="tabular-nums opacity-90 text-[10px] shrink-0">{p.time.slice(0, 5)}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); toggleCard(p.id); }}
                        aria-label={isCardOpen ? "Recolher detalhes" : "Ver detalhes"}
                        aria-expanded={isCardOpen}
                        className="shrink-0 px-1.5 flex items-center justify-center hover:bg-white/20 rounded-r transition-colors"
                      >
                        {isCardOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {/* Detalhes expandidos */}
                    {isCardOpen && (
                      <div className="px-2 pb-1.5 pt-0.5 space-y-1 border-t border-white/15 animate-fade-in">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            aria-hidden
                            title={`Status: ${statusLabel(p.status)}`}
                            className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70 shadow-sm shrink-0"
                            style={{ backgroundColor: statusColor(p.status) }}
                          />
                          <span className="text-[10px] opacity-90 capitalize">{statusLabel(p.status)}</span>
                          {p.script_id && <FileText className="h-3 w-3 opacity-90" aria-label="Roteiro vinculado" />}
                          {p.owner && (
                            <span
                              aria-label={`Responsável: ${p.owner}`}
                              title={`Responsável: ${p.owner}`}
                              className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-white/25 text-[9px] font-bold uppercase leading-none"
                            >
                              {p.owner.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").slice(0, 2)}
                            </span>
                          )}
                          {p.platforms && p.platforms.length > 0 && (
                            <span className="flex items-center gap-0.5 ml-auto">
                              {p.platforms.slice(0, 4).map((pv) => {
                                const pl = getPlatform(pv);
                                if (!pl) return null;
                                return (
                                  <span
                                    key={pv}
                                    aria-label={pl.label}
                                    title={pl.label}
                                    className="h-2.5 w-2.5 rounded-sm ring-1 ring-white/70"
                                    style={{ backgroundColor: pl.color }}
                                  />
                                );
                              })}
                            </span>
                          )}
                        </div>
                        {driveLinks.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap">
                            {driveLinks.slice(0, 4).map((link, i) => (
                              <DriveLinkPreview
                                key={i}
                                url={link.url}
                                label={link.label}
                                className="opacity-90 hover:opacity-100 px-1.5 py-0.5 bg-white/15 text-white hover:bg-white/25 rounded text-[10px]"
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
                                    done ? "bg-white w-3" : isCurrent ? "bg-white/60 w-2.5" : "bg-white/25 w-2"
                                  }`}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  );
                })}
                {dayPosts.length > cardsBefore && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleExpanded(cell.date); }}
                    aria-label={expanded.has(cell.date) ? "Recolher postagens" : `Ver todas as ${dayPosts.length} postagens`}
                    aria-expanded={expanded.has(cell.date)}
                    className="w-full flex items-center justify-center gap-1 text-[10px] text-primary hover:bg-primary/10 rounded px-1 py-0.5 font-medium transition-colors"
                  >
                    {expanded.has(cell.date) ? (
                      <><ChevronUp className="h-3 w-3" /> recolher</>
                    ) : (
                      <><ChevronDown className="h-3 w-3" /> +{dayPosts.length - cardsBefore} mais</>
                    )}
                  </button>
                )}
                {dayEvents.map((ev) => (
                  <button
                    key={`ev-${ev.id}`}
                    onClick={(e) => { e.stopPropagation(); onSelectEvent?.(ev); }}
                    className="w-full text-left text-[11px] leading-tight rounded px-2 py-1 border border-warning/60 bg-warning/15 text-warning-foreground hover:bg-warning/25 transition-colors flex items-center gap-1.5"
                    title={`Evento: ${ev.title}${ev.time ? " • " + ev.time.slice(0,5) : ""}`}
                  >
                    <CalendarClock className="h-3 w-3 shrink-0" aria-hidden />
                    {ev.time && <span className="font-semibold tabular-nums">{ev.time.slice(0,5)}</span>}
                    <span className="truncate flex-1">{ev.title}</span>
                  </button>
                ))}
                {dayDaily.map((it) => {
                  const meta = KIND_META[it.kind];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={`d-${it.id}`}
                      onClick={(e) => { e.stopPropagation(); onSelectDaily?.(it); }}
                      className={`w-full text-left text-[11px] leading-tight rounded px-2 py-1 border border-border ${meta.tint} hover:brightness-95 transition flex items-center gap-1.5`}
                      title={`${meta.label}: ${it.title} · ${it.progress}%`}
                    >
                      <Icon className={`h-3 w-3 shrink-0 ${meta.accent}`} aria-hidden />
                      <span className={`font-medium truncate flex-1 ${it.progress >= 100 ? "line-through opacity-70" : ""}`}>{it.title}</span>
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

