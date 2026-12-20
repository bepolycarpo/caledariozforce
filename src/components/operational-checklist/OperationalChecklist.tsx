import { useState, type KeyboardEvent } from "react";
import { Loader2, Plus, Pencil, Trash2, ChevronUp, ChevronDown, Check, X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useOperationalChecklist } from "@/hooks/use-operational-checklist";
import { summarizeChecklistProgress, type OperationalChecklistItem } from "@/lib/operational-checklist";
import { confirmDialog } from "@/components/ConfirmHost";
import { EVENT_CHECKLIST_TEMPLATES } from "@/lib/event-checklist-templates";

interface Props {
  postId?: string | null;
  dailyItemId?: string | null;
  eventId?: string | null;
  readOnly?: boolean;
  className?: string;
}

export function OperationalChecklist({ postId, dailyItemId, eventId, readOnly = false, className }: Props) {
  const {
    items,
    loading,
    error,
    progress,
    parentReady,
    addItem,
    addMany,
    updateItem,
    toggleItem,
    removeItem,
    reorderItem,
    refetch,
  } = useOperationalChecklist({ postId, dailyItemId, eventId });

  const [newTitle, setNewTitle] = useState("");
  const [newRequired, setNewRequired] = useState(false);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");

  if (!parentReady) {
    return (
      <div className={`rounded-lg border border-dashed p-4 text-sm text-muted-foreground ${className ?? ""}`}>
        Salve o item primeiro para adicionar etapas ao checklist.
      </div>
    );
  }

  async function handleAdd() {
    const value = newTitle.trim();
    if (!value) return;
    setAdding(true);
    try {
      await addItem(value, newRequired);
      setNewTitle("");
      setNewRequired(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao adicionar etapa.");
    } finally {
      setAdding(false);
    }
  }

  async function handleToggle(item: OperationalChecklistItem) {
    try {
      await toggleItem(item.id, !item.isCompleted);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao atualizar etapa.");
    }
  }

  function startEdit(item: OperationalChecklistItem) {
    setEditingId(item.id);
    setEditingText(item.title);
  }

  async function commitEdit() {
    if (!editingId) return;
    const value = editingText.trim();
    if (!value) {
      setEditingId(null);
      return;
    }
    try {
      await updateItem(editingId, { title: value });
      setEditingId(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao editar etapa.");
    }
  }

  async function handleRemove(item: OperationalChecklistItem) {
    if (item.isCompleted && !(await confirmDialog("Remover esta etapa concluída?"))) return;
    try {
      await removeItem(item.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao remover etapa.");
    }
  }

  async function handleReorder(item: OperationalChecklistItem, direction: "up" | "down") {
    try {
      await reorderItem(item.id, direction);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao reordenar.");
    }
  }

  function handleAddKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleAdd();
    } else if (e.key === "Escape") {
      setNewTitle("");
    }
  }

  function handleEditKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void commitEdit();
    } else if (e.key === "Escape") {
      setEditingId(null);
    }
  }

  return (
    <section className={`space-y-3 ${className ?? ""}`} data-tutorial-id="checklist-progress">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Checklist</h3>
          <Badge variant="secondary" className="tabular-nums">
            {summarizeChecklistProgress(items)}
          </Badge>
          {progress.hasRequiredPending && (
            <Badge variant="outline" className="border-warning/50 text-warning">
              <AlertCircle className="h-3 w-3 mr-1" /> Etapas obrigatórias pendentes
            </Badge>
          )}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">{progress.percent}%</span>
      </header>

      <Progress value={progress.percent} className="h-1.5" aria-label={`Progresso do checklist: ${progress.percent}%`} />

      {error && (
        <div className="flex items-center justify-between rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm">
          <span>{error}</span>
          <Button variant="ghost" size="sm" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando checklist...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          <p className="font-medium text-foreground">{eventId ? "O que a gente precisa para este evento?" : "Nenhuma etapa adicionada"}</p>
          <p className="mt-1">
            {eventId
              ? "Comece por um modelo pronto e ajuste, ou escreva os itens abaixo."
              : "Crie uma lista simples com os passos necessários para concluir este trabalho."}
          </p>
          {eventId && !readOnly && (
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {EVENT_CHECKLIST_TEMPLATES.map((t) => (
                <Button
                  key={t.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={async () => {
                    try {
                      await addMany(t.items);
                    } catch (e) {
                      toast.error(e instanceof Error ? e.message : "Erro ao usar o modelo.");
                    }
                  }}
                >
                  {t.label} <span className="ml-1 text-muted-foreground">({t.items.length})</span>
                </Button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <ul className="space-y-1.5" data-tutorial-id="checklist-list">
          {items.map((item, idx) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="group flex items-start gap-2 rounded-md border bg-card p-2 transition-colors hover:bg-accent/30"
              >
                <Checkbox
                  checked={item.isCompleted}
                  disabled={readOnly}
                  onCheckedChange={() => void handleToggle(item)}
                  className="mt-0.5"
                  aria-label={item.isCompleted ? `Reabrir etapa: ${item.title}` : `Concluir etapa: ${item.title}`}
                  data-tutorial-id={idx === 0 ? "checklist-toggle" : undefined}
                />
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <Input
                        autoFocus
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        onKeyDown={handleEditKey}
                        onBlur={() => void commitEdit()}
                        className="h-8"
                      />
                      <Button size="icon" variant="ghost" onClick={() => void commitEdit()} aria-label="Salvar">
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditingId(null)} aria-label="Cancelar">
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm ${item.isCompleted ? "text-muted-foreground line-through" : ""}`}
                      >
                        {item.title}
                      </span>
                      {item.isRequired && (
                        <Badge variant="outline" className="h-5 border-warning/50 px-1.5 text-[10px] text-warning">
                          Obrigatória
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
                {!readOnly && !isEditing && (
                  <div
                    className="flex items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100"
                    data-tutorial-id={idx === 0 ? "checklist-actions" : undefined}
                  >
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => void handleReorder(item, "up")}
                      disabled={idx === 0}
                      aria-label="Mover para cima"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => void handleReorder(item, "down")}
                      disabled={idx === items.length - 1}
                      aria-label="Mover para baixo"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => startEdit(item)}
                      aria-label="Editar etapa"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => void handleRemove(item)}
                      aria-label="Remover etapa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!readOnly && (
        <div className="space-y-2 rounded-md border bg-muted/30 p-2" data-tutorial-id="checklist-add">
          <div className="flex items-center gap-2">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              onKeyDown={handleAddKey}
              placeholder="Adicionar etapa"
              className="h-9"
              disabled={adding}
              aria-label="Nova etapa"
            />
            <Button onClick={() => void handleAdd()} disabled={adding || !newTitle.trim()} size="sm">
              <Plus className="h-4 w-4 mr-1" /> Adicionar
            </Button>
          </div>
          <div className="flex items-center gap-2 pl-1">
            <Switch id="checklist-required" checked={newRequired} onCheckedChange={setNewRequired} />
            <Label htmlFor="checklist-required" className="text-xs text-muted-foreground">
              Marcar como obrigatória
            </Label>
          </div>
        </div>
      )}
    </section>
  );
}
