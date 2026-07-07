import { useMemo, useRef, useState } from "react";
import { Plus, Search, ChevronDown, CalendarIcon, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
import { useDailyItems } from "@/hooks/use-daily-items";
import { DailyItemDialog } from "@/components/DailyItemDialog";
import { printDailyItem } from "@/lib/daily-print";
import {
  DAILY_KINDS,
  KIND_META,
  progressLabel,
  type DailyItem,
  type DailyKind,
} from "@/lib/daily";


interface Props {
  defaultUserName?: string;
}

export function DailyView({ defaultUserName }: Props) {
  const { items, loading, deleteItem } = useDailyItems();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DailyItem | null>(null);
  const [dialogKind, setDialogKind] = useState<DailyKind>("production");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<"all" | DailyKind>("all");
  const [actionItem, setActionItem] = useState<DailyItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DailyItem | null>(null);


  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return items.filter((it) => {
      if (kindFilter !== "all" && it.kind !== kindFilter) return false;
      if (q) {
        const hay = [it.title, it.responsible, it.notes].filter(Boolean).join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, search, kindFilter]);

  const grouped = useMemo(() => {
    const map = new Map<DailyKind, DailyItem[]>();
    for (const k of DAILY_KINDS) map.set(k, []);
    for (const it of filtered) map.get(it.kind)!.push(it);
    return DAILY_KINDS.map((k) => ({ kind: k, items: map.get(k)! }));
  }, [filtered]);

  function openNew(kind: DailyKind) {
    setEditing(null);
    setDialogKind(kind);
    setOpen(true);
  }

  function openEdit(it: DailyItem) {
    setEditing(it);
    setDialogKind(it.kind);
    setOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Dia a Dia ZForce</h2>
          <p className="text-sm text-muted-foreground">Checklists de produção, roteiros e planejamento de gravação.</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-1.5" /> Novo checklist
              <ChevronDown className="h-3.5 w-3.5 ml-1 opacity-70" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {DAILY_KINDS.map((k) => {
              const m = KIND_META[k];
              const Icon = m.icon;
              return (
                <DropdownMenuItem key={k} onClick={() => openNew(k)}>
                  <Icon className={`h-4 w-4 mr-2 ${m.accent}`} />
                  {m.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, responsável…"
            className="pl-8"
          />
        </div>
        <Select value={kindFilter} onValueChange={(v) => setKindFilter(v as any)}>
          <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {DAILY_KINDS.map((k) => (
              <SelectItem key={k} value={k}>{KIND_META[k].label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          {items.length === 0 ? (
            <>
              Nenhum checklist ainda. Clique em <b>"Novo checklist"</b> para começar.
            </>
          ) : (
            "Nenhum checklist corresponde aos filtros."
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((g) => {
            if (g.items.length === 0) return null;
            const meta = KIND_META[g.kind];
            const Icon = meta.icon;
            return (
              <section key={g.kind}>
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  <span className={`h-6 w-6 rounded flex items-center justify-center ${meta.tint}`}>
                    <Icon className={`h-3.5 w-3.5 ${meta.accent}`} />
                  </span>
                  {meta.label}
                  <span className="text-muted-foreground/70">· {g.items.length}</span>
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {g.items.map((it) => (
                    <DailyCard
                      key={it.id}
                      item={it}
                      onOpen={openEdit}
                      onHold={(itm) => setActionItem(itm)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <DailyItemDialog
        open={open}
        onOpenChange={setOpen}
        item={editing}
        defaultKind={dialogKind}
        defaultUserName={defaultUserName}
      />

      {/* Menu de ações por long-press */}
      <AlertDialog open={!!actionItem} onOpenChange={(v) => { if (!v) setActionItem(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{actionItem?.title}</AlertDialogTitle>
            <AlertDialogDescription>
              O que você quer fazer com este {actionItem ? KIND_META[actionItem.kind].short.toLowerCase() : "item"}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              onClick={() => {
                if (actionItem) printDailyItem(actionItem);
                setActionItem(null);
              }}
            >
              <Printer className="h-4 w-4 mr-2" /> Imprimir
            </Button>
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                setConfirmDelete(actionItem);
                setActionItem(null);
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" /> Excluir
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(v) => { if (!v) setConfirmDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir "{confirmDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!confirmDelete) return;
                try {
                  await deleteItem(confirmDelete.id);
                  toast.success("Checklist excluído.");
                } catch (err: any) {
                  toast.error(err?.message ?? "Erro ao excluir.");
                } finally {
                  setConfirmDelete(null);
                }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DailyCard({
  item,
  onOpen,
  onHold,
}: {
  item: DailyItem;
  onOpen: (it: DailyItem) => void;
  onHold: (it: DailyItem) => void;
}) {
  const meta = KIND_META[item.kind];
  const dateFmt = new Date(item.date + "T00:00:00").toLocaleDateString("pt-BR");
  const label = progressLabel(item.kind, item.data);

  const holdTimer = useRef<number | null>(null);
  const heldRef = useRef(false);

  const startHold = (e: React.PointerEvent) => {
    // ignora botão direito
    if (e.pointerType === "mouse" && e.button !== 0) return;
    heldRef.current = false;
    holdTimer.current = window.setTimeout(() => {
      heldRef.current = true;
      onHold(item);
    }, 500);
  };
  const cancelHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  };

  return (
    <button
      type="button"
      onClick={() => { if (!heldRef.current) onOpen(item); }}
      onContextMenu={(e) => { e.preventDefault(); onHold(item); }}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className="text-left bg-card border rounded-lg p-3 hover:shadow-md hover:border-primary/50 transition group select-none"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-sm truncate group-hover:text-primary transition">{item.title}</h4>
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mt-0.5">
            <CalendarIcon className="h-3 w-3" />
            {dateFmt}
            {item.responsible && <span>· {item.responsible}</span>}
          </div>
        </div>
        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${meta.tint} ${meta.accent} shrink-0`}>
          {label}
        </span>
      </div>
      <div className="h-1 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full transition-all ${item.progress >= 100 ? "bg-success" : "bg-primary"}`}
          style={{ width: `${item.progress}%` }}
        />
      </div>
      {item.notes && (
        <p className="text-[11px] text-muted-foreground/80 mt-2 line-clamp-2">{item.notes}</p>
      )}
    </button>
  );
}

