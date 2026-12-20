import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, ChevronDown, ChevronUp, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { colorFor, statusColor, statusLabel, sortByTime, PODCAST_STAGE_LABEL, PODCAST_STAGE_ICON, type Post } from "@/lib/posts";
import { getPlatform } from "@/lib/platforms";
import { KIND_META, type DailyItem } from "@/lib/daily";
import type { EventItem } from "@/lib/events";
import { localDateISO } from "@/lib/task-core";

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
}

const WEEKDAY_LONG = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const MONTH_LONG = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/**
 * Mobile agenda: chronological list of days in the selected month with their
 * posts. Replaces the unusable 7-column grid at phone widths.
 */
export function MobileAgenda({ posts, events = [], dailyItems = [], currentMonth, colorBy, onSelectPost, onSelectEvent, onSelectDaily, onCreateAt }: Props) {

  const listRef = useRef<HTMLUListElement>(null);
  const [collapsedPast, setCollapsedPast] = useState(true);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const todayEl = list.querySelector<HTMLElement>('[data-today="true"]');
    if (!todayEl) return;
    const raf = requestAnimationFrame(() => {
      todayEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => cancelAnimationFrame(raf);
  }, [currentMonth]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date();
  const todayStr = localDateISO(today);

  const grouped = useMemo(() => {
    const byDate: Record<string, Post[]> = {};
    for (const p of posts) (byDate[p.date] ||= []).push(p);
    for (const k of Object.keys(byDate)) byDate[k] = sortByTime(byDate[k]);

    const evByDate: Record<string, EventItem[]> = {};
    for (const e of events) (evByDate[e.date] ||= []).push(e);
    for (const k of Object.keys(evByDate)) {
      evByDate[k].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
    }

    const daByDate: Record<string, DailyItem[]> = {};
    for (const it of dailyItems) (daByDate[it.date] ||= []).push(it);

    const days: { date: string; day: number; posts: Post[]; events: EventItem[]; daily: DailyItem[]; past: boolean; isToday: boolean }[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      const date = localDateISO(dateObj);
      days.push({
        date,
        day: d,
        posts: byDate[date] || [],
        events: evByDate[date] || [],
        daily: daByDate[date] || [],
        past: date < todayStr,
        isToday: date === todayStr,
      });
    }
    return days;
  }, [posts, events, dailyItems, year, month, daysInMonth, todayStr]);

  const upcoming = grouped.filter((d) => !d.past || d.isToday || d.events.length || d.daily.length);
  const past = grouped.filter((d) => d.past && !d.isToday);


  const renderDay = (d: (typeof grouped)[number]) => {
    const dateObj = new Date(year, month, d.day);
    const weekday = WEEKDAY_LONG[dateObj.getDay()];
    const monthTag = MONTH_LONG[month];
    return (
      <li key={d.date} data-today={d.isToday ? true : undefined} className={`rounded-lg border ${d.isToday ? "border-primary/60 bg-primary/5" : "bg-card"} overflow-hidden`}>
        <div className="flex items-center gap-3 px-3 py-2 border-b bg-muted/30">
          <div className={`flex flex-col items-center justify-center w-11 h-11 rounded-md shrink-0 ${d.isToday ? "bg-primary text-primary-foreground" : "bg-background border"}`}>
            <span className="text-[10px] uppercase leading-none opacity-80">{monthTag}</span>
            <span className="text-lg font-bold leading-none">{d.day}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium first-letter:uppercase truncate">{weekday}{d.isToday && " · hoje"}</div>
            <div className="text-[11px] text-muted-foreground">
              {(() => {
                const parts: string[] = [];
                if (d.posts.length) parts.push(`${d.posts.length} postage${d.posts.length === 1 ? "m" : "ns"}`);
                if (d.events.length) parts.push(`${d.events.length} evento${d.events.length > 1 ? "s" : ""}`);
                if (d.daily.length) parts.push(`${d.daily.length} checklist${d.daily.length > 1 ? "s" : ""}`);
                return parts.length ? parts.join(" · ") : "Sem lançamentos";
              })()}
            </div>

          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 shrink-0"
            aria-label={`Adicionar postagem em ${d.date}`}
            onClick={() => onCreateAt(d.date)}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {d.posts.length > 0 && (
          <ul className="divide-y">
            {d.posts.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelectPost(p)}
                  className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 hover:bg-accent/40 transition-colors ${p.completed ? "opacity-70" : ""}`}
                >
                  <span
                    aria-hidden
                    className="h-9 w-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: colorFor(p, colorBy) }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium">
                      {p.completed && <span aria-hidden>✓</span>}
                      {p.podcast_stage && (
                        <span
                          aria-label={`Podcast: ${PODCAST_STAGE_LABEL[p.podcast_stage]}`}
                          title={`Podcast · ${PODCAST_STAGE_LABEL[p.podcast_stage]}`}
                          className="shrink-0 text-[11px] leading-none"
                        >
                          {PODCAST_STAGE_ICON[p.podcast_stage]}
                        </span>
                      )}
                      {p.time && <span className="tabular-nums text-muted-foreground">{p.time.slice(0, 5)}</span>}
                      <span className={`truncate ${p.completed ? "line-through" : ""}`}>{p.title}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span
                        aria-hidden
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: statusColor(p.status) }}
                      />
                      <span>{p.type}</span>
                      <span aria-hidden>·</span>
                      <span>{statusLabel(p.status)}</span>
                      {p.platforms && p.platforms.length > 0 && (
                        <>
                          <span aria-hidden>·</span>
                          <span className="flex items-center gap-0.5">
                            {p.platforms.slice(0, 4).map((pv) => {
                              const pl = getPlatform(pv);
                              if (!pl) return null;
                              const Icon = pl.icon;
                              return (
                                <span
                                  key={pv}
                                  title={pl.label}
                                  className="h-3.5 w-3.5 rounded-sm flex items-center justify-center text-white"
                                  style={{ backgroundColor: pl.color }}
                                >
                                  <Icon className="h-2.5 w-2.5" />
                                </span>
                              );
                            })}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
        {(d.events.length > 0 || d.daily.length > 0) && (
          <ul className="divide-y">
            {d.events.map((ev) => (
              <li key={`ev-${ev.id}`}>
                <button
                  type="button"
                  onClick={() => onSelectEvent?.(ev)}
                  className="w-full text-left px-3 py-2.5 flex items-center gap-2.5 hover:bg-accent/40 transition-colors"
                >
                  <span aria-hidden className="h-9 w-1.5 rounded-full shrink-0 bg-warning" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium">
                      <CalendarClock className="h-3.5 w-3.5 text-warning" aria-hidden />
                      {ev.time && <span className="tabular-nums text-muted-foreground">{ev.time.slice(0,5)}</span>}
                      <span className="truncate">{ev.title}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                      Evento{ev.location ? ` · ${ev.location}` : ""}
                    </div>
                  </div>
                </button>
              </li>
            ))}
            {d.daily.map((it) => {
              const meta = KIND_META[it.kind];
              const Icon = meta.icon;
              return (
                <li key={`d-${it.id}`}>
                  <button
                    type="button"
                    onClick={() => onSelectDaily?.(it)}
                    className="w-full text-left px-3 py-2.5 flex items-center gap-2.5 hover:bg-accent/40 transition-colors"
                  >
                    <span aria-hidden className={`h-9 w-1.5 rounded-full shrink-0 ${meta.tint}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[13px] font-medium">
                        <Icon className={`h-3.5 w-3.5 ${meta.accent}`} aria-hidden />
                        <span className={`truncate ${it.progress >= 100 ? "line-through opacity-70" : ""}`}>{it.title}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                        {meta.label} · {it.progress}%
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

      </li>
    );
  };

  const monthHasNothing = posts.length === 0 && events.length === 0 && dailyItems.length === 0;

  return (
    <div className="space-y-3">
      {monthHasNothing && (
        <div className="rounded-xl border bg-card p-6 text-center space-y-3">
          <div className="text-3xl" aria-hidden>✨</div>
          <div>
            <p className="text-sm font-semibold">Mês em branco por aqui</p>
            <p className="text-xs text-muted-foreground mt-1">
              Toque no <Plus className="inline h-3 w-3 align-[-2px]" /> em qualquer dia para começar seu primeiro lançamento.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => onCreateAt(todayStr)}
            className="mx-auto"
          >
            <Plus className="h-4 w-4 mr-1.5" /> Criar postagem de hoje
          </Button>
        </div>
      )}
      {past.length > 0 && (
        <button
          type="button"
          onClick={() => setCollapsedPast((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground border rounded-md py-2 hover:bg-accent/40 transition-colors"
          aria-expanded={!collapsedPast}
        >
          {collapsedPast ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          {collapsedPast ? `Mostrar dias anteriores do mês (${past.length})` : "Ocultar dias anteriores"}
        </button>
      )}
      <ul ref={listRef} className="space-y-3">
        {!collapsedPast && past.map(renderDay)}
        {upcoming.map(renderDay)}
      </ul>
    </div>
  );
}
