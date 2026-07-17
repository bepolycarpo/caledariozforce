import { memo } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Pencil,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  GUILD_TASK_PRIORITY_LABEL,
  GUILD_TASK_STATUS_COLOR,
  GUILD_TASK_STATUS_LABEL,
  isActionable,
  nextMemberTransition,
  xpForCompletion,
  type GuildTask,
  type GuildTaskPriority,
} from "@/lib/guild-tasks";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";

interface Props {
  task: GuildTask;
  assigneeName: string;
  canManage: boolean;
  isMine: boolean;
  onAdvance: (task: GuildTask) => Promise<void>;
  onEdit: (task: GuildTask) => void;
  onCancel: (task: GuildTask) => void;
  onDelete: (task: GuildTask) => void;
  disabled?: boolean;
}

const PRIORITY_BADGE: Record<GuildTaskPriority, string> = {
  urgent: "bg-destructive/15 text-destructive border-destructive/30",
  high: "bg-warning/15 text-warning border-warning/30",
  normal: "bg-muted text-muted-foreground",
  low: "bg-muted/60 text-muted-foreground/80",
};

function StatusIcon({ status }: { status: GuildTask["status"] }) {
  switch (status) {
    case "pending":
      return <Circle className="h-4 w-4" aria-hidden="true" />;
    case "in_progress":
      return <PlayCircle className="h-4 w-4" aria-hidden="true" />;
    case "completed":
      return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
    case "cancelled":
      return <XCircle className="h-4 w-4" aria-hidden="true" />;
  }
}

export const GuildTaskCard = memo(function GuildTaskCard({
  task,
  assigneeName,
  canManage,
  isMine,
  onAdvance,
  onEdit,
  onCancel,
  onDelete,
  disabled,
}: Props) {
  const transition = nextMemberTransition(task.status);
  const canAdvance = (isMine || canManage) && transition !== null && task.status !== "cancelled";
  const dueLabel = task.due_date
    ? format(new Date(task.due_date + "T00:00"), "d MMM", { locale: ptBR })
    : null;

  return (
    <article
      className={`rounded-xl border bg-card p-4 shadow-xs transition-smooth hover:shadow-premium-sm ${
        isActionable(task) ? "border-border/70" : "border-border/40 opacity-80"
      }`}
      aria-label={`Tarefa: ${task.title}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className={`gap-1 border ${GUILD_TASK_STATUS_COLOR[task.status]}`}
            >
              <StatusIcon status={task.status} />
              {GUILD_TASK_STATUS_LABEL[task.status]}
            </Badge>
            <Badge variant="outline" className={PRIORITY_BADGE[task.priority]}>
              {GUILD_TASK_PRIORITY_LABEL[task.priority]}
            </Badge>
            {dueLabel && (
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <Calendar className="h-3 w-3" /> {dueLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Sparkles className="h-3 w-3 text-primary" />
              +{xpForCompletion(task.priority)} XP
            </span>
          </div>
          <h3 className="text-sm font-semibold leading-snug text-foreground">
            {task.title}
          </h3>
          {task.description && (
            <p className="text-xs text-muted-foreground whitespace-pre-line line-clamp-4">
              {task.description}
            </p>
          )}
          <div className="pt-1 text-[11px] text-muted-foreground inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Para <span className="font-semibold text-foreground">{assigneeName}</span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5 border-t border-border/40 pt-3">
        {canAdvance && transition && (
          <Button
            size="sm"
            variant={transition.next === "completed" ? "default" : "outline"}
            onClick={() => onAdvance(task)}
            disabled={disabled}
          >
            {transition.next === "in_progress" ? (
              <PlayCircle className="h-4 w-4 mr-1.5" />
            ) : transition.next === "completed" ? (
              <CheckCircle2 className="h-4 w-4 mr-1.5" />
            ) : (
              <RotateCcw className="h-4 w-4 mr-1.5" />
            )}
            {transition.label}
          </Button>
        )}
        {canManage && (
          <>
            <Button size="sm" variant="ghost" onClick={() => onEdit(task)} disabled={disabled}>
              <Pencil className="h-4 w-4 mr-1" /> Editar
            </Button>
            {task.status !== "cancelled" && task.status !== "completed" && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onCancel(task)}
                disabled={disabled}
                className="text-muted-foreground"
              >
                <XCircle className="h-4 w-4 mr-1" /> Cancelar
              </Button>
            )}
            <ConfirmDeleteButton
              onConfirm={() => onDelete(task)}
              title="Excluir tarefa"
              description={`Excluir "${task.title}"? Essa ação não pode ser desfeita.`}
              triggerAriaLabel="Excluir tarefa"
              triggerLabel={<Trash2 className="h-4 w-4" />}
            />
          </>
        )}
      </div>
    </article>
  );
});
