import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Film,
  ListChecks,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import type { Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";
import type { DailyItem } from "@/lib/daily";
import { safeStorage } from "@/lib/safe-storage";
import { localDateISO } from "@/lib/task-core";

const COLLAPSE_KEY = "zforce:today-command-collapsed";

type Tone = "primary" | "destructive" | "editando" | "review" | "warning" | "success";

interface StatCardProps {
  icon: LucideIcon;
  value: number;
  label: string;
  hint?: string;
  tone: Tone;
  onClick?: () => void;
  emphasis?: boolean;
}

const TONE_STYLES: Record<Tone, { icon: string; badge: string; ring: string; glow: string }> = {
  primary: {
    icon: "text-primary",
    badge: "bg-primary/12 text-primary border-primary/25",
    ring: "hover:ring-primary/40",
    glow: "from-primary/10 via-transparent to-transparent",
  },
  destructive: {
    icon: "text-destructive",
    badge: "bg-destructive/12 text-destructive border-destructive/30",
    ring: "hover:ring-destructive/40",
    glow: "from-destructive/12 via-transparent to-transparent",
  },
  editando: {
    icon: "text-[hsl(var(--status-editando))]",
    badge: "bg-[hsl(var(--status-editando))]/12 text-[hsl(var(--status-editando))] border-[hsl(var(--status-editando))]/30",
    ring: "hover:ring-[hsl(var(--status-editando))]/40",
    glow: "from-[hsl(var(--status-editando))]/12 via-transparent to-transparent",
  },
  review: {
    icon: "text-[hsl(var(--status-edicao-finalizada))]",
    badge:
      "bg-[hsl(var(--status-edicao-finalizada))]/12 text-[hsl(var(--status-edicao-finalizada))] border-[hsl(var(--status-edicao-finalizada))]/30",
    ring: "hover:ring-[hsl(var(--status-edicao-finalizada))]/40",
    glow: "from-[hsl(var(--status-edicao-finalizada))]/12 via-transparent to-transparent",
  },
  warning: {
    icon: "text-warning",
    badge: "bg-warning/15 text-warning border-warning/30",
    ring: "hover:ring-warning/40",
    glow: "from-warning/12 via-transparent to-transparent",
  },
  success: {
    icon: "text-success",
    badge: "bg-success/12 text-success border-success/30",
    ring: "hover:ring-success/40",
    glow: "from-success/12 via-transparent to-transparent",
  },
};

function StatCard({ icon: Icon, value, label, hint, tone, onClick, emphasis }: StatCardProps) {
  const s = TONE_STYLES[tone];
  const clickable = !!onClick;
  const Cmp: any = clickable ? "button" : "div";
  const zero = value === 0;
  return (
    <Cmp
      type={clickable ? "button" : undefined}
      onClick={onClick}
      aria-label={clickable ? `${label}: ${value}` : undefined}
      className={`group relative overflow-hidden text-left rounded-2xl border p-3.5 sm:p-4 transition-all duration-200 ${
        clickable ? "cursor-pointer hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-offset hover:border-primary/60 ring-1 ring-transparent " + s.ring : ""
      } ${
        emphasis && value > 0
          ? "border-destructive/40 bg-destructive/5 shadow-[0_0_0_1px_hsl(var(--destructive)/0.15)]"
          : "border-border/70 bg-card"
      } ${zero ? "opacity-70" : ""}`}
    >
      {/* subtle premium glow */}
      <div
        aria-hidden
        className={`pointer-events-none absolute -top-16 -right-16 h-40 w-40 rounded-full bg-gradient-radial blur-2xl opacity-70 bg-gradient-to-br ${s.glow}`}
      />
      <div className="relative flex items-start justify-between gap-2">
        <span className={`inline-flex items-center justify-center h-9 w-9 rounded-xl border ${s.badge}`}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        {emphasis && value > 0 && (
          <span className="text-[9px] font-bold uppercase tracking-wider text-destructive bg-destructive/10 border border-destructive/30 rounded-full px-1.5 py-0.5 animate-pulse">
            Ação
          </span>
        )}
      </div>
      <div className="relative mt-3 flex items-baseline gap-1.5">
        <span className={`font-display text-3xl sm:text-[2rem] leading-none font-bold tabular-nums ${s.icon}`}>
          {value}
        </span>
      </div>
      <div className="relative mt-1.5">
        <div className="text-[13px] font-semibold text-foreground leading-tight">{label}</div>
        {hint && <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug truncate">{hint}</div>}
      </div>
      {clickable && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-primary/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
        />
      )}
    </Cmp>
  );
}

interface Props {
  posts: Post[];
  events: EventItem[];
  dailyItems: DailyItem[];
  onOpenToday: () => void;
  onOpenOverdue: () => void;
  onOpenEditing: () => void;
  onOpenAwaitingReview: () => void;
  onOpenUpcomingEvents: () => void;
  onOpenPendingDaily: () => void;
}

export function TodayCommandCenter({
  posts,
  events,
  dailyItems,
  onOpenToday,
  onOpenOverdue,
  onOpenEditing,
  onOpenAwaitingReview,
  onOpenUpcomingEvents,
  onOpenPendingDaily,
}: Props) {
  const todayStr = localDateISO();
  const in7 = localDateISO(new Date(Date.now() + 7 * 86400000));

  const data = useMemo(() => {
    const todayPosts = posts.filter((p) => p.date === todayStr);
    const todayPending = todayPosts.filter((p) => !p.completed);

    const overdue = posts.filter(
      (p) => p.date < todayStr && !p.completed && p.status !== "finalizado",
    );
    const editing = posts.filter((p) => p.status === "Editando" && !p.completed);
    const awaitingReview = posts.filter(
      (p) => p.status === "Edição finalizada" && !p.completed,
    );

    const upcomingEvents = events.filter((e) => e.date >= todayStr && e.date <= in7);
    const pendingDaily = dailyItems.filter((it) => (it.progress ?? 0) < 100);

    const nextEventLabel = upcomingEvents
      .slice()
      .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")))[0];

    return {
      todayCount: todayPosts.length,
      todayPendingCount: todayPending.length,
      overdueCount: overdue.length,
      editingCount: editing.length,
      awaitingReviewCount: awaitingReview.length,
      upcomingEventsCount: upcomingEvents.length,
      pendingDailyCount: pendingDaily.length,
      nextEventLabel,
    };
  }, [posts, events, dailyItems, todayStr, in7]);

  const nowLabel = new Date().toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const allZero =
    data.todayCount === 0 &&
    data.overdueCount === 0 &&
    data.editingCount === 0 &&
    data.awaitingReviewCount === 0 &&
    data.upcomingEventsCount === 0 &&
    data.pendingDailyCount === 0;

  const [collapsed, setCollapsed] = useState<boolean>(() => safeStorage.get(COLLAPSE_KEY) === "1");
  useEffect(() => {
    safeStorage.set(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  const totalPending =
    data.todayPendingCount +
    data.overdueCount +
    data.editingCount +
    data.awaitingReviewCount +
    data.upcomingEventsCount +
    data.pendingDailyCount;

  return (
    <section
      aria-label="Hoje na ZFORCE"
      className="exe-window relative overflow-hidden rounded-2xl bg-gradient-to-br from-card via-card to-primary/[0.06] p-4 sm:p-5 animate-fade-in"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-primary-glow/10 blur-3xl"
      />

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        aria-expanded={!collapsed}
        aria-controls="today-command-grid"
        className="relative w-full flex items-center justify-between gap-3 text-left rounded-xl -m-1 p-1 hover:bg-accent/30 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center h-8 w-8 rounded-xl bg-gradient-brand text-white shadow-glow">
            <Sparkles className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="label-caps text-[10px] text-brand-pink leading-none mb-1">STATS.EXE</div>
            <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight tracking-tight flex items-center gap-2">
              Hoje na ZFORCE
              {collapsed && totalPending > 0 && (
                <span className="inline-flex items-center rounded-full bg-primary/12 text-primary border border-primary/25 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">
                  {totalPending}
                </span>
              )}
            </h2>
            <p className="text-[11px] text-muted-foreground first-letter:uppercase leading-tight">{nowLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allZero ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-success border border-success/30 bg-success/10 rounded-full px-2.5 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Tudo em dia
            </span>
          ) : (
            data.nextEventLabel && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground max-w-[40vw] truncate">
                Próximo evento:{" "}
                <span className="font-medium text-foreground truncate">
                  {data.nextEventLabel.title}
                </span>
              </span>
            )
          )}
          <span
            aria-hidden
            className={`inline-flex items-center justify-center h-7 w-7 rounded-full border border-border/70 bg-background/60 text-muted-foreground transition-transform ${
              collapsed ? "" : "rotate-180"
            }`}
          >
            <ChevronDown className="h-4 w-4" />
          </span>
        </div>
      </button>

      {!collapsed && (
        <div
          id="today-command-grid"
          className="relative mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 animate-fade-in"
        >
          <StatCard
            icon={CalendarClock}
            value={data.todayCount}
            label="Postagens de hoje"
            hint={
              data.todayCount === 0
                ? "Sem postagens hoje"
                : `${data.todayPendingCount} pendente${data.todayPendingCount === 1 ? "" : "s"}`
            }
            tone="primary"
            onClick={onOpenToday}
          />
          <StatCard
            icon={AlertTriangle}
            value={data.overdueCount}
            label="Atrasadas"
            hint={data.overdueCount === 0 ? "Nada atrasado" : "Precisam de atenção"}
            tone="destructive"
            emphasis
            onClick={onOpenOverdue}
          />
          <StatCard
            icon={Film}
            value={data.editingCount}
            label="Em edição"
            hint="Status: Editando"
            tone="editando"
            onClick={onOpenEditing}
          />
          <StatCard
            icon={ClipboardList}
            value={data.awaitingReviewCount}
            label="Aguardando revisão"
            hint="Edição finalizada"
            tone="review"
            onClick={onOpenAwaitingReview}
          />
          <StatCard
            icon={CalendarClock}
            value={data.upcomingEventsCount}
            label="Eventos próximos"
            hint="Próximos 7 dias"
            tone="warning"
            onClick={onOpenUpcomingEvents}
          />
          <StatCard
            icon={ListChecks}
            value={data.pendingDailyCount}
            label="Dia a Dia"
            hint="Itens pendentes"
            tone="success"
            onClick={onOpenPendingDaily}
          />
        </div>
      )}
    </section>
  );
}
