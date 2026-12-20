import { useState } from "react";
import { CalendarClock, FileText } from "lucide-react";
import { colorFor, type Post } from "@/lib/posts";
import { KIND_META, type DailyItem } from "@/lib/daily";
import type { EventItem } from "@/lib/events";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createLogger } from "@/lib/logger";
import { localDateISO } from "@/lib/task-core";

const log = createLogger("week-view");

interface Props {
  posts: Post[];
  events?: EventItem[];
  dailyItems?: DailyItem[];
  weekStart: Date; // Sunday
  colorBy: "type" | "status";
  onSelectPost: (p: Post) => void;
  onSelectEvent?: (e: EventItem) => void;
  onSelectDaily?: (d: DailyItem) => void;
  onCreateAt: (date: string) => void;
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 06h..21h
const HOUR_H = 56; // px per hour row
const TIME_COL = 64; // px width for time gutter


function ymd(d: Date) { return localDateISO(d); }

export function WeekView({ posts, events = [], dailyItems = [], weekStart, colorBy, onSelectPost, onSelectEvent, onSelectDaily, onCreateAt }: Props) {
  const [dragId, setDragId] = useState<string | null>(null);

  const days: Date[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
  const dayStrs = days.map(ymd);
  const todayStr = localDateISO();

  const byDay: Record<string, Post[]> = {};
  for (const d of dayStrs) byDay[d] = [];
  for (const p of posts) if (byDay[p.date]) byDay[p.date].push(p);

  const eventsByDay: Record<string, EventItem[]> = {};
  const dailyByDay: Record<string, DailyItem[]> = {};
  for (const d of dayStrs) { eventsByDay[d] = []; dailyByDay[d] = []; }
  for (const e of events) if (eventsByDay[e.date]) eventsByDay[e.date].push(e);
  for (const it of dailyItems) if (dailyByDay[it.date]) dailyByDay[it.date].push(it);



  const allDayByDay: Record<string, Post[]> = {};
  for (const d of dayStrs) allDayByDay[d] = byDay[d].filter((p) => !p.time);

  const handleDrop = async (date: string) => {
    if (!dragId) return;
    const post = posts.find((p) => p.id === dragId);
    setDragId(null);
    if (!post || post.date === date) return;
    const { data, error } = await supabase.from("posts").update({ date }).eq("id", post.id).select().single();
    if (error) { toast.error("Não foi possível mover"); return; }
    toast.success("Postagem movida");
    if (data) supabase.functions.invoke("sync-google-calendar", { body: { action: "upsert", post: data } }).catch((e) => log.warn("gcal upsert failed", e));
  };

  const postTop = (p: Post) => {
    const [h, m] = (p.time ?? "00:00").split(":").map(Number);
    const totalMin = (h - HOURS[0]) * 60 + m;
    return (totalMin / 60) * HOUR_H;
  };


  return (
    <div className="bg-card rounded-2xl border border-border/70 overflow-hidden shadow-premium">
      <div className="grid" style={{ gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))` }}>
        {/* Header row */}
        <div className="border-b border-r bg-muted/40" />
        {days.map((d, i) => {
          const ds = dayStrs[i];
          const isToday = ds === todayStr;
          return (
            <button
              key={ds}
              onClick={() => onCreateAt(ds)}
              className="border-b border-r last:border-r-0 px-2 py-2.5 text-center hover:bg-accent/40 transition-colors"
            >
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{WEEKDAYS[d.getDay()]}</div>
              <div className={`font-display text-base font-semibold tabular-nums ${isToday ? "text-primary-foreground bg-primary rounded-full w-7 h-7 flex items-center justify-center mx-auto mt-0.5" : "mt-0.5"}`}>{d.getDate()}</div>
            </button>
          );
        })}

        {/* all-day row */}
        <div className="text-[10px] text-muted-foreground border-r border-b py-1.5 pr-2 text-right uppercase tracking-wider font-semibold flex items-start justify-end">Dia inteiro</div>
        {dayStrs.map((ds) => (
          <div
            key={`ad-${ds}`}
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={() => handleDrop(ds)}
            className="border-r border-b last:border-r-0 p-1.5 min-h-[44px] space-y-1"
          >
            {allDayByDay[ds].map((p) => (
              <button
                key={p.id}
                draggable
                onDragStart={() => setDragId(p.id)}
                onDragEnd={() => setDragId(null)}
                onClick={() => onSelectPost(p)}
                className={`w-full text-left text-[11px] truncate rounded-md px-2 py-1 text-white shadow-xs ${p.completed ? "opacity-60" : ""}`}
                style={{ backgroundColor: colorFor(p, colorBy) }}
                title={p.completed ? `${p.title} (concluído)` : p.title}
              >
                {p.completed && <span aria-hidden className="mr-1">✓</span>}
                <span className={p.completed ? "line-through" : ""}>{p.title}</span>
                {p.script_id && <FileText className="inline h-3 w-3 ml-1 opacity-90" aria-label="Roteiro vinculado" />}
              </button>
            ))}
            {eventsByDay[ds].map((ev) => (
              <button
                key={`ev-${ev.id}`}
                onClick={() => onSelectEvent?.(ev)}
                className="w-full text-left text-[11px] truncate rounded-md px-2 py-1 border border-warning/60 bg-warning/15 hover:bg-warning/25 flex items-center gap-1.5"
                title={`Evento: ${ev.title}${ev.time ? " • " + ev.time.slice(0,5) : ""}`}
              >
                <CalendarClock className="h-3 w-3 shrink-0" aria-hidden />
                {ev.time && <span className="font-semibold tabular-nums">{ev.time.slice(0,5)}</span>}
                <span className="truncate flex-1">{ev.title}</span>
              </button>
            ))}
            {dailyByDay[ds].map((it) => {
              const meta = KIND_META[it.kind];
              const Icon = meta.icon;
              return (
                <button
                  key={`d-${it.id}`}
                  onClick={() => onSelectDaily?.(it)}
                  className={`w-full text-left text-[11px] truncate rounded-md px-2 py-1 border border-border ${meta.tint} flex items-center gap-1.5`}
                  title={`${meta.label}: ${it.title} · ${it.progress}%`}
                >
                  <Icon className={`h-3 w-3 shrink-0 ${meta.accent}`} aria-hidden />
                  <span className={`truncate flex-1 ${it.progress >= 100 ? "line-through opacity-70" : ""}`}>{it.title}</span>
                  <span className="tabular-nums text-[10px] text-muted-foreground shrink-0">{it.progress}%</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Timed grid: gutter with labels-on-line + day columns with absolute-positioned events */}
      <div className="relative grid" style={{ gridTemplateColumns: `${TIME_COL}px repeat(7, minmax(0, 1fr))`, height: HOURS.length * HOUR_H }}>
        {/* Time gutter */}
        <div className="relative border-r">
          {HOURS.map((h, idx) => (
            <div
              key={`t-${h}`}
              className="absolute right-2 -translate-y-1/2 text-[10px] font-medium text-muted-foreground tabular-nums"
              style={{ top: idx * HOUR_H }}
            >
              {idx === 0 ? "" : `${String(h).padStart(2, "0")}:00`}
            </div>
          ))}
        </div>

        {/* Day columns */}
        {dayStrs.map((ds) => {
          const timed = byDay[ds].filter((p) => p.time);
          return (
            <div key={`col-${ds}`} className="relative border-r last:border-r-0">
              {/* Hour gridlines */}
              {HOURS.map((h, idx) => (
                <div
                  key={`gl-${ds}-${h}`}
                  onDragOver={(e) => { e.preventDefault(); }}
                  onDrop={() => handleDrop(ds)}
                  className="absolute inset-x-0 border-t border-border/60 hover:bg-accent/20"
                  style={{ top: idx * HOUR_H, height: HOUR_H }}
                />
              ))}
              {/* Timed posts */}
              {timed.map((p) => (
                <button
                  key={p.id}
                  draggable
                  onDragStart={() => setDragId(p.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onSelectPost(p)}
                  className={`absolute left-1.5 right-1.5 rounded-md px-2 py-1 text-[11px] text-white text-left shadow-premium-sm hover:shadow-premium transition-smooth overflow-hidden ${p.completed ? "opacity-60" : ""}`}
                  style={{ top: postTop(p) + 2, height: HOUR_H - 4, backgroundColor: colorFor(p, colorBy) }}
                  title={`${p.time?.slice(0,5)} ${p.title}${p.completed ? " (concluído)" : ""}`}
                >
                  <div className="flex items-center gap-1 min-w-0 leading-tight">
                    {p.completed && <span aria-hidden className="shrink-0">✓</span>}
                    <span className="font-semibold tabular-nums text-[10px] opacity-90">{p.time?.slice(0,5)}</span>
                  </div>
                  <div className={`truncate leading-tight mt-0.5 ${p.completed ? "line-through" : ""}`}>
                    {p.title}
                    {p.script_id && <FileText className="inline h-3 w-3 ml-1 opacity-90" aria-label="Roteiro vinculado" />}
                  </div>
                </button>

              ))}
            </div>
          );
        })}
      </div>
    </div>
  );

}
