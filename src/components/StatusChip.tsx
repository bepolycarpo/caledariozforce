import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clapperboard,
  Eye,
  Lightbulb,
  PenLine,
  Radio,
  Rocket,
  Scissors,
  type LucideIcon,
} from "lucide-react";
import { getDisplayStatus, type Post } from "@/lib/posts";

const ICON_BY_REAL: Record<string, LucideIcon> = {
  Ideia: Lightbulb,
  Roteiro: PenLine,
  Produção: Clapperboard,
  Editando: Scissors,
  "Edição finalizada": Eye,
  Agendado: CalendarClock,
  Publicado: CheckCircle2,
};

interface Props {
  post: Pick<Post, "date" | "status" | "completed">;
  size?: "sm" | "md";
  className?: string;
}

export function StatusChip({ post, size = "sm", className = "" }: Props) {
  const meta = getDisplayStatus(post);
  const Icon: LucideIcon = meta.overdue
    ? AlertTriangle
    : post.completed
      ? Rocket
      : ICON_BY_REAL[meta.real] ?? Radio;

  const pad = size === "md" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[10px]";
  const iconSize = size === "md" ? "h-3.5 w-3.5" : "h-3 w-3";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold leading-none whitespace-nowrap animate-scale-in ${pad} ${
        meta.overdue ? "animate-pulse" : ""
      } ${className}`}
      style={{
        color: meta.color,
        backgroundColor: meta.overdue
          ? "hsl(var(--destructive) / 0.12)"
          : `color-mix(in oklab, ${meta.color} 14%, transparent)`,
        borderColor: meta.overdue
          ? "hsl(var(--destructive) / 0.35)"
          : `color-mix(in oklab, ${meta.color} 35%, transparent)`,
      }}
      title={meta.overdue ? `Atrasado · ${meta.real}` : meta.label}
    >
      <Icon className={iconSize} aria-hidden />
      {meta.label}
    </span>
  );
}
