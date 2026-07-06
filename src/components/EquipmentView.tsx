import { useMemo, useState } from "react";
import {
  Plus, Search, Package, Hash, Download, Pencil, Trash2, ArrowUpDown,
  LayoutGrid, List as ListIcon, Rows3, ChevronsUpDown, ChevronsDownUp, Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import {
  EQUIPMENT_TYPES, EQUIPMENT_STATUSES, statusLabel, categoryMeta,
  type Equipment,
} from "@/lib/equipment";
import { EquipmentDialog } from "@/components/EquipmentDialog";
import { exportEquipmentCsv } from "@/lib/export";
import { toast } from "sonner";

const STATUS_CLASS: Record<string, string> = {
  disponivel: "bg-success/10 text-success",
  em_uso: "bg-warning/10 text-warning-foreground dark:text-warning",
  manutencao: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  baixado: "bg-muted text-muted-foreground line-through",
};

const STATUS_DOT: Record<string, string> = {
  disponivel: "bg-success",
  em_uso: "bg-warning",
  manutencao: "bg-orange-500",
  baixado: "bg-muted-foreground/50",
};

type SortKey = "number" | "name" | "recent";
type ViewMode = "grouped" | "grid" | "table";

export function EquipmentView() {
  const { equipment, loading, deleteEquipment, updateEquipment } = useEquipment();
  const { teams, assignments } = useEventTeams();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("number");
  const [view, setView] = useState<ViewMode>("grouped");
  const [openCategories, setOpenCategories] = useState<string[]>([]);

  // mapa: equipment_id -> nome da equipe que o tem (apenas não devolvidos)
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

  // Agrupamento por categoria (na ordem oficial da taxonomia) e depois por subcategoria.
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
      // categorias fora da taxonomia oficial (defensivo)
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
      const subs = Array.from(bySub.entries())
        .sort((a, b) => {
          // "Sem subcategoria" por último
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

  async function handleDelete(e: Equipment) {
    if (!confirm(`Excluir o equipamento "${e.name}" (#${e.number})?`)) return;
    try { await deleteEquipment(e.id); toast.success("Equipamento excluído."); }
    catch (err: any) { toast.error(err?.message ?? "Erro ao excluir."); }
  }

  async function handleQuickStatus(e: Equipment, next: string) {
    if (e.status === next) return;
    try { await updateEquipment(e.id, { status: next }); toast.success(`Status: ${statusLabel(next)}`); }
    catch (err: any) { toast.error(err?.message ?? "Erro ao atualizar."); }
  }

  // ---- Card compartilhado (grade e agrupado) ----
  function Card({ e }: { e: Equipment }) {
    const inUseBy = teamByEquip.get(e.id);
    return (
      <div className="bg-card border rounded-lg p-4 hover:shadow-md transition group relative">
        <button
          onClick={() => { setEditing(e); setOpen(true); }}
          className="absolute inset-0 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={`Editar ${e.name}`}
        />
        <div className="flex items-start justify-between gap-2 relative pointer-events-none">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
            <Hash className="h-3 w-3" />{e.number}
          </div>
          <div className="pointer-events-auto">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  onClick={(ev) => ev.stopPropagation()}
                  className={`text-[10px] px-1.5 py-0.5 rounded font-medium hover:ring-2 hover:ring-primary/30 transition ${STATUS_CLASS[e.status] ?? "bg-muted"}`}
                  aria-label={`Alterar status (atual: ${statusLabel(e.status)})`}
                  title="Clique para alterar status"
                >
                  {statusLabel(e.status)}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(ev) => ev.stopPropagation()}>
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
        </div>
        <h3 className="font-semibold mt-1.5 leading-tight relative pointer-events-none">{e.name}</h3>
        <p className="text-xs text-muted-foreground mt-0.5 relative pointer-events-none">
          {e.type}{e.subtype ? ` · ${e.subtype}` : ""}
        </p>
        {inUseBy && (
          <p className="text-[11px] text-warning-foreground dark:text-warning mt-1.5 relative pointer-events-none">
            📌 Com equipe: <b>{inUseBy}</b>
          </p>
        )}
        {e.notes && <p className="text-xs text-muted-foreground/80 mt-2 line-clamp-2 relative pointer-events-none">{e.notes}</p>}
        <div className="relative flex gap-1 mt-3 opacity-0 group-hover:opacity-100 transition justify-end">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(ev) => { ev.stopPropagation(); setEditing(e); setOpen(true); }} aria-label="Editar">
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={(ev) => { ev.stopPropagation(); handleDelete(e); }} aria-label="Excluir">
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Package className="h-5 w-5" /> Checklist de Equipamentos</h2>
          <p className="text-sm text-muted-foreground">Banco de equipamentos organizados por categoria.</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => exportEquipmentCsv(filtered)} variant="outline" size="sm" disabled={filtered.length === 0}>
            <Download className="h-4 w-4 mr-1.5" /> CSV
          </Button>
          <Button onClick={() => { setEditing(null); setOpen(true); }} size="sm">
            <Plus className="h-4 w-4 mr-1.5" /> Novo equipamento
          </Button>
        </div>
      </div>

      {/* Totais globais */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-w-3xl">
        <StatCard label="Total" value={counts.total} tone="primary" />
        <StatCard label="Disponíveis" value={counts.disponivel} tone="success" />
        <StatCard label="Em uso" value={counts.em_uso} tone="warning" />
        <StatCard label="Manutenção" value={counts.manutencao} tone="orange" />
        <StatCard label="Baixados" value={counts.baixado} tone="muted" />
      </div>

      {/* Filtros + view */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por número, nome, categoria ou subcategoria..." className="pl-8" />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-[170px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas as categorias</SelectItem>
            {EQUIPMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {EQUIPMENT_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
          <SelectTrigger className="w-[170px]"><ArrowUpDown className="h-3.5 w-3.5 mr-1" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="number">Ordenar por número</SelectItem>
            <SelectItem value="name">Ordenar por nome</SelectItem>
            <SelectItem value="recent">Mais recentes</SelectItem>
          </SelectContent>
        </Select>

        {/* Alternador de visão */}
        <div className="inline-flex rounded-md border bg-card overflow-hidden" role="group" aria-label="Modo de exibição">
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
            {allOpen ? "Recolher todas" : "Expandir todas"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          {equipment.length === 0
            ? `Nenhum equipamento cadastrado. Clique em "Novo equipamento" para começar.`
            : "Nenhum equipamento corresponde aos filtros."}
        </div>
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
              <AccordionItem key={g.type} value={g.type} className="border rounded-lg bg-card overflow-hidden">
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-accent/40 [&[data-state=open]]:bg-accent/30">
                  <div className="flex-1 flex items-center gap-3 min-w-0">
                    <div className={`h-9 w-9 rounded-md flex items-center justify-center ${meta.hint}`}>
                      <Icon className={`h-4.5 w-4.5 ${meta.color}`} />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="font-semibold flex items-center gap-2">
                        {g.type}
                        <span className="text-xs font-normal text-muted-foreground">
                          ({g.counts.total} {g.counts.total === 1 ? "item" : "itens"})
                        </span>
                      </div>
                      <div className="flex gap-2.5 mt-1 text-[11px] text-muted-foreground flex-wrap">
                        {g.counts.disponivel > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-success" />{g.counts.disponivel} disp.</span>}
                        {g.counts.em_uso > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-warning" />{g.counts.em_uso} em uso</span>}
                        {g.counts.manutencao > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" />{g.counts.manutencao} manut.</span>}
                        {g.counts.baixado > 0 && <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />{g.counts.baixado} baix.</span>}
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="px-4 pb-4 pt-0">
                  <div className="space-y-4">
                    {g.subs.map(([subName, items]) => (
                      <div key={subName}>
                        {g.subs.length > 1 && (
                          <h4 className="text-[11px] uppercase tracking-wide text-muted-foreground font-semibold mb-2 mt-1">
                            {subName} <span className="text-muted-foreground/60 font-normal normal-case">· {items.length}</span>
                          </h4>
                        )}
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
    </div>
  );
}

function StatCard({ label, value, tone }: { label: string; value: number; tone: "primary" | "success" | "warning" | "orange" | "muted" }) {
  const toneCls = {
    primary: "bg-accent/50 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning dark:text-warning",
    orange: "bg-orange-500/10 text-orange-600",
    muted: "bg-muted text-muted-foreground",
  }[tone];
  return (
    <div className={`rounded-md p-2.5 text-center ${toneCls.split(" ")[0]}`}>
      <div className={`text-xl font-bold ${toneCls.split(" ").slice(1).join(" ")}`}>{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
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
    <div className="bg-card border rounded-lg overflow-x-auto">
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
          {items.map((e) => (
            <tr key={e.id} className="border-t hover:bg-accent/20">
              <td className="px-3 py-2 font-mono text-xs text-muted-foreground">#{e.number}</td>
              <td className="px-3 py-2 font-medium">{e.name}</td>
              <td className="px-3 py-2 text-muted-foreground">{e.type}</td>
              <td className="px-3 py-2 text-muted-foreground">{e.subtype ?? "—"}</td>
              <td className="px-3 py-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${STATUS_CLASS[e.status] ?? "bg-muted"}`}>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
