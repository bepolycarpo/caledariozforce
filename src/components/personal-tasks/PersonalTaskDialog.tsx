import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  PERSONAL_TASK_PRIORITY_LABEL,
  validatePersonalTaskTitle,
  type CreatePersonalTaskInput,
  type PersonalTask,
  type PersonalTaskPriority,
  type UpdatePersonalTaskInput,
} from "@/lib/personal-tasks";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: PersonalTask | null;
  onCreate: (input: CreatePersonalTaskInput) => Promise<PersonalTask>;
  onUpdate: (id: string, input: UpdatePersonalTaskInput) => Promise<PersonalTask>;
  onDelete?: (id: string) => Promise<void>;
}

const PRIORITIES: PersonalTaskPriority[] = ["low", "normal", "high", "urgent"];

export function PersonalTaskDialog({ open, onOpenChange, task, onCreate, onUpdate, onDelete }: Props) {
  const isEdit = Boolean(task);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<PersonalTaskPriority>("normal");
  const [dueDate, setDueDate] = useState<string>("");
  const [dueTime, setDueTime] = useState<string>("");
  const [location, setLocation] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setPriority(task?.priority ?? "normal");
    setDueDate(task?.due_date ?? "");
    setDueTime(task?.due_time?.slice(0, 5) ?? "");
    setLocation(task?.location ?? "");
    setContactName(task?.contact_name ?? "");
    setContactPhone(task?.contact_phone ?? "");
  }, [open, task]);

  async function handleSave() {
    const err = validatePersonalTaskTitle(title);
    if (err) {
      toast({ title: err, variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        description: description || null,
        priority,
        due_date: dueDate || null,
        due_time: dueTime ? `${dueTime}:00` : null,
        location: location || null,
        contact_name: contactName || null,
        contact_phone: contactPhone || null,
      };
      if (isEdit && task) {
        await onUpdate(task.id, payload);
        toast({ title: "Tarefa atualizada" });
      } else {
        await onCreate(payload);
        toast({ title: "Tarefa criada", description: "Só você pode ver esta tarefa." });
      }
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Não foi possível salvar",
        description: err instanceof Error ? err.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!task || !onDelete) return;
    if (!(await confirmDialog("Excluir esta tarefa? Essa ação não pode ser desfeita."))) return;
    setSaving(true);
    try {
      await onDelete(task.id);
      toast({ title: "Tarefa excluída" });
      onOpenChange(false);
    } catch (err) {
      toast({
        title: "Não foi possível excluir",
        description: err instanceof Error ? err.message : "Tente novamente.",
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
          <DialogTitle>{isEdit ? "Editar tarefa pessoal" : "Nova tarefa pessoal"}</DialogTitle>
          <DialogDescription>
            Visível apenas para você. Ninguém da equipe — nem os Mestres — pode ver o conteúdo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div>
            <Label htmlFor="pt-title">Título</Label>
            <Input
              id="pt-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Consulta médica"
              maxLength={200}
              autoFocus
            />
          </div>

          <div>
            <Label htmlFor="pt-desc">Descrição</Label>
            <Textarea
              id="pt-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalhes que só você precisa ver"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="pt-date">Data</Label>
              <Input
                id="pt-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="pt-time">Hora</Label>
              <Input
                id="pt-time"
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label>Prioridade</Label>
            <Select value={priority} onValueChange={(v) => setPriority(v as PersonalTaskPriority)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>{PERSONAL_TASK_PRIORITY_LABEL[p]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="pt-loc">Local (opcional)</Label>
            <Input
              id="pt-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ex.: Clínica São Lucas"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="pt-cname">Contato</Label>
              <Input
                id="pt-cname"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Nome"
              />
            </div>
            <div>
              <Label htmlFor="pt-cphone">Telefone</Label>
              <Input
                id="pt-cphone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          {isEdit && onDelete && (
            <Button variant="destructive" onClick={handleDelete} disabled={saving} className="mr-auto">
              Excluir
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Salvando…" : isEdit ? "Salvar" : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
