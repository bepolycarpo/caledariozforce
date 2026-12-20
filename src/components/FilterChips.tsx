import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { POST_STATUSES } from "@/lib/posts";
import type { Post } from "@/lib/posts";
import { useMemo, useState } from "react";

interface Props {
  posts: Post[]; // scope for counts (e.g., current month posts)
  filterStatus: string;
  onFilterStatusChange: (v: string) => void;
  filterCompleted: string;
  onFilterCompletedChange: (v: string) => void;
}

export function FilterChips({ posts, filterStatus, onFilterStatusChange, filterCompleted, onFilterCompletedChange }: Props) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of posts) m.set(p.status, (m.get(p.status) || 0) + 1);
    return m;
  }, [posts]);

  // Os 10 status ficam recolhidos atrás de um botão: a tela abre limpa e o
  // calendário sobe. O status escolhido continua visível mesmo recolhido.
  const [showStatuses, setShowStatuses] = useState(false);
  const visibleStatuses = showStatuses
    ? POST_STATUSES
    : POST_STATUSES.filter((s) => s.value === filterStatus);

  const openCount = posts.filter((p) => !p.completed).length;
  const doneCount = posts.filter((p) => p.completed).length;

  return (
    <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 no-print overflow-x-auto sm:overflow-visible -mx-1 px-1 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">

      <ChipButton
        active={filterCompleted === "all" && filterStatus === "all"}
        onClick={() => { onFilterStatusChange("all"); onFilterCompletedChange("all"); }}
        label={`Todos (${posts.length})`}
      />
      <ChipButton
        active={filterCompleted === "open"}
        onClick={() => onFilterCompletedChange(filterCompleted === "open" ? "all" : "open")}
        label={`Pendentes (${openCount})`}
        tone="warning"
      />
      <ChipButton
        active={filterCompleted === "done"}
        onClick={() => onFilterCompletedChange(filterCompleted === "done" ? "all" : "done")}
        label={`Concluídos (${doneCount})`}
        tone="success"
      />

      <span className="mx-1 h-4 w-px bg-border hidden sm:inline-block" />

      <button
        type="button"
        aria-expanded={showStatuses}
        onClick={() => setShowStatuses((v) => !v)}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-semibold hover:bg-muted/60"
      >
        <SlidersHorizontal className="h-3 w-3" /> Status
        <ChevronDown className={`h-3 w-3 transition-transform ${showStatuses ? "rotate-180" : ""}`} />
      </button>

      {visibleStatuses.map((s) => {
        const c = counts.get(s.value) || 0;
        const active = filterStatus === s.value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={active}
            onClick={() => onFilterStatusChange(active ? "all" : s.value)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              active
                ? "border-transparent text-white shadow-sm"
                : c === 0
                  ? "border-border/60 text-muted-foreground/60 hover:bg-muted/40"
                  : "border-border hover:bg-muted/60"
            }`}
            style={active ? { backgroundColor: `hsl(var(--${s.color}))` } : undefined}
          >
            <span
              className="h-2 w-2 rounded-full shrink-0"
              style={{ backgroundColor: active ? "rgba(255,255,255,0.85)" : `hsl(var(--${s.color}))` }}
            />
            {s.label} <span className="tabular-nums opacity-80">{c}</span>
          </button>
        );
      })}

      {(filterStatus !== "all" || filterCompleted !== "all") && (
        <button
          type="button"
          onClick={() => { onFilterStatusChange("all"); onFilterCompletedChange("all"); }}
          className="inline-flex items-center gap-1 rounded-full border border-dashed px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted/60"
          aria-label="Limpar filtros"
        >
          <X className="h-3 w-3" /> Limpar
        </button>
      )}
    </div>
  );
}

function ChipButton({ active, onClick, label, tone }: { active: boolean; onClick: () => void; label: string; tone?: "success" | "warning" }) {
  const toneClass =
    active && tone === "success" ? "bg-success text-success-foreground border-transparent"
    : active && tone === "warning" ? "bg-primary text-primary-foreground border-transparent"
    : active ? "bg-foreground text-background border-transparent"
    : "border-border hover:bg-muted/60 text-foreground";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${toneClass}`}
    >
      {label}
    </button>
  );
}
