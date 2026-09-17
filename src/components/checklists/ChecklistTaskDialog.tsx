import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { localDateISO, PRIORITY_LABELS, RECURRENCE_LABELS, STATUS_LABELS, type ChecklistData, type ChecklistPriority, type ChecklistRecurrence, type ChecklistStatus, type ChecklistTask, type TaskInput } from "@/lib/team-checklists";

interface Props extends Pick<ChecklistData, "areas" | "categories" | "checklists" | "profiles" | "supporters"> {
  open: boolean; onOpenChange: (open: boolean) => void; task: ChecklistTask | null; defaultAreaId?: string | null;
  onSave: (input: TaskInput, id?: string) => Promise<void>;
}

export function ChecklistTaskDialog({ open, onOpenChange, task, areas, categories, checklists, profiles, supporters, defaultAreaId, onSave }: Props) {
  const initialArea = defaultAreaId || areas.find((a) => !a.is_archived)?.id || "";
  const [areaId, setAreaId] = useState(initialArea); const [categoryId, setCategoryId] = useState(""); const [checklistId, setChecklistId] = useState("");
  const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [responsible, setResponsible] = useState("");
  const [supporterIds, setSupporterIds] = useState<string[]>([]); const [date, setDate] = useState(localDateISO()); const [times, setTimes] = useState<string[]>([""]);
  const [dueAt, setDueAt] = useState(""); const [priority, setPriority] = useState<ChecklistPriority>("normal"); const [recurrence, setRecurrence] = useState<ChecklistRecurrence>("none");
  const [status, setStatus] = useState<ChecklistStatus>("not_started"); const [note, setNote] = useState(""); const [weekdays, setWeekdays] = useState<number[]>([]); const [saving, setSaving] = useState(false);

  const structureRef = useRef({ areas, categories, checklists, profiles, supporters, defaultAreaId });
  structureRef.current = { areas, categories, checklists, profiles, supporters, defaultAreaId };

  useEffect(() => {
    if (!open) return;
    const { areas, categories, checklists, profiles, supporters, defaultAreaId } = structureRef.current;
    if (task) {
      const list = checklists.find((c) => c.id === task.checklist_id); const category = categories.find((c) => c.id === list?.category_id);
      setAreaId(category?.area_id ?? ""); setCategoryId(list?.category_id ?? ""); setChecklistId(task.checklist_id); setTitle(task.title); setDescription(task.description ?? ""); setResponsible(task.responsible_id);
      setSupporterIds(supporters.filter((s) => s.task_id === task.id).map((s) => s.user_id)); setDate(task.scheduled_date); setTimes(task.time_slots.length ? task.time_slots.map((t) => t.slice(0, 5)) : [task.scheduled_time?.slice(0, 5) ?? ""]);
      setDueAt(task.due_at ? new Date(task.due_at).toISOString().slice(0, 16) : ""); setPriority(task.priority); setRecurrence(task.recurrence); setStatus(task.status); setNote(task.note ?? "");
      const config = task.recurrence_config as { weekdays?: number[] } | null; setWeekdays(config?.weekdays ?? []);
    } else {
      const nextArea = defaultAreaId || areas.find((a) => !a.is_archived)?.id || ""; const nextCategory = categories.find((c) => c.area_id === nextArea && !c.is_archived)?.id ?? "";
      setAreaId(nextArea); setCategoryId(nextCategory); setChecklistId(checklists.find((c) => c.category_id === nextCategory && !c.is_archived)?.id ?? ""); setTitle(""); setDescription(""); setResponsible(profiles[0]?.id ?? ""); setSupporterIds([]); setDate(localDateISO()); setTimes([""]); setDueAt(""); setPriority("normal"); setRecurrence("none"); setStatus("not_started"); setNote(""); setWeekdays([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, task?.id]);

  const visibleCategories = useMemo(() => categories.filter((c) => c.area_id === areaId && !c.is_archived), [categories, areaId]);
  const visibleChecklists = useMemo(() => checklists.filter((c) => c.category_id === categoryId && !c.is_archived), [checklists, categoryId]);
  const selectArea = (id: string) => { setAreaId(id); const next = categories.find((c) => c.area_id === id && !c.is_archived)?.id ?? ""; setCategoryId(next); setChecklistId(checklists.find((c) => c.category_id === next && !c.is_archived)?.id ?? ""); };
  const selectCategory = (id: string) => { setCategoryId(id); setChecklistId(checklists.find((c) => c.category_id === id && !c.is_archived)?.id ?? ""); };

  async function submit() {
    if (!title.trim() || !checklistId || !responsible || !date) { toast.error("Preencha título, área, categoria, checklist, responsável e data."); return; }
    setSaving(true);
    try {
      const validTimes = times.filter(Boolean);
      await onSave({ checklist_id: checklistId, title, description, responsible_id: responsible, supporter_ids: supporterIds, scheduled_date: date, scheduled_time: validTimes[0] || null, time_slots: recurrence === "none" ? [] : validTimes, due_at: dueAt ? new Date(dueAt).toISOString() : null, priority, recurrence, recurrence_config: recurrence === "custom" ? { weekdays } : {}, status, note }, task?.id);
      toast.success(task ? "Tarefa atualizada." : "Tarefa criada."); onOpenChange(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); } finally { setSaving(false); }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto"><DialogHeader><DialogTitle>{task ? "Editar tarefa" : "Nova tarefa"}</DialogTitle></DialogHeader>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Título" className="sm:col-span-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} autoFocus /></Field>
      <Field label="Descrição (opcional)" className="sm:col-span-2"><Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} /></Field>
      <Field label="Área"><Select value={areaId} onValueChange={selectArea}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{areas.filter((a) => !a.is_archived).map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Categoria"><Select value={categoryId} onValueChange={selectCategory}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{visibleCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Checklist"><Select value={checklistId} onValueChange={setChecklistId}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{visibleChecklists.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Responsável"><Select value={responsible} onValueChange={setResponsible}><SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.display_name || p.email}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Pessoas de apoio (opcional)" className="sm:col-span-2"><div className="flex flex-wrap gap-2 rounded-md border p-2 min-h-10">{profiles.filter((p) => p.id !== responsible).map((p) => <label key={p.id} className="flex items-center gap-1.5 text-xs"><Checkbox checked={supporterIds.includes(p.id)} onCheckedChange={(checked) => setSupporterIds(checked ? [...supporterIds, p.id] : supporterIds.filter((id) => id !== p.id))} />{p.display_name || p.email}</label>)}</div></Field>
      <Field label="Data"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <Field label="Prazo"><Input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></Field>
      <Field label="Prioridade"><Select value={priority} onValueChange={(v) => setPriority(v as ChecklistPriority)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(PRIORITY_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Status"><Select value={status} onValueChange={(v) => setStatus(v as ChecklistStatus)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(STATUS_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></Field>
      <Field label="Recorrência"><Select value={recurrence} onValueChange={(v) => setRecurrence(v as ChecklistRecurrence)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(RECURRENCE_LABELS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></Field>
      <Field label={recurrence === "none" ? "Horário (opcional)" : "Horários no dia"}><div className="space-y-2">{times.map((time, i) => <div key={i} className="flex gap-1"><Input type="time" value={time} onChange={(e) => setTimes(times.map((t, idx) => idx === i ? e.target.value : t))} />{times.length > 1 && <Button aria-label="Excluir" type="button" size="icon" variant="ghost" onClick={() => setTimes(times.filter((_, idx) => idx !== i))} aria-label="Remover horário"><Trash2 className="h-4 w-4" /></Button>}</div>)}{recurrence !== "none" && <Button type="button" size="sm" variant="outline" onClick={() => setTimes([...times, ""])}><Plus className="h-4 w-4 mr-1" /> Horário</Button>}</div></Field>
      {recurrence === "custom" && <Field label="Dias da semana" className="sm:col-span-2"><div className="flex flex-wrap gap-2">{[1,2,3,4,5,6,7].map((day) => <Button key={day} type="button" size="sm" variant={weekdays.includes(day) ? "default" : "outline"} onClick={() => setWeekdays(weekdays.includes(day) ? weekdays.filter((d) => d !== day) : [...weekdays, day])}>{["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"][day-1]}</Button>)}</div></Field>}
      <Field label="Observação (opcional)" className="sm:col-span-2"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Ex.: Nenhum evento disponível para contato hoje." /></Field>
    </div><DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button><Button onClick={submit} disabled={saving}>{saving ? "Salvando…" : "Salvar tarefa"}</Button></DialogFooter>
  </DialogContent></Dialog>;
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) { return <div className={`space-y-1.5 ${className}`}><Label>{label}</Label>{children}</div>; }