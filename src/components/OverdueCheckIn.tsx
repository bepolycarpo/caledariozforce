import { useMemo, useState } from "react";
import { AlertTriangle, Check, X, ExternalLink, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { statusLabel, type Post } from "@/lib/posts";
import { localDateISO } from "@/lib/task-core";

const DISMISS_KEY = "zforces:overdue-dismissed";

function loadDismissed(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}
function saveDismissed(s: Set<string>) {
  try {
    localStorage.setItem(DISMISS_KEY, JSON.stringify(Array.from(s).slice(-500)));
  } catch { /* noop */ }
}

interface Props {
  posts: Post[];
  userName: string;
  onOpenPost: (p: Post) => void;
}

/**
 * Banner que aparece quando existem postagens cuja data já passou e ainda não foram
 * marcadas como concluídas. Pergunta para o time: "essa postagem foi realizada?"
 */
export function OverdueCheckIn({ posts, userName, onOpenPost }: Props) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => loadDismissed());
  const [expanded, setExpanded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const todayStr = localDateISO();

  const overdue = useMemo(() => {
    return posts
      .filter((p) => !p.completed && p.date < todayStr && !dismissed.has(p.id))
      .sort((a, b) => (b.date + (b.time ?? "")).localeCompare(a.date + (a.time ?? "")));
  }, [posts, todayStr, dismissed]);

  if (overdue.length === 0) return null;

  const visible = expanded ? overdue : overdue.slice(0, 3);

  const markDone = async (p: Post) => {
    setBusyId(p.id);
    const { error } = await supabase
      .from("posts")
      .update({
        completed: true,
        status: "finalizado",
        completed_at: new Date().toISOString(),
        completed_by: userName || p.updated_by || "usuário",
      })
      .eq("id", p.id);
    setBusyId(null);
    if (error) { toast.error("Não foi possível atualizar"); return; }
    toast.success(`"${p.title}" marcada como concluída`);
  };

  const dismiss = (p: Post) => {
    const next = new Set(dismissed);
    next.add(p.id);
    setDismissed(next);
    saveDismissed(next);
    toast(`"${p.title}" marcada como não realizada`, { duration: 4000 });
  };

  return (
    <div className="mb-4 rounded-2xl border border-destructive/40 bg-destructive/[0.06] p-3 sm:p-4 no-print animate-fade-in shadow-premium-sm">
      <div className="flex items-center gap-2 mb-2">
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-destructive shrink-0 ping-soft" aria-hidden />
        <AlertTriangle className="h-4 w-4 text-destructive shrink-0" aria-hidden />
        <h3 className="text-sm font-semibold">
          {overdue.length === 1
            ? "1 postagem atrasada — já foi publicada?"
            : `${overdue.length} postagens atrasadas — já foram publicadas?`}
        </h3>
      </div>
      <ul className="space-y-2">
        {visible.map((p) => {
          const dateLabel = new Date(p.date + "T00:00:00").toLocaleDateString("pt-BR", {
            day: "2-digit", month: "short",
          });
          const isBusy = busyId === p.id;
          return (
            <li
              key={p.id}
              className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-md bg-card border p-2"
            >
              <button
                type="button"
                onClick={() => onOpenPost(p)}
                className="flex-1 min-w-0 text-left hover:underline"
              >
                <div className="text-sm font-medium truncate">{p.title}</div>
                <div className="text-[11px] text-muted-foreground">
                  {dateLabel}{p.time ? ` · ${p.time.slice(0, 5)}` : ""} · {p.type} · {statusLabel(p.status)}
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 border-success/60 text-success hover:bg-success/10"
                  onClick={() => markDone(p)}
                  disabled={isBusy}
                  aria-label={`Sim, ${p.title} foi realizada`}
                >
                  <Check className="h-3.5 w-3.5 mr-1" /> Sim
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={() => dismiss(p)}
                  disabled={isBusy}
                  aria-label={`Não, ${p.title} não foi realizada`}
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Não
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  onClick={() => onOpenPost(p)}
                  aria-label="Abrir postagem"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {overdue.length > 3 && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="mt-2 h-7 text-xs"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <><ChevronUp className="h-3 w-3 mr-1" /> Recolher</>
          ) : (
            <><ChevronDown className="h-3 w-3 mr-1" /> Ver todas ({overdue.length})</>
          )}
        </Button>
      )}
    </div>
  );
}
