import { useMemo, useState } from "react";
import { Plus, Search, Package, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEquipment } from "@/hooks/use-equipment";
import { EQUIPMENT_TYPES, EQUIPMENT_STATUSES, statusLabel, type Equipment } from "@/lib/equipment";
import { EquipmentDialog } from "@/components/EquipmentDialog";

const STATUS_CLASS: Record<string, string> = {
  disponivel: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  em_uso: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  manutencao: "bg-orange-500/10 text-orange-700 dark:text-orange-300",
  baixado: "bg-muted text-muted-foreground line-through",
};

export function EquipmentView() {
  const { equipment, loading } = useEquipment();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return equipment.filter((e) => {
      if (type !== "all" && e.type !== type) return false;
      if (status !== "all" && e.status !== status) return false;
      if (q && !(`${e.number} ${e.name} ${e.type}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [equipment, search, type, status]);

  const counts = useMemo(() => ({
    total: equipment.length,
    disponivel: equipment.filter((e) => e.status === "disponivel").length,
    em_uso: equipment.filter((e) => e.status === "em_uso").length,
  }), [equipment]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Package className="h-5 w-5" /> Checklist de Equipamentos</h2>
          <p className="text-sm text-muted-foreground">Banco de equipamentos disponíveis para uso da equipe.</p>
        </div>
        <Button onClick={() => { setEditing(null); setOpen(true); }} size="sm"><Plus className="h-4 w-4 mr-1.5" /> Novo equipamento</Button>
      </div>

      <div className="grid grid-cols-3 gap-2 max-w-md">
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
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar..." className="pl-8" />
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
      </div>

      {loading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          Nenhum equipamento cadastrado. Clique em "Novo equipamento" para começar.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((e) => (
            <button
              key={e.id}
              onClick={() => { setEditing(e); setOpen(true); }}
              className="bg-card border rounded-lg p-4 text-left hover:shadow-md transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono">
                  <Hash className="h-3 w-3" />{e.number}
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${STATUS_CLASS[e.status] ?? "bg-muted"}`}>
                  {statusLabel(e.status)}
                </span>
              </div>
              <h3 className="font-semibold mt-1.5 leading-tight">{e.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{e.type}</p>
              {e.notes && <p className="text-xs text-muted-foreground/80 mt-2 line-clamp-2">{e.notes}</p>}
            </button>
          ))}
        </div>
      )}

      <EquipmentDialog open={open} onOpenChange={setOpen} equipment={editing} />
    </div>
  );
}
