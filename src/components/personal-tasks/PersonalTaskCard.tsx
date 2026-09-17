import { useState } from "react";
import { AlertTriangle, Calendar, CheckCircle2, Circle, Lock, MapPin, Phone, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatPersonalTaskSchedule,
  isPersonalTaskOverdue,
  PERSONAL_TASK_PRIORITY_LABEL,
  type PersonalTask,
} from "@/lib/personal-tasks";

interface Props {
  task: PersonalTask;
  onToggleComplete: (task: PersonalTask) => void | Promise<void>;
  onEdit: (task: PersonalTask) => void;
  onDelete?: (task: PersonalTask) => void | Promise<void>;
  busy?: boolean;
}

const PRIORITY_TONE: Record<PersonalTask["priority"], string> = {
  urgent: "bg-destructive/15 text-destructive border-destructive/30",
  high: "bg-warning/15 text-warning border-warning/30",
  normal: "bg-muted text-muted-foreground",
  low: "bg-muted/60 text-muted-foreground",
};

export function PersonalTaskCard({ task, onToggleComplete, onEdit, onDelete, busy }: Props) {
  const [expanded, setExpanded] = useState(false);
  const isDone = task.status === "completed";
  const overdue = isPersonalTaskOverdue(task);

  return (
    <article
      className={`rounded-xl border bg-card p-3 transition-smooth hover:shadow-premium-sm ${
        isDone ? "opacity-70" : ""
      } ${overdue ? "border-destructive/40" : "border-border/60"}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => void onToggleComplete(task)}
          disabled={busy}
          aria-label={isDone ? "Marcar como pendente" : "Marcar como concluída"}
          className="mt-0.5 text-muted-foreground hover:text-primary transition-colors"
        >
          {isDone ? (
            <CheckCircle2 className="h-5 w-5 text-success" />
          ) : (
            <Circle className="h-5 w-5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex-1 min-w-0 text-left"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-medium truncate ${isDone ? "line-through" : ""}`}>{task.title}</span>
            {task.priority !== "normal" && (
              <Badge variant="outline" className={`text-[10px] ${PRIORITY_TONE[task.priority]}`}>
                {PERSONAL_TASK_PRIORITY_LABEL[task.priority]}
              </Badge>
            )}
            {overdue && (
              <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/30">
                <AlertTriangle className="h-3 w-3 mr-1" /> Atrasada
              </Badge>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
            <Calendar className="h-3 w-3" />
            <span>{formatPersonalTaskSchedule(task)}</span>
            <span className="inline-flex items-center gap-1 ml-1">
              <Lock className="h-3 w-3" /> Só você
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => onEdit(task)}>
            Editar
          </Button>
          {onDelete && (
            <Button aria-label="Excluir"
              variant="ghost"
              size="icon"
              onClick={() => void onDelete(task)}
              aria-label="Excluir tarefa"
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {expanded && (task.description || task.location || task.contact_name || task.contact_phone) && (
        <div className="mt-3 pt-3 border-t border-border/60 space-y-1.5 text-sm text-muted-foreground">
          {task.description && <p className="whitespace-pre-line">{task.description}</p>}
          {task.location && (
            <div className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {task.location}</div>
          )}
          {(task.contact_name || task.contact_phone) && (
            <div className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5" />
              {task.contact_name}
              {task.contact_phone ? ` · ${task.contact_phone}` : ""}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
