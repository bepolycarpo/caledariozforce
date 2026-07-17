import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { ClipboardCheck, Swords } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RpgSection } from "@/components/rpg/RpgSection";
import { useDailyItems } from "@/hooks/use-daily-items";
import { DailyItemDialog } from "@/components/DailyItemDialog";
import { printDailyItem } from "@/lib/daily-print";
import { exportDailyItemsToCSV } from "@/lib/daily-export";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import { type DailyItem, type DailyKind } from "@/lib/daily";
import {
  DailyEmptyState,
  DailyFilters,
  DailyHeader,
  DailyItemCard,
  DailyMobileActions,
  DailySection,
  DailySummary,
  type DateFilter,
  type KindFilter,
  type SortKey,
  type StatusFilter,
  type ViewMode,
} from "@/components/daily";
import {
  collectResponsibleOptions,
  computeKpis,
  countActiveFilters,
  filterAndSortItems,
  groupByKind,
} from "@/lib/daily-view-utils";
import { ListMode } from "@/components/daily/DailyListMode";

interface Props { defaultUserName?: string; }

export function DailyView({ defaultUserName }: Props) {
  const { items, loading, deleteItem, duplicateItem, completeItem, uncompleteItem } = useDailyItems();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DailyItem | null>(null);
  const [dialogKind, setDialogKind] = useState<DailyKind>("production");
  const [section, setSection] = useState<"productions" | "rpg">("productions");

  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [responsibleFilter, setResponsibleFilter] = useState<string>("all");
  const [hideDone, setHideDone] = useState<boolean>(() => {
    try { return localStorage.getItem("zforce:daily:hideDone") === "1"; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("zforce:daily:hideDone", hideDone ? "1" : "0"); } catch { /* noop */ }
  }, [hideDone]);
  const [sort, setSort] = useState<SortKey>("date_desc");
  const [view, setView] = useState<ViewMode>("grid");

  const [actionItem, setActionItem] = useState<DailyItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<DailyItem | null>(null);

  // Mantém o input imediato; adia a filtragem para reduzir travamentos em listas grandes.
  const deferredSearch = useDeferredValue(search);

  const responsibleOptions = useMemo(() => collectResponsibleOptions(items), [items]);
  const kpis = useMemo(() => computeKpis(items), [items]);
  const filtered = useMemo(
    () => filterAndSortItems(items, { search: deferredSearch, kindFilter, statusFilter, dateFilter, responsibleFilter, hideDone, sort }),
    [items, deferredSearch, kindFilter, statusFilter, dateFilter, responsibleFilter, hideDone, sort],
  );
  const grouped = useMemo(() => groupByKind(filtered), [filtered]);
  const itemsById = useMemo(() => {
    const m = new Map<string, DailyItem>();
    for (const it of items) m.set(it.id, it);
    return m;
  }, [items]);

  const openNew = useCallback((kind: DailyKind) => {
    setEditing(null); setDialogKind(kind); setOpen(true);
  }, []);
  const openEditItem = useCallback((it: DailyItem) => {
    setEditing(it); setDialogKind(it.kind); setOpen(true);
  }, []);
  const openEditById = useCallback((id: string) => {
    const it = itemsById.get(id);
    if (it) openEditItem(it);
  }, [itemsById, openEditItem]);

  const handleDuplicate = useCallback(async (it: DailyItem) => {
    try {
      const created = await duplicateItem(it.id);
      if (created) toast.success(`"${created.title}" criado.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao duplicar.");
    }
  }, [duplicateItem]);

  const handleUncomplete = useCallback(async (it: DailyItem) => {
    try { await uncompleteItem(it.id); toast.success("Conclusão desfeita."); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao desfazer."); }
  }, [uncompleteItem]);

  const handleComplete = useCallback(async (it: DailyItem) => {
    try {
      await completeItem(it.id);
      toast.success("Item concluído. Continua listado como registro.", {
        action: {
          label: "Desfazer",
          onClick: async () => {
            try { await uncompleteItem(it.id); toast.success("Conclusão desfeita."); }
            catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao desfazer."); }
          },
        },
        duration: 10000,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao concluir.");
    }
  }, [completeItem, uncompleteItem]);

  // Callbacks estáveis by-id para os cards.
  const cardOnOpen = useCallback((id: string) => openEditById(id), [openEditById]);
  const cardOnHold = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) setActionItem(it);
  }, [itemsById]);
  const cardOnDuplicate = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) void handleDuplicate(it);
  }, [itemsById, handleDuplicate]);
  const cardOnPrint = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) printDailyItem(it);
  }, [itemsById]);
  const cardOnDelete = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) setConfirmDelete(it);
  }, [itemsById]);
  const cardOnComplete = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) void handleComplete(it);
  }, [itemsById, handleComplete]);
  const cardOnUncomplete = useCallback((id: string) => {
    const it = itemsById.get(id); if (it) void handleUncomplete(it);
  }, [itemsById, handleUncomplete]);

  const handleExport = useCallback(() => exportDailyItemsToCSV(filtered), [filtered]);
  const toggleHideDone = useCallback(() => setHideDone((v) => !v), []);

  const activeFilterCount = countActiveFilters({
    kindFilter, statusFilter, dateFilter, responsibleFilter, hideDone,
  });

  const clearFilters = useCallback(() => {
    setKindFilter("all"); setStatusFilter("all"); setDateFilter("all");
    setResponsibleFilter("all"); setHideDone(false); setSearch("");
  }, []);

  const closeActionItem = useCallback(() => setActionItem(null), []);

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/60 backdrop-blur p-1 shadow-premium-sm">
        <button
          type="button"
          onClick={() => setSection("productions")}
          aria-pressed={section === "productions"}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            section === "productions" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5" /> Produções
        </button>
        <button
          type="button"
          onClick={() => setSection("rpg")}
          aria-pressed={section === "rpg"}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
            section === "rpg" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Swords className="h-3.5 w-3.5" /> RPG ZFORCE
        </button>
      </div>

      {section === "rpg" ? (
        <RpgSection />
      ) : (
        <>
          <DailyHeader
            filteredCount={filtered.length}
            totalCount={items.length}
            view={view}
            onViewChange={setView}
            onExport={handleExport}
            exportDisabled={filtered.length === 0}
            onNew={openNew}
          />

          {items.length > 0 && (
            <DailySummary
              kpis={kpis}
              statusFilter={statusFilter}
              dateFilter={dateFilter}
              onToggleStatus={setStatusFilter}
              onToggleDate={setDateFilter}
            />
          )}

          <DailyFilters
            search={search}
            onSearchChange={setSearch}
            kindFilter={kindFilter}
            onKindChange={setKindFilter}
            dateFilter={dateFilter}
            onDateChange={setDateFilter}
            responsibleOptions={responsibleOptions}
            responsibleFilter={responsibleFilter}
            onResponsibleChange={setResponsibleFilter}
            sort={sort}
            onSortChange={setSort}
            hideDone={hideDone}
            onToggleHideDone={toggleHideDone}
            activeFilterCount={activeFilterCount}
            onClear={clearFilters}
          />

          {loading ? (
            <CardsSkeleton count={6} />
          ) : filtered.length === 0 ? (
            <DailyEmptyState hasAny={items.length > 0} onNew={openNew} onClear={clearFilters} />
          ) : view === "list" ? (
            <ListMode
              items={filtered}
              onOpen={cardOnOpen}
              onDuplicate={cardOnDuplicate}
              onPrint={cardOnPrint}
              onDelete={cardOnDelete}
              onComplete={cardOnComplete}
              onUncomplete={cardOnUncomplete}
            />
          ) : (
            <div className="space-y-6">
              {grouped.map((g) => {
                if (g.items.length === 0) return null;
                return (
                  <DailySection key={g.kind} kind={g.kind} count={g.items.length}>
                    {g.items.map((it) => (
                      <DailyItemCard
                        key={it.id}
                        item={it}
                        onOpen={cardOnOpen}
                        onHold={cardOnHold}
                        onDuplicate={cardOnDuplicate}
                        onPrint={cardOnPrint}
                        onDelete={cardOnDelete}
                        onComplete={cardOnComplete}
                        onUncomplete={cardOnUncomplete}
                      />
                    ))}
                  </DailySection>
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

          <DailyMobileActions
            item={actionItem}
            onClose={closeActionItem}
            onEdit={openEditItem}
            onDuplicate={handleDuplicate}
            onPrint={printDailyItem}
            onDelete={setConfirmDelete}
          />

          <AlertDialog open={!!confirmDelete} onOpenChange={(v) => { if (!v) setConfirmDelete(null); }}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir "{confirmDelete?.title}"?</AlertDialogTitle>
                <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={async () => {
                    if (!confirmDelete) return;
                    try { await deleteItem(confirmDelete.id); toast.success("Checklist excluído."); }
                    catch (err) { toast.error(err instanceof Error ? err.message : "Erro ao excluir."); }
                    finally { setConfirmDelete(null); }
                  }}
                >Excluir</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
