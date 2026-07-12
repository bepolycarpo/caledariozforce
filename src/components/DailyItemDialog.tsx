import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Printer, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useDailyItems } from "@/hooks/use-daily-items";
import { useEvents } from "@/hooks/use-events";
import { printDailyItem } from "@/lib/daily-print";


import {
  DAILY_KINDS,
  KIND_META,
  computeProgress,
  defaultDataFor,
  type DailyItem,
  type DailyKind,
  type ProductionData,
  type RecordingDayData,
  type ScriptData,
} from "@/lib/daily";
import { ProductionForm, ProductionObservationsField } from "@/components/daily/ProductionForm";
import { ScriptForm } from "@/components/daily/ScriptForm";
import { RecordingDayForm } from "@/components/daily/RecordingDayForm";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  item: DailyItem | null;
  defaultKind?: DailyKind;
  defaultUserName?: string;
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function DailyItemDialog({ open, onOpenChange, item, defaultKind = "production", defaultUserName }: Props) {
  const { items, createItem, updateItem, deleteItem } = useDailyItems();
  const { events, createEvent, updateEvent } = useEvents();
  const [kind, setKind] = useState<DailyKind>(defaultKind);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [responsible, setResponsible] = useState("");
  const [notes, setNotes] = useState("");
  const [data, setData] = useState<Record<string, unknown>>(defaultDataFor(defaultKind));
  const [saving, setSaving] = useState(false);
  const [pendingCalendar, setPendingCalendar] = useState<null | {
    title: string;
    date: string;
    time: string | null;
    location: string | null;
    notes: string | null;
  }>(null);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setKind(item.kind);
      setTitle(item.title);
      setDate(item.date);
      setResponsible(item.responsible ?? "");
      setNotes(item.notes ?? "");
      setData(item.data ?? defaultDataFor(item.kind));
    } else {
      setKind(defaultKind);
      setTitle("");
      setDate(todayISO());
      setResponsible(defaultUserName ?? "");
      setNotes("");
      setData(defaultDataFor(defaultKind));
    }
  }, [open, item, defaultKind, defaultUserName]);

  function handleKindChange(nextKind: DailyKind) {
    if (nextKind === kind) return;
    setKind(nextKind);
    // Novo item: resetar data para o formato do novo tipo.
    if (!item) setData(defaultDataFor(nextKind));
  }

  const progress = useMemo(() => computeProgress(kind, data), [kind, data]);

  function buildEventDraft() {
    let time: string | null = null;
    let location: string | null = null;
    if (kind === "recording_day") {
      const d = data as unknown as RecordingDayData;
      time = d.start_time ?? null;
      location = d.location?.trim() || null;
    }
    return {
      title: `${KIND_META[kind].short}: ${title.trim()}`,
      date,
      time,
      location,
      notes: notes.trim() || null,
    };
  }

  async function handleSave() {
    if (!title.trim()) { toast.error("Informe um título."); return; }
    setSaving(true);
    const isNew = !item;
    try {
      let nextData = data;

      // Integração automática Roteiro ↔ Calendário
      if (kind === "script") {
        const draft = buildEventDraft();
        const scriptData = data as unknown as ScriptData;
        const existingEventId = scriptData.calendar_event_id ?? null;

        if (isNew) {
          // Cria evento automaticamente ao salvar o roteiro (sem pop-up)
          const dup = events.find((e) => e.date === draft.date && e.title === draft.title);
          let eventId: string | null = dup?.id ?? null;
          if (!dup) {
            try {
              eventId = await createEvent({
                title: draft.title,
                date: draft.date,
                time: draft.time,
                location: draft.location,
                instagram: null,
                notes: draft.notes,
                updated_by: defaultUserName ?? null,
              });
            } catch (err) {
              console.error("Falha ao criar evento do roteiro:", err);
            }
          }
          if (eventId) {
            nextData = { ...(data as any), calendar_event_id: eventId };
          }
        } else if (existingEventId) {
          // Mantém o evento em sincronia com título/data do roteiro
          try {
            await updateEvent(existingEventId, {
              title: draft.title,
              date: draft.date,
              time: draft.time,
              location: draft.location,
              notes: draft.notes,
              updated_by: defaultUserName ?? null,
            } as any);
          } catch (err) {
            console.error("Falha ao sincronizar evento do roteiro:", err);
          }
        }

        // Fase de edição: sincroniza evento "✂️ Edição: <título>"
        const sd = nextData as unknown as ScriptData;
        const editTitle = `✂️ Edição: ${title.trim()}`;
        if (sd.edited && sd.edited_date) {
          try {
            if (sd.edited_calendar_event_id) {
              await updateEvent(sd.edited_calendar_event_id, {
                title: editTitle,
                date: sd.edited_date,
                updated_by: defaultUserName ?? null,
              } as any);
            } else {
              const dup = events.find((e) => e.date === sd.edited_date && e.title === editTitle);
              const eid = dup?.id ?? await createEvent({
                title: editTitle,
                date: sd.edited_date,
                time: null,
                location: null,
                instagram: null,
                notes: null,
                updated_by: defaultUserName ?? null,
              });
              if (eid) nextData = { ...(nextData as any), edited_calendar_event_id: eid };
            }
          } catch (err) {
            console.error("Falha ao sincronizar evento de edição:", err);
          }
        }
      }

      if (item) {
        await updateItem(item.id, {
          kind,
          title: title.trim(),
          date,
          responsible: responsible.trim() || null,
          notes: notes.trim() || null,
          data: nextData,
          updated_by: defaultUserName ?? null,
        });
        toast.success("Checklist atualizado.");
      } else {
        await createItem({
          kind,
          title: title.trim(),
          date,
          responsible: responsible.trim() || null,
          notes: notes.trim() || null,
          data: nextData,
          updated_by: defaultUserName ?? null,
        });
        toast.success(kind === "script" ? "Roteiro salvo e adicionado ao calendário." : "Checklist criado.");
      }

      // Dia de Gravação: para cada vídeo gravado com roteiro anexado, cria evento
      // "🎬 Gravação: <roteiro>" na data deste dia e grava o id de volta no roteiro.
      if (kind === "recording_day") {
        const rd = nextData as unknown as RecordingDayData;
        for (const v of rd.videos ?? []) {
          if (!v.done || !v.script_id) continue;
          const script = items.find((i) => i.id === v.script_id);
          if (!script) continue;
          const sData = (script.data ?? {}) as unknown as ScriptData;
          const recTitle = `🎬 Gravação: ${script.title}`;
          try {
            if (sData.recording_calendar_event_id) {
              await updateEvent(sData.recording_calendar_event_id, {
                title: recTitle,
                date,
                time: rd.start_time ?? null,
                location: rd.location?.trim() || null,
                updated_by: defaultUserName ?? null,
              } as any);
              // Atualiza data no script caso tenha mudado
              if (sData.recording_date !== date) {
                await updateItem(script.id, {
                  data: { ...sData, recording_date: date },
                });
              }
            } else {
              const dup = events.find((e) => e.date === date && e.title === recTitle);
              const eid = dup?.id ?? await createEvent({
                title: recTitle,
                date,
                time: rd.start_time ?? null,
                location: rd.location?.trim() || null,
                instagram: null,
                notes: null,
                updated_by: defaultUserName ?? null,
              });
              if (eid) {
                await updateItem(script.id, {
                  data: {
                    ...sData,
                    recording_date: date,
                    recording_calendar_event_id: eid,
                  },
                });
              }
            }
          } catch (err) {
            console.error("Falha ao sincronizar evento de gravação:", err);
          }
        }
      }

      // Fluxo antigo (pop-up "Adicionar ao calendário?") continua para produção
      if (isNew && kind === "production") {
        const draft = buildEventDraft();
        const dup = events.some((e) => e.date === draft.date && e.title === draft.title);
        if (!dup) {
          setPendingCalendar(draft);
        } else {
          onOpenChange(false);
        }
      } else {
        onOpenChange(false);
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmAddToCalendar() {
    if (!pendingCalendar) return;
    try {
      await createEvent({
        title: pendingCalendar.title,
        date: pendingCalendar.date,
        time: pendingCalendar.time,
        location: pendingCalendar.location,
        instagram: null,
        notes: pendingCalendar.notes,
        updated_by: defaultUserName ?? null,
      });
      toast.success("Data adicionada ao calendário.");
    } catch (err: any) {
      toast.error(err?.message ?? "Não foi possível adicionar ao calendário.");
    } finally {
      setPendingCalendar(null);
      onOpenChange(false);
    }
  }

  function skipAddToCalendar() {
    setPendingCalendar(null);
    onOpenChange(false);
  }



  async function handleDelete() {
    if (!item) return;
    if (!confirm(`Excluir "${item.title}"?`)) return;
    try {
      await deleteItem(item.id);
      toast.success("Checklist excluído.");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Erro ao excluir.");
    }
  }

  const meta = KIND_META[kind];
  const Icon = meta.icon;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <span className={`h-8 w-8 rounded-md flex items-center justify-center ${meta.tint}`}>
              <Icon className={`h-4 w-4 ${meta.accent}`} />
            </span>
            {item ? "Editar checklist" : "Novo checklist"} · {meta.label}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Cabeçalho comum */}
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <div className="sm:col-span-2">
              <Label htmlFor="kind" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Tipo
              </Label>
              <Select value={kind} onValueChange={(v) => handleKindChange(v as DailyKind)} disabled={!!item}>
                <SelectTrigger id="kind" className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAILY_KINDS.map((k) => (
                    <SelectItem key={k} value={k}>{KIND_META[k].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-4">
              <Label htmlFor="title" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                {kind === "production" ? "Nome do vídeo" : "Título"}
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={kind === "production" ? "Ex.: Bom Dia Minecraft" : "Ex.: Roteiro live junho"}
                className="mt-1.5"
              />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="date" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Data
              </Label>
              <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5" />
            </div>
            <div className="sm:col-span-3">
              <Label htmlFor="responsible" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Responsável
              </Label>
              <Input
                id="responsible"
                value={responsible}
                onChange={(e) => setResponsible(e.target.value)}
                placeholder="Ex.: Aly"
                className="mt-1.5"
              />
            </div>
          </div>

          {/* Barra de progresso */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-success transition-all" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">{progress}%</span>
          </div>

          {/* Formulário específico por tipo */}
          {kind === "production" && (
            <ProductionForm
              value={data as unknown as ProductionData}
              onChange={(v) => setData(v as unknown as Record<string, unknown>)}
              usage={((data as unknown as ProductionData).usage) ?? ""}
              onUsageChange={(v) => setData({ ...(data as any), usage: v })}
            />
          )}
          {kind === "script" && (
            <ScriptForm
              value={data as unknown as ScriptData}
              onChange={(v) => setData(v as unknown as Record<string, unknown>)}
              scriptTitle={title}
              scriptDate={date}
              invitedByName={defaultUserName}
            />
          )}
          {kind === "recording_day" && (
            <RecordingDayForm
              value={data as unknown as RecordingDayData}
              onChange={(v) => setData(v as unknown as Record<string, unknown>)}
            />
          )}

          {/* Observações comum a todos */}
          {kind === "production" ? (
            <ProductionObservationsField value={notes} onChange={setNotes} />
          ) : (
            <div>
              <Label htmlFor="notes-generic" className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Observações
              </Label>
              <Textarea
                id="notes-generic"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="mt-1.5"
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {item && (
            <Button
              variant="outline"
              onClick={handleDelete}
              className="mr-auto text-muted-foreground hover:text-destructive"
              disabled={saving}
            >
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
            </Button>
          )}
          {item && (
            <Button
              variant="outline"
              onClick={() => {
                const draft = buildEventDraft();
                const dup = events.some((e) => e.date === draft.date && e.title === draft.title);
                if (dup) { toast.info("Já existe um evento com este título nesta data."); return; }
                setPendingCalendar(draft);
              }}
              disabled={saving}
            >
              <CalendarPlus className="h-4 w-4 mr-1.5" /> Ao calendário
            </Button>
          )}
          {item && (
            <Button
              variant="outline"
              onClick={() => printDailyItem(item)}
              disabled={saving}
            >
              <Printer className="h-4 w-4 mr-1.5" /> Imprimir
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>

      </DialogContent>

      <AlertDialog open={!!pendingCalendar} onOpenChange={(v) => { if (!v) setPendingCalendar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-primary" />
              Adicionar ao calendário?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Você quer adicionar a data deste checklist ({pendingCalendar?.date}) ao calendário da plataforma como
              {" "}<strong>{pendingCalendar?.title}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={skipAddToCalendar}>Agora não</AlertDialogCancel>
            <AlertDialogAction onClick={confirmAddToCalendar}>Adicionar ao calendário</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}

