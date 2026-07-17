import { memo } from "react";
import { CircleAlert, CircleCheck, CircleDashed, CirclePlay } from "lucide-react";
import type { DailyKpis, DateFilter, StatusFilter } from "@/components/daily/types";

interface KpiCardProps {
  label: string;
  value: number;
  Icon: typeof CircleAlert;
  tint: string;
  accent: string;
  active: boolean;
  onClick: () => void;
}

const KpiCard = memo(function KpiCard({ label, value, Icon, tint, accent, active, onClick }: KpiCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-lg border bg-gradient-to-br ${tint} p-3 hover:shadow-md transition group ${
        active ? "ring-2 ring-primary/60 border-primary/50" : "border-border"
      }`}
    >
      <div className="flex items-center justify-between mb-1">
        <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</span>
        <Icon className={`h-4 w-4 ${accent}`} />
      </div>
      <div className="text-2xl font-bold tabular-nums">{value}</div>
    </button>
  );
});

interface Props {
  kpis: DailyKpis;
  statusFilter: StatusFilter;
  dateFilter: DateFilter;
  onToggleStatus: (v: StatusFilter) => void;
  onToggleDate: (v: DateFilter) => void;
}

function DailySummaryBase({ kpis, statusFilter, dateFilter, onToggleStatus, onToggleDate }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      <KpiCard
        label="Em andamento"
        value={kpis.inProgress}
        Icon={CirclePlay}
        active={statusFilter === "in_progress"}
        tint="from-sky-500/15 to-transparent"
        accent="text-sky-600 dark:text-sky-400"
        onClick={() => onToggleStatus(statusFilter === "in_progress" ? "all" : "in_progress")}
      />
      <KpiCard
        label="Próximos 7 dias"
        value={kpis.upcoming}
        Icon={CircleDashed}
        active={dateFilter === "upcoming"}
        tint="from-indigo-500/15 to-transparent"
        accent="text-indigo-600 dark:text-indigo-400"
        onClick={() => onToggleDate(dateFilter === "upcoming" ? "all" : "upcoming")}
      />
      <KpiCard
        label="Atrasados"
        value={kpis.overdue}
        Icon={CircleAlert}
        active={statusFilter === "overdue"}
        tint="from-destructive/15 to-transparent"
        accent="text-destructive"
        onClick={() => onToggleStatus(statusFilter === "overdue" ? "all" : "overdue")}
      />
      <KpiCard
        label="Concluídos"
        value={kpis.done}
        Icon={CircleCheck}
        active={statusFilter === "done"}
        tint="from-emerald-500/15 to-transparent"
        accent="text-emerald-600 dark:text-emerald-400"
        onClick={() => onToggleStatus(statusFilter === "done" ? "all" : "done")}
      />
    </div>
  );
}

export const DailySummary = memo(DailySummaryBase);
