import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck2, Printer, Trash2 } from "lucide-react";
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
import { useApprovedProfiles } from "@/hooks/use-profiles";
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
import {
  syncScript,
  syncRecordingDay,
  syncProduction,
  deleteLinkedEvents,
  collectLinkedEventIds,
  type SyncContext,
} from "@/lib/daily-calendar-sync";
import { ProductionForm, ProductionObservationsField } from "@/components/daily/ProductionForm";
import { ScriptForm } from "@/components/daily/ScriptForm";
import { RecordingDayForm } from "@/components/daily/RecordingDayForm";
import { CalendarLinkBadge } from "@/components/daily/CalendarLinkBadge";
import { PostOperationalSection } from "@/components/post-dialog";
import { OperationalChecklist } from "@/components/operational-checklist";
import { OperationalTimeline } from "@/components/operational-timeline";
import {
  clearBlockedFields,
  normalizePriority,
  validateBlockedState,
  type OperationalPriority,
} from "@/lib/operational-priority";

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
  const { events, createEvent, updateEvent, deleteEvent } = useEvents();
  const { profiles } = useApprovedProfiles();
  const navigate = useNavigate();

  const [kind, setKind] = useState<DailyKind>(defaultKind);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayISO());
  const [responsible, setResponsible] = useState("");
  const [notes, setNotes] = useState("");
  const [data, setData] = useState<Record<string, unknown>>(defaultDataFor(defaultKind));
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [priority, setPriority] = useState<OperationalPriority>("normal");
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedReason, setBlockedReason] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [unblockAt, setUnblockAt] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [autoFocusReason, setAutoFocusReason] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (item) {
      setKind(item.kind);
      setTitle(item.title);
      setDate(item.date);
      setResponsible(item.responsible ?? "");
      setNotes(item.notes ?? "");
      setData(item.data ?? defaultDataFor(item.kind));
      setPriority(normalizePriority(item.priority));
      setIsBlocked(Boolean(item.is_blocked));
      setBlockedReason(item.blocked_reason ?? "");
      setNextAction(item.next_action ?? "");
      setUnblockAt(item.unblock_expected_at ?? "");
    } else {
      setKind(defaultKind);
      setTitle("");
      setDate(todayISO());
      setResponsible(defaultUserName ?? "");
      setNotes("");
      setData(defaultDataFor(defaultKind));
      setPriority("normal");
      setIsBlocked(false);
      setBlockedReason("");
      setNextAction("");
      setUnblockAt("");
    }
    setReasonError(null);
    setAutoFocusReason(false);
  }, [open, item, defaultKind, defaultUserName]);

  function handleKindChange(nextKind: DailyKind) {
    if (nextKind === kind) return;
    setKind(nextKind);
    if (!item) setData(defaultDataFor(nextKind));
  }

  const progress = useMemo(() => computeProgress(kind, data), [kind, data]);

  const linkedIds = useMemo(() => collectLinkedEventIds({ data }), [data]);
  const isLinked = linkedIds.length > 0;

  function openCalendar() {
    onOpenChange(false);
    navigate("/");
  }

  function makeCtx(): SyncContext {
    return {
      events,
      createEvent,
      updateEvent,
      deleteEvent,
      updateItem,
      allItems: items,
      updatedByName: defaultUserName ?? null,
    };
  }

  async function handleSave() {
    if (!title.trim()) { toast.error("Informe um título."); return; }
    const blockError = validateBlockedState({ is_blocked: isBlocked, blocked_reason: blockedReason });
    if (blockError) {
      setReasonError(blockError);
      toast.error(blockError);
      return;
    }
    setReasonError(null);
    setSaving(true);
    try {
      const ctx = makeCtx();
      const cleanTitle = title.trim();
      const cleanResp = responsible.trim() || null;
      const cleanNotes = notes.trim() || null;
      let nextData: Record<string, unknown> = data;

      if (kind === "script") {
        const sd = data as unknown as ScriptData;
        const actorNames = profiles
          .filter(p => (sd.actor_ids ?? []).includes(p.id))
          .map(p => p.display_name || p.email || "");
        nextData = (await syncScript(ctx, cleanTitle, date, sd, actorNames, cleanResp)) as unknown as Record<string, unknown>;
      } else if (kind === "recording_day") {
        const rd = data as unknown as RecordingDayData;
        nextData = (await syncRecordingDay(ctx, cleanTitle, date, rd, cleanResp)) as unknown as Record<string, unknown>;
      } else if (kind === "production") {
        const pd = data as unknown as ProductionData;
        nextData = (await syncProduction(ctx, cleanTitle, date, pd, progress, cleanResp, cleanNotes)) as unknown as Record<string, unknown>;
      }

      const blockedFields = isBlocked
        ? {
            is_blocked: true,
            blocked_reason: blockedReason.trim(),
            next_action: nextAction.trim() || null,
            unblock_expected_at: unblockAt || null,
          }
        : clearBlockedFields();

      if (item) {
        await updateItem(item.id, {
          kind,
          title: cleanTitle,
          date,
          responsible: cleanResp,
          notes: cleanNotes,
          data: nextData,
          updated_by: defaultUserName ?? null,
          priority,
          ...blockedFields,
        });
        toast.success("Checklist atualizado e sincronizado com o calendário.");
      } else {
        await createItem({
          kind,
          title: cleanTitle,
          date,
          responsible: cleanResp,
          notes: cleanNotes,
          data: nextData,
          updated_by: defaultUserName ?? null,
          priority,
          ...blockedFields,
        });
        toast.success(
          kind === "script" ? "Roteiro criado e evento adicionado ao calendário."
          : kind === "recording_day" ? "Dia de gravação criado e evento adicionado ao calendário."
          : "Produção criada e evento adicionado ao calendário."
        );
      }

      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao salvar.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  async function performDelete(cascade: boolean) {
    if (!item) return;
    setDeleting(true);
    try {
      if (cascade) {
        await deleteLinkedEvents(makeCtx(), item);
      }
      await deleteItem(item.id);
      toast.success(cascade ? "Checklist e eventos vinculados excluídos." : "Checklist excluído.");
      setDeleteOpen(false);
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao excluir.";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  }

  const meta = KIND_META[kind];
  const Icon = meta.icon;

  return (
    <>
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

          {/* Selo de vínculo com o calendário */}
          <CalendarLinkBadge
            linked={isLinked}
            count={linkedIds.length}
            onOpen={isLinked ? openCalendar : undefined}
          />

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
              onUsageChange={(v) => setData({ ...(data as Record<string, unknown>), usage: v })}
            />
          )}
          {kind === "script" && (
            <ScriptForm
              value={data as unknown as ScriptData}
              onChange={(v) => setData(v as unknown as Record<string, unknown>)}
              scriptTitle={title}
              scriptDate={date}
              scriptId={item?.id}
              invitedByName={defaultUserName}
            />
          )}
          {kind === "recording_day" && (
            <RecordingDayForm
              value={data as unknown as RecordingDayData}
              onChange={(v) => setData(v as unknown as Record<string, unknown>)}
            />
          )}

          {/* Onda 6.2 — prioridade e bloqueio */}
          <PostOperationalSection
            priority={priority}
            isBlocked={isBlocked}
            blockedReason={blockedReason}
            nextAction={nextAction}
            unblockExpectedAt={unblockAt}
            onPriorityChange={setPriority}
            onBlockedChange={(v) => {
              setAutoFocusReason(v);
              setIsBlocked(v);
              if (!v) {
                setBlockedReason("");
                setNextAction("");
                setUnblockAt("");
                setReasonError(null);
              }
            }}
            onBlockedReasonChange={(v) => {
              setBlockedReason(v);
              if (v.trim().length > 0) setReasonError(null);
            }}
            onNextActionChange={setNextAction}
            onUnblockAtChange={setUnblockAt}
            reasonError={reasonError}
            autoFocusReason={autoFocusReason}
          />

          {item ? (
            <>
              <OperationalChecklist dailyItemId={item.id} />
              <OperationalTimeline dailyItemId={item.id} />
            </>
          ) : (
            <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
              Salve o item para adicionar etapas ao checklist e comentários.
            </div>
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
              onClick={() => setDeleteOpen(true)}
              className="mr-auto text-muted-foreground hover:text-destructive"
              disabled={saving}
            >
              <Trash2 className="h-4 w-4 mr-1.5" /> Excluir
            </Button>
          )}
          {item && isLinked && (
            <Button
              variant="outline"
              onClick={openCalendar}
              disabled={saving}
            >
              <CalendarCheck2 className="h-4 w-4 mr-1.5" /> Ver no calendário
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
    </Dialog>

    <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir este checklist?</AlertDialogTitle>
          <AlertDialogDescription>
            {isLinked
              ? `Existem ${linkedIds.length} evento(s) vinculado(s) no calendário. Deseja excluí-los também?`
              : "Esta ação não pode ser desfeita."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
          {isLinked && (
            <Button
              variant="outline"
              onClick={() => performDelete(false)}
              disabled={deleting}
            >
              Excluir só o checklist
            </Button>
          )}
          <AlertDialogAction
            onClick={(e) => { e.preventDefault(); performDelete(isLinked); }}
            disabled={deleting}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? "Excluindo..." : isLinked ? "Excluir tudo" : "Excluir"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
