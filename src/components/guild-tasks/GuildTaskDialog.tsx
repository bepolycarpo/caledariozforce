import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { useGuildTasks } from "@/hooks/use-guild-tasks";
import {
  GUILD_TASK_PRIORITY_LABEL,
  type GuildTask,
  type GuildTaskPriority,
} from "@/lib/guild-tasks";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: GuildTask | null;
}

const PRIORITIES: GuildTaskPriority[] = ["low", "normal", "high", "urgent"];

export function GuildTaskDialog({ open, onOpenChange, task }: Props) {
  const { profiles } = useApprovedProfiles();
  const { createTask, updateTask } = useGuildTasks();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [priority, setPriority] = useState<GuildTaskPriority>("normal");
  const [dueDate, setDueDate] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setAssignedTo(task?.assigned_to ?? "");
    setPriority(task?.priority ?? "normal");
    setDueDate(task?.due_date ?? "");
  }, [open, task]);

  const isEdit = Boolean(task);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast({ title: "Informe um título", variant: "destructive" });
      return;
    }
    if (!assignedTo) {
      toast({ title: "Escolha um responsável", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      if (isEdit && task) {
        await updateTask(task.id, {
          title,
          description,
          assigned_to: assignedTo,
          priority,
          due_date: dueDate || null,
        });
        toast({ title: "Tarefa atualizada" });
      } else {
        await createTask({
          title,
          description,
          assigned_to: assignedTo,
          priority,
          due_date: dueDate || null,
        });
        toast({ title: "Tarefa criada", description: "A pessoa responsável foi avisada." });
      }
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Não foi possível salvar",
        description: err instanceof Error ? err.message : "Erro desconhecido.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar tarefa da Guilda" : "Nova tarefa da Guilda"}</DialogTitle>
          <DialogDescription>
            Atribua uma missão a um membro. Ele receberá notificação e ganhará XP ao concluir.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="guild-task-title">Título</Label>
            <Input
              id="guild-task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Gravar roteiro do próximo episódio"
              maxLength={200}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="guild-task-desc">Descrição (opcional)</Label>
            <Textarea
              id="guild-task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Detalhes, links, contexto…"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Responsável</Label>
              <Select value={assignedTo} onValueChange={setAssignedTo}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione…" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.display_name || p.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Prioridade</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as GuildTaskPriority)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {GUILD_TASK_PRIORITY_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="guild-task-due">Prazo (opcional)</Label>
            <Input
              id="guild-task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando…" : isEdit ? "Salvar" : "Criar tarefa"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
