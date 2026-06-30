import { useMemo, useState } from "react";
import { Plus, Search, Package, Hash, Download, Pencil, Trash2, ArrowUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import { EQUIPMENT_TYPES, EQUIPMENT_STATUSES, statusLabel, type Equipment } from "@/lib/equipment";
import { EquipmentDialog } from "@/components/EquipmentDialog";
import { exportEquipmentCsv } from "@/lib/export";
import { toast } from "sonner";

const STATUS_CLASS: Record<string, string> = {
  disponivel: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  em_uso: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  manutencao: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  baixado: "bg-muted text-muted-foreground line-through",
};

type SortKey = "number" | "name" | "recent";

export function EquipmentView() {
  const { equipment, loading, deleteEquipment } = useEquipment();
  const { teams, assignments } = useEventTeams();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("number");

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

  const counts = useMemo(() => ({
    total: equipment.length,
    disponivel: equipment.filter((e) => e.status === "disponivel").length,
    em_uso: equipment.filter((e) => e.status === "em_uso").length,
    manutencao: equipment.filter((e) => e.status === "manutencao").length,
  }), [equipment]);

  async function handleDelete(e: Equipment) {
    if (!confirm(`Excluir o equipamento "${e.name}" (#${e.number})?`)) return;
    try { await deleteEquipment(e.id); toast.success("Equipamento excluído."); }
    catch (err: any) { toast.error(err?.message ?? "Erro ao excluir."); }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Package className="h-5 w-5" /> Checklist de Equipamentos</h2>
          <p className="text-sm text-muted-foreground">Banco de equipamentos disponíveis para uso da equipe.</p>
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-2xl">
        <div className="bg-accent/50 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-primary">{counts.total}</div>
          <div className="text-[10px] text-muted-foreground">Total</div>
        </div>
        <div className="bg-emerald-500/10 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-emerald-600">{counts.disponivel}</div>
          <div className="text-[10px] text-muted-foreground">Disponíveis</div>
        </div>
        <div className="bg-amber-500/10 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-amber-600">{counts.em_uso}</div>
          <div className="text-[10px] text-muted-foreground">Em uso</div>
        </div>
        <div className="bg-orange-500/10 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-orange-600">{counts.manutencao}</div>
          <div className="text-[10px] text-muted-foreground">Manutenção</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por número, nome ou tipo..." className="pl-8" />
        </div>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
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
      </div>

      {loading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          {equipment.length === 0
            ? `Nenhum equipamento cadastrado. Clique em "Novo equipamento" para começar.`
            : "Nenhum equipamento corresponde aos filtros."}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((e) => {
            const inUseBy = teamByEquip.get(e.id);
            return (
              <div key={e.id} className="bg-card border rounded-lg p-4 hover:shadow-md transition group relative">
                <button
                  onClick={() => { setEditing(e); setOpen(true); }}
                  className="absolute inset-0 rounded-lg"
                  aria-label={`Editar ${e.name}`}
                />
                <div className="flex items-start justify-between gap-2 relative pointer-events-none">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                    <Hash className="h-3 w-3" />{e.number}
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${STATUS_CLASS[e.status] ?? "bg-muted"}`}>
                    {statusLabel(e.status)}
                  </span>
                </div>
                <h3 className="font-semibold mt-1.5 leading-tight relative pointer-events-none">{e.name}</h3>
                <p className="text-xs text-muted-foreground mt-0.5 relative pointer-events-none">{e.type}{e.subtype ? ` · ${e.subtype}` : ""}</p>
                {inUseBy && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 relative pointer-events-none">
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
          })}
        </div>
      )}

      <EquipmentDialog open={open} onOpenChange={setOpen} equipment={editing} />
    </div>
  );
}
