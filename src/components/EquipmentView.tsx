import { useMemo, useState } from "react";
import {
  Plus, Search, Package, Hash, Download, Pencil, Trash2, ArrowUpDown,
  LayoutGrid, List as ListIcon, Rows3, ChevronsUpDown, ChevronsDownUp, Check,
  MoreHorizontal, X, PackageOpen, Users2, Printer, Settings2, FileText, Image as ImageIcon,
} from "lucide-react";
import { printEquipmentLabel, printEquipmentLabelsGroup } from "@/lib/equipment-print";
import { exportEquipmentLabelJpeg, exportEquipmentLabelsPdf } from "@/lib/equipment-export-lazy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import {
  EQUIPMENT_TYPES, EQUIPMENT_STATUSES, statusLabel, categoryMeta,
  type Equipment,
} from "@/lib/equipment";
import { EquipmentDialog } from "@/components/EquipmentDialog";
import { LabelPrintSettingsDialog } from "@/components/LabelPrintSettingsDialog";
import { exportEquipmentCsv } from "@/lib/export";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import { toast } from "sonner";
import { confirmDialog } from "@/components/ConfirmHost";

const STATUS_CLASS: Record<string, string> = {
  disponivel: "bg-success/10 text-success",
  em_uso: "bg-warning/10 text-warning-foreground dark:text-warning",
  manutencao: "bg-warning/10 text-warning",
  baixado: "bg-muted text-muted-foreground line-through",
};

async function runLabelExport(action: () => Promise<void>, successMsg: string) {
  try {
    await action();
    toast.success(successMsg);
  } catch {
    toast.error("Não foi possível gerar o arquivo da etiqueta.");
  }
}


const STATUS_DOT: Record<string, string> = {
  disponivel: "bg-success",
  em_uso: "bg-warning",
  manutencao: "bg-warning",
  baixado: "bg-muted-foreground/50",
};

type SortKey = "number" | "name" | "recent";
type ViewMode = "grouped" | "grid" | "table";

export function EquipmentView() {
  const { equipment, loading, deleteEquipment, updateEquipment } = useEquipment();
  const { teams, assignments } = useEventTeams();
  const [open, setOpen] = useState(false);
  const [labelSettingsOpen, setLabelSettingsOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("number");
  const [view, setView] = useState<ViewMode>("grouped");
  const [openCategories, setOpenCategories] = useState<string[]>([]);

  const teamByEquip = useMemo(() => {
    const teamNameById = new Map(teams.map((t) => [t.id, t.team_name]));
    const m = new Map<string, string>();
    assignments.forEach((a) => {
      if (!a.returned) {
        const name = teamNameById.get(a.team_id);
        if (name) m.set(a.equipment_id, name);
      }
    });
    return m;
  }, [teams, assignments]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = equipment.filter((e) => {
      if (type !== "all" && e.type !== type) return false;
      if (status !== "all" && e.status !== status) return false;
      if (q && !(`${e.number} ${e.name} ${e.type} ${e.subtype ?? ""}`.toLowerCase().includes(q))) return false;
      return true;
    });
    const sorted = list.slice();
    if (sortKey === "number") {
      sorted.sort((a, b) => a.number.localeCompare(b.number, "pt-BR", { numeric: true }));
    } else if (sortKey === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    } else {
      sorted.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    }
    return sorted;
  }, [equipment, search, type, status, sortKey]);

  const grouped = useMemo(() => {
    const byCat = new Map<string, Equipment[]>();
    filtered.forEach((e) => {
      const list = byCat.get(e.type) ?? [];
      list.push(e);
      byCat.set(e.type, list);
    });
    const ordered = EQUIPMENT_TYPES
      .filter((t) => byCat.has(t))
      .map((t) => ({ type: t, items: byCat.get(t)! }))
      .concat(
        Array.from(byCat.keys())
          .filter((t) => !EQUIPMENT_TYPES.includes(t))
          .map((t) => ({ type: t, items: byCat.get(t)! }))
      );

    return ordered.map(({ type, items }) => {
      const bySub = new Map<string, Equipment[]>();
      items.forEach((e) => {
        const key = e.subtype?.trim() || "Sem subcategoria";
        const l = bySub.get(key) ?? [];
        l.push(e);
        bySub.set(key, l);
      });
      const subs = Array.from(bySub.entries()).sort((a, b) => {
        if (a[0] === "Sem subcategoria") return 1;
        if (b[0] === "Sem subcategoria") return -1;
        return a[0].localeCompare(b[0], "pt-BR");
      });
      const counts = {
        total: items.length,
        disponivel: items.filter((e) => e.status === "disponivel").length,
        em_uso: items.filter((e) => e.status === "em_uso").length,
        manutencao: items.filter((e) => e.status === "manutencao").length,
        baixado: items.filter((e) => e.status === "baixado").length,
      };
      return { type, items, subs, counts };
    });
  }, [filtered]);

  const counts = useMemo(() => ({
    total: equipment.length,
    disponivel: equipment.filter((e) => e.status === "disponivel").length,
    em_uso: equipment.filter((e) => e.status === "em_uso").length,
    manutencao: equipment.filter((e) => e.status === "manutencao").length,
    baixado: equipment.filter((e) => e.status === "baixado").length,
  }), [equipment]);

  const allCategoryKeys = useMemo(() => grouped.map((g) => g.type), [grouped]);
  const allOpen = openCategories.length > 0 && openCategories.length === allCategoryKeys.length;
  const hasActiveFilters = search !== "" || type !== "all" || status !== "all";

  function clearFilters() {
    setSearch(""); setType("all"); setStatus("all");
  }

  async function handleDelete(e: Equipment) {
    if (!(await confirmDialog(`Excluir o equipamento "${e.name}" (#${e.number})?`))) return;
    try { await deleteEquipment(e.id); toast.success("Equipamento excluído."); }
    catch (err: any) { toast.error(err?.message ?? "Erro ao excluir."); }
  }

  async function handleQuickStatus(e: Equipment, next: string) {
    if (e.status === next) return;
    try { await updateEquipment(e.id, { status: next }); toast.success(`Status: ${statusLabel(next)}`); }
    catch (err: any) { toast.error(err?.message ?? "Erro ao atualizar."); }
  }

  // ---- Card compartilhado ----
  function Card({ e }: { e: Equipment }) {
    const inUseBy = teamByEquip.get(e.id);
    const meta = categoryMeta(e.type);
    const CatIcon = meta.icon;
    return (
      <div className="group relative rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-md">
        <button
          onClick={() => { setEditing(e); setOpen(true); }}
          className="absolute inset-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Editar ${e.name}`}
        />
        <div className="relative pointer-events-none flex items-start gap-3">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${meta.hint}`}>
            <CatIcon className={`h-5 w-5 ${meta.color}`} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
              <Hash className="h-3 w-3" />{e.number}
            </div>
            <h3 className="mt-0.5 font-semibold leading-tight truncate">{e.name}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground truncate">
              {e.type}{e.subtype ? ` · ${e.subtype}` : ""}
            </p>
          </div>
        </div>

        <div className="relative mt-3 flex items-center justify-between gap-2">
          <div className="pointer-events-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  onClick={(ev) => ev.stopPropagation()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium transition hover:ring-2 hover:ring-primary/30 ${STATUS_CLASS[e.status] ?? "bg-muted"}`}
                  aria-label={`Alterar status (atual: ${statusLabel(e.status)})`}
                  title="Clique para alterar status"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[e.status]}`} />
                  {statusLabel(e.status)}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" onClick={(ev) => ev.stopPropagation()}>
                {EQUIPMENT_STATUSES.map((s) => (
                  <DropdownMenuItem key={s.value} onClick={() => handleQuickStatus(e, s.value)}>
                    <span className={`inline-block h-2 w-2 rounded-full mr-2 ${STATUS_DOT[s.value]}`} />
                    {s.label}
                    {e.status === s.value && <Check className="h-3.5 w-3.5 ml-auto text-muted-foreground" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="pointer-events-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  onClick={(ev) => ev.stopPropagation()}
                  className="rounded-md p-1 text-muted-foreground opacity-60 transition hover:bg-accent hover:text-foreground hover:opacity-100 group-hover:opacity-100"
                  aria-label="Ações"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(ev) => ev.stopPropagation()}>
                <DropdownMenuItem onClick={() => { setEditing(e); setOpen(true); }}>
                  <Pencil className="h-3.5 w-3.5 mr-2" /> Editar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => printEquipmentLabel(e)}>
                  <Printer className="h-3.5 w-3.5 mr-2" /> Imprimir Etiqueta
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runLabelExport(() => exportEquipmentLabelsPdf([e]), "PDF da etiqueta gerado.")}>
                  <FileText className="h-3.5 w-3.5 mr-2" /> Baixar PDF da Etiqueta
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => runLabelExport(() => exportEquipmentLabelJpeg(e), "Imagem da etiqueta gerada.")}>
                  <ImageIcon className="h-3.5 w-3.5 mr-2" /> Baixar JPEG da Etiqueta
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => handleDelete(e)}>
                  <Trash2 className="h-3.5 w-3.5 mr-2" /> Excluir
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {inUseBy && (
          <div className="relative pointer-events-none mt-2 flex items-center gap-1.5 text-[11px] text-warning-foreground dark:text-warning">
            <Users2 className="h-3 w-3" />
            Com equipe: <b className="truncate">{inUseBy}</b>
          </div>
        )}
        {e.notes && (
          <p className="relative pointer-events-none mt-2 line-clamp-2 text-xs text-muted-foreground/80">
            {e.notes}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Package className="h-5 w-5" /> Equipamentos ZFORCE
          </h2>
          <p className="text-sm text-muted-foreground">
            Banco de equipamentos organizados por categoria.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setLabelSettingsOpen(true)} variant="outline" size="sm">
            <Settings2 className="h-4 w-4 mr-1.5" /> Etiquetas
          </Button>
          <Button onClick={() => exportEquipmentCsv(filtered)} variant="outline" size="sm" disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-1.5" /> CSV
          </Button>
          <Button onClick={() => { setEditing(null); setOpen(true); }} size="sm">
            <Plus className="h-4 w-4 mr-1.5" /> Novo equipamento
          </Button>
        </div>
      </div>

      {/* Painel de controles */}
      <div className="rounded-xl border bg-card p-3 sm:p-4 space-y-3">
        {/* Chips de status (também filtram) */}
        <div className="flex flex-wrap gap-1.5">
          <StatusChip
            label="Todos"
            value={counts.total}
            active={status === "all"}
            onClick={() => setStatus("all")}
            tone="neutral"
          />
          <StatusChip
            label="Disponíveis"
            value={counts.disponivel}
            active={status === "disponivel"}
            onClick={() => setStatus(status === "disponivel" ? "all" : "disponivel")}
            tone="success"
          />
          <StatusChip
            label="Em uso"
            value={counts.em_uso}
            active={status === "em_uso"}
            onClick={() => setStatus(status === "em_uso" ? "all" : "em_uso")}
            tone="warning"
          />
          <StatusChip
            label="Manutenção"
            value={counts.manutencao}
            active={status === "manutencao"}
            onClick={() => setStatus(status === "manutencao" ? "all" : "manutencao")}
            tone="orange"
          />
          <StatusChip
            label="Baixados"
            value={counts.baixado}
            active={status === "baixado"}
            onClick={() => setStatus(status === "baixado" ? "all" : "baixado")}
            tone="muted"
          />
        </div>

        {/* Busca + filtros + ordenação + visão */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por número, nome, categoria..."
              className="pl-8"
            />
          </div>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as categorias</SelectItem>
              {EQUIPMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
            <SelectTrigger className="w-[170px]">
              <ArrowUpDown className="h-3.5 w-3.5 mr-1" /><SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="number">Ordenar por número</SelectItem>
              <SelectItem value="name">Ordenar por nome</SelectItem>
              <SelectItem value="recent">Mais recentes</SelectItem>
            </SelectContent>
          </Select>

          <div className="inline-flex rounded-md border bg-background overflow-hidden" role="group" aria-label="Modo de exibição">
            <ViewBtn active={view === "grouped"} onClick={() => setView("grouped")} label="Categorias" icon={<ListIcon className="h-3.5 w-3.5" />} />
            <ViewBtn active={view === "grid"} onClick={() => setView("grid")} label="Grade" icon={<LayoutGrid className="h-3.5 w-3.5" />} />
            <ViewBtn active={view === "table"} onClick={() => setView("table")} label="Tabela" icon={<Rows3 className="h-3.5 w-3.5" />} />
          </div>

          {view === "grouped" && grouped.length > 0 && (
            <Button
              variant="ghost" size="sm" className="text-xs"
              onClick={() => setOpenCategories(allOpen ? [] : allCategoryKeys)}
            >
              {allOpen ? <ChevronsDownUp className="h-3.5 w-3.5 mr-1" /> : <ChevronsUpDown className="h-3.5 w-3.5 mr-1" />}
              {allOpen ? "Recolher" : "Expandir"}
            </Button>
          )}

          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
              <X className="h-3.5 w-3.5 mr-1" /> Limpar
            </Button>
          )}
        </div>

        {/* Contador de resultados */}
        {hasActiveFilters && !loading && (
          <div className="text-xs text-muted-foreground pt-1">
            {filtered.length} {filtered.length === 1 ? "resultado" : "resultados"} de {counts.total}
          </div>
        )}
      </div>

      {loading ? (
        <CardsSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState hasFilters={hasActiveFilters} onClear={clearFilters} onCreate={() => { setEditing(null); setOpen(true); }} />
      ) : view === "grid" ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((e) => <Card key={e.id} e={e} />)}
        </div>
      ) : view === "table" ? (
        <TableView items={filtered} onEdit={(e) => { setEditing(e); setOpen(true); }} onDelete={handleDelete} teamByEquip={teamByEquip} onStatus={handleQuickStatus} />
      ) : (
        <Accordion type="multiple" value={openCategories} onValueChange={setOpenCategories} className="space-y-2">
          {grouped.map((g) => {
            const meta = categoryMeta(g.type);
            const Icon = meta.icon;
            return (
              <AccordionItem key={g.type} value={g.type} className="border rounded-xl bg-card overflow-hidden">
                <div className="relative">
                  <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-accent/40 [&[data-state=open]]:bg-accent/30">
                    <div className="flex-1 flex items-center gap-3 min-w-0 pr-8">
                      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${meta.hint}`}>
                        <Icon className={`h-5 w-5 ${meta.color}`} />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <div className="font-semibold flex items-center gap-2">
                          {g.type}
                          <span className="text-xs font-normal text-muted-foreground">
                            {g.counts.total} {g.counts.total === 1 ? "item" : "itens"}
                          </span>
                        </div>
                        <div className="flex gap-2.5 mt-1 text-[11px] text-muted-foreground flex-wrap">
                          {g.counts.disponivel > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-success" />{g.counts.disponivel} disp.</span>}
                          {g.counts.em_uso > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{g.counts.em_uso} em uso</span>}
                          {g.counts.manutencao > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{g.counts.manutencao} manut.</span>}
                          {g.counts.baixado > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />{g.counts.baixado} baix.</span>}
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>
                  <div className="absolute right-12 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1">
                    <Button aria-label="Imprimir etiquetas"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      title={`Imprimir todas as etiquetas de ${g.type}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        printEquipmentLabelsGroup(g.items);
                      }}
                    >
                      <Printer className="h-4 w-4" />
                    </Button>
                    <Button aria-label="Abrir documento"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                      title={`Baixar PDF com as etiquetas de ${g.type}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        runLabelExport(
                          () => exportEquipmentLabelsPdf(g.items, undefined, `etiquetas-${g.type}.pdf`),
                          "PDF das etiquetas gerado.",
                        );
                      }}
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <AccordionContent className="px-4 pb-4 pt-0">
                  <div className="space-y-4">
                    {g.subs.map(([subName, items]) => (
                      <div key={subName}>
                        <div className="flex items-center justify-between mb-2 mt-1">
                          {g.subs.length > 1 && (
                            <h4 className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold">
                              {subName} <span className="text-muted-foreground/60 font-normal normal-case">· {items.length}</span>
                            </h4>
                          )}
                          {g.subs.length > 1 && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[10px] text-muted-foreground hover:text-primary"
                                onClick={() => printEquipmentLabelsGroup(items)}
                              >
                                <Printer className="h-3 w-3 mr-1" /> Imprimir Subgrupo
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-[10px] text-muted-foreground hover:text-primary"
                                onClick={() =>
                                  runLabelExport(
                                    () => exportEquipmentLabelsPdf(items, undefined, `etiquetas-${subName}.pdf`),
                                    "PDF das etiquetas gerado.",
                                  )
                                }
                              >
                                <FileText className="h-3 w-3 mr-1" /> PDF
                              </Button>
                            </div>
                          )}
                        </div>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {items.map((e) => <Card key={e.id} e={e} />)}
                        </div>
                      </div>
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}

      <EquipmentDialog open={open} onOpenChange={setOpen} equipment={editing} />
      <LabelPrintSettingsDialog open={labelSettingsOpen} onOpenChange={setLabelSettingsOpen} sample={filtered[0] ?? null} />
    </div>
  );
}

function StatusChip({
  label, value, active, onClick, tone,
}: {
  label: string; value: number; active: boolean; onClick: () => void;
  tone: "neutral" | "success" | "warning" | "orange" | "muted";
}) {
  const toneCls = {
    neutral: active ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent",
    success: active ? "bg-success text-success-foreground border-success" : "bg-success/10 text-success hover:bg-success/15",
    warning: active ? "bg-warning text-warning-foreground border-warning" : "bg-warning/10 text-warning-foreground dark:text-warning hover:bg-warning/15",
    orange:  active ? "bg-warning text-warning-foreground border-warning" : "bg-warning/10 text-warning hover:bg-warning/15",
    muted:   active ? "bg-muted-foreground text-background border-muted-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80",
  }[tone];
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-xs font-medium transition ${toneCls}`}
    >
      <span>{label}</span>
      <span className={`inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1 text-[10px] font-bold ${active ? "bg-white/25" : "bg-background/60"}`}>
        {value}
      </span>
    </button>
  );
}

function EmptyState({
  hasFilters, onClear, onCreate,
}: { hasFilters: boolean; onClear: () => void; onCreate: () => void }) {
  return (
    <div className="rounded-xl border border-dashed bg-card p-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
        <PackageOpen className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="text-sm font-medium">
        {hasFilters ? "Nenhum equipamento encontrado" : "Nenhum equipamento cadastrado"}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {hasFilters ? "Ajuste os filtros ou limpe a busca." : "Comece cadastrando seu primeiro equipamento."}
      </p>
      <div className="mt-4 flex justify-center gap-2">
        {hasFilters ? (
          <Button variant="outline" size="sm" onClick={onClear}>
            <X className="h-3.5 w-3.5 mr-1.5" /> Limpar filtros
          </Button>
        ) : (
          <Button size="sm" onClick={onCreate}>
            <Plus className="h-3.5 w-3.5 mr-1.5" /> Novo equipamento
          </Button>
        )}
      </div>
    </div>
  );
}

function ViewBtn({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs transition ${active ? "bg-primary text-primary-foreground" : "hover:bg-accent"}`}
      aria-pressed={active}
    >
      {icon}<span className="hidden sm:inline">{label}</span>
    </button>
  );
}

function TableView({
  items, onEdit, onDelete, teamByEquip, onStatus,
}: {
  items: Equipment[];
  onEdit: (e: Equipment) => void;
  onDelete: (e: Equipment) => void;
  teamByEquip: Map<string, string>;
  onStatus: (e: Equipment, next: string) => void;
}) {
  return (
    <div className="bg-card border rounded-xl overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-xs uppercase text-muted-foreground bg-accent/40">
          <tr>
            <th className="text-left px-3 py-2 font-medium">Nº</th>
            <th className="text-left px-3 py-2 font-medium">Nome</th>
            <th className="text-left px-3 py-2 font-medium">Categoria</th>
            <th className="text-left px-3 py-2 font-medium">Subcategoria</th>
            <th className="text-left px-3 py-2 font-medium">Status</th>
            <th className="text-left px-3 py-2 font-medium">Com equipe</th>
            <th className="text-right px-3 py-2 font-medium">Ações</th>
          </tr>
        </thead>
        <tbody>
          {items.map((e) => {
            const meta = categoryMeta(e.type);
            const CatIcon = meta.icon;
            return (
              <tr key={e.id} className="border-t hover:bg-accent/20">
                <td className="px-3 py-2 font-mono text-xs text-muted-foreground">#{e.number}</td>
                <td className="px-3 py-2 font-medium">{e.name}</td>
                <td className="px-3 py-2 text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <CatIcon className={`h-3.5 w-3.5 ${meta.color}`} />
                    {e.type}
                  </span>
                </td>
                <td className="px-3 py-2 text-muted-foreground">{e.subtype ?? "—"}</td>
                <td className="px-3 py-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_CLASS[e.status] ?? "bg-muted"}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[e.status]}`} />
                        {statusLabel(e.status)}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {EQUIPMENT_STATUSES.map((s) => (
                        <DropdownMenuItem key={s.value} onClick={() => onStatus(e, s.value)}>
                          <span className={`inline-block h-2 w-2 rounded-full mr-2 ${STATUS_DOT[s.value]}`} />
                          {s.label}
                          {e.status === s.value && <Check className="h-3.5 w-3.5 ml-auto text-muted-foreground" />}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
                <td className="px-3 py-2 text-xs text-warning-foreground dark:text-warning">{teamByEquip.get(e.id) ?? ""}</td>
                <td className="px-3 py-2 text-right">
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => onEdit(e)} aria-label="Editar">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => onDelete(e)} aria-label="Excluir">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
