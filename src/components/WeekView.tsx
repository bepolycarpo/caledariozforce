import { useState } from "react";
import { CalendarClock } from "lucide-react";
import { colorFor, type Post } from "@/lib/posts";
import { KIND_META, type DailyItem } from "@/lib/daily";
import type { EventItem } from "@/lib/events";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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


function ymd(d: Date) { return d.toISOString().slice(0, 10); }

export function WeekView({ posts, events = [], dailyItems = [], weekStart, colorBy, onSelectPost, onSelectEvent, onSelectDaily, onCreateAt }: Props) {
  const [dragId, setDragId] = useState<string | null>(null);

  const days: Date[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
  const dayStrs = days.map(ymd);
  const todayStr = new Date().toISOString().slice(0, 10);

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
    if (data) supabase.functions.invoke("sync-google-calendar", { body: { action: "upsert", post: data } }).catch(() => {});
  };

  const postTop = (p: Post) => {
    const [h, m] = (p.time ?? "00:00").split(":").map(Number);
    const totalMin = (h - HOURS[0]) * 60 + m;
    return (totalMin / 60) * 40; // 40px per hour
  };

  return (
    <div className="bg-card rounded-lg border overflow-hidden">
      <div className="grid" style={{ gridTemplateColumns: "60px repeat(7, 1fr)" }}>
        <div className="border-b border-r bg-muted/40" />
        {days.map((d, i) => {
          const ds = dayStrs[i];
          const isToday = ds === todayStr;
          return (
            <button
              key={ds}
              onClick={() => onCreateAt(ds)}
              className="border-b border-r last:border-r-0 px-2 py-2 text-center hover:bg-accent/40"
            >
              <div className="text-[10px] uppercase text-muted-foreground">{WEEKDAYS[d.getDay()]}</div>
              <div className={`text-sm font-semibold ${isToday ? "text-primary" : ""}`}>{d.getDate()}</div>
            </button>
          );
        })}

        {/* all-day row */}
        <div className="text-[10px] text-muted-foreground border-r border-b p-1 text-right pr-2">Dia inteiro</div>
        {dayStrs.map((ds) => (
          <div
            key={`ad-${ds}`}
            onDragOver={(e) => { e.preventDefault(); }}
            onDrop={() => handleDrop(ds)}
            className="border-r border-b last:border-r-0 p-1 min-h-[40px] space-y-1"
          >
            {allDayByDay[ds].map((p) => (
              <button
                key={p.id}
                draggable
                onDragStart={() => setDragId(p.id)}
                onDragEnd={() => setDragId(null)}
                onClick={() => onSelectPost(p)}
                className={`w-full text-left text-[11px] truncate rounded px-1.5 py-1 text-white ${p.completed ? "opacity-60" : ""}`}
                style={{ backgroundColor: colorFor(p, colorBy) }}
                title={p.completed ? `${p.title} (concluído)` : p.title}
              >
                {p.completed && <span aria-hidden className="mr-1">✓</span>}
                <span className={p.completed ? "line-through" : ""}>{p.title}</span>
              </button>
            ))}
            {eventsByDay[ds].map((ev) => (
              <button
                key={`ev-${ev.id}`}
                onClick={() => onSelectEvent?.(ev)}
                className="w-full text-left text-[11px] truncate rounded px-1.5 py-1 border border-warning/60 bg-warning/15 hover:bg-warning/25 flex items-center gap-1"
                title={`Evento: ${ev.title}${ev.time ? " • " + ev.time.slice(0,5) : ""}`}
              >
                <CalendarClock className="h-3 w-3 shrink-0" aria-hidden />
                {ev.time && <span className="font-semibold tabular-nums">{ev.time.slice(0,5)}</span>}
                <span className="truncate">{ev.title}</span>
              </button>
            ))}
            {dailyByDay[ds].map((it) => {
              const meta = KIND_META[it.kind];
              const Icon = meta.icon;
              return (
                <button
                  key={`d-${it.id}`}
                  onClick={() => onSelectDaily?.(it)}
                  className={`w-full text-left text-[11px] truncate rounded px-1.5 py-1 border border-border ${meta.tint} flex items-center gap-1`}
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


        {/* hours rows */}
        {HOURS.map((h) => (
          <div key={`h-${h}`} className="contents">
            <div className="text-[10px] text-muted-foreground border-r p-1 text-right pr-2 h-10">{String(h).padStart(2, "0")}:00</div>
            {dayStrs.map((ds) => (
              <div
                key={`${ds}-${h}`}
                onDragOver={(e) => { e.preventDefault(); }}
                onDrop={() => handleDrop(ds)}
                className="relative border-r border-b last:border-r-0 h-10 hover:bg-accent/20"
              />
            ))}
          </div>
        ))}
      </div>

      {/* Timed events overlay */}
      <div className="grid relative" style={{ gridTemplateColumns: "60px repeat(7, 1fr)", marginTop: -HOURS.length * 40 }}>
        <div />
        {dayStrs.map((ds) => {
          const timed = byDay[ds].filter((p) => p.time);
          return (
            <div key={`overlay-${ds}`} className="relative" style={{ height: HOURS.length * 40 }}>
              {timed.map((p) => (
                <button
                  key={p.id}
                  draggable
                  onDragStart={() => setDragId(p.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onSelectPost(p)}
                  className={`absolute left-1 right-1 rounded px-1.5 py-1 text-[11px] text-white text-left truncate shadow ${p.completed ? "opacity-60" : ""}`}
                  style={{ top: postTop(p), height: 36, backgroundColor: colorFor(p, colorBy) }}
                  title={`${p.time?.slice(0,5)} ${p.title}${p.completed ? " (concluído)" : ""}`}
                >
                  {p.completed && <span aria-hidden className="mr-1">✓</span>}
                  <span className="font-semibold mr-1">{p.time?.slice(0,5)}</span>
                  <span className={p.completed ? "line-through" : ""}>{p.title}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
