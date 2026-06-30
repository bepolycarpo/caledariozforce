import { useMemo, useState } from "react";
import { Plus, Trash2, Users, Package, Check, X, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import { statusLabel } from "@/lib/equipment";
import type { EventItem } from "@/lib/events";
import { toast } from "sonner";

interface Props {
  events: EventItem[];
}

export function EventEquipmentView({ events }: Props) {
  const { equipment } = useEquipment();
  const { teams, assignments, loading, createTeam, deleteTeam, assignEquipment, unassignEquipment, setReturned } = useEventTeams();

  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [eventChoice, setEventChoice] = useState<string>("custom");
  const [eventName, setEventName] = useState("");
  const [teamNotes, setTeamNotes] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [equipChoice, setEquipChoice] = useState<string>("");

  const assignmentsByTeam = useMemo(() => {
    const m = new Map<string, typeof assignments>();
    assignments.forEach((a) => {
      const list = m.get(a.team_id) ?? [];
      list.push(a); m.set(a.team_id, list);
    });
    return m;
  }, [assignments]);

  const equipmentById = useMemo(() => {
    const m = new Map<string, typeof equipment[number]>();
    equipment.forEach((e) => m.set(e.id, e));
    return m;
  }, [equipment]);

  const inUseIds = useMemo(() => new Set(assignments.filter((a) => !a.returned).map((a) => a.equipment_id)), [assignments]);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof teams>();
    teams.forEach((t) => {
      const key = t.event_id ?? t.event_name ?? "Sem evento";
      const list = m.get(key) ?? [];
      list.push(t); m.set(key, list);
    });
    return Array.from(m.entries()).map(([key, list]) => {
      const ev = events.find((e) => e.id === key);
      return { key, label: ev?.title ?? list[0]?.event_name ?? "Sem evento", date: ev?.date, teams: list };
    }).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  }, [teams, events]);

  function toggleExpand(id: string) {
    setExpanded((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  async function handleCreateTeam() {
    if (!teamName.trim()) { toast.error("Informe o nome da equipe."); return; }
    try {
      const ev = events.find((e) => e.id === eventChoice);
      await createTeam({
        event_id: ev?.id ?? null,
        event_name: ev?.title ?? (eventName.trim() || null),
        team_name: teamName.trim(),
        notes: teamNotes.trim() || null,
      });
      toast.success("Equipe cadastrada.");
      setTeamDialogOpen(false);
      setTeamName(""); setEventName(""); setTeamNotes(""); setEventChoice("custom");
    } catch (e: any) { toast.error(e?.message ?? "Erro ao salvar."); }
  }

  async function handleAssign(teamId: string) {
    if (!equipChoice) return;
    try {
      await assignEquipment(teamId, equipChoice);
      setEquipChoice(""); setAddingTo(null);
      toast.success("Equipamento atribuído.");
    } catch (e: any) {
      toast.error(e?.message?.includes("duplicate") ? "Equipamento já atribuído a esta equipe." : (e?.message ?? "Erro."));
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Users className="h-5 w-5" /> Checklist Equipamentos para Evento</h2>
          <p className="text-sm text-muted-foreground">Cadastre equipes e os equipamentos que cada uma levou para o evento.</p>
        </div>
        <Button onClick={() => setTeamDialogOpen(true)} size="sm"><Plus className="h-4 w-4 mr-1.5" /> Nova equipe</Button>
      </div>

      {loading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Carregando...</div>
      ) : grouped.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          Nenhuma equipe cadastrada ainda.
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map((g) => (
            <section key={g.key} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide">
                {g.label}{g.date && ` — ${new Date(g.date + "T00:00:00").toLocaleDateString("pt-BR")}`}
              </h3>
              <div className="space-y-2">
                {g.teams.map((t) => {
                  const list = assignmentsByTeam.get(t.id) ?? [];
                  const isOpen = expanded.has(t.id);
                  const returnedCount = list.filter((a) => a.returned).length;
                  return (
                    <div key={t.id} className="bg-card border rounded-lg">
                      <div className="flex items-center gap-2 p-3">
                        <button onClick={() => toggleExpand(t.id)} className="p-1 hover:bg-accent rounded" aria-label="Expandir">
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold">{t.team_name}</div>
                          {t.notes && <div className="text-xs text-muted-foreground truncate">{t.notes}</div>}
                        </div>
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          {list.length} eq. · {returnedCount} devolv.
                        </span>
                        <Button
                          variant="ghost" size="icon"
                          onClick={() => { if (confirm(`Excluir a equipe "${t.team_name}"?`)) deleteTeam(t.id); }}
                          aria-label="Excluir equipe"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {isOpen && (
                        <div className="border-t p-3 space-y-2">
                          {list.length === 0 && <p className="text-sm text-muted-foreground">Nenhum equipamento atribuído.</p>}
                          {list.map((a) => {
                            const eq = equipmentById.get(a.equipment_id);
                            if (!eq) return null;
                            return (
                              <div key={a.id} className={`flex items-center gap-2 p-2 rounded-md border ${a.returned ? "bg-emerald-500/5" : "bg-background"}`}>
                                <button
                                  onClick={() => setReturned(a.id, !a.returned)}
                                  className={`h-5 w-5 rounded border flex items-center justify-center ${a.returned ? "bg-emerald-500 border-emerald-500 text-white" : "border-muted-foreground/40"}`}
                                  aria-label={a.returned ? "Marcar como não devolvido" : "Marcar como devolvido"}
                                >
                                  {a.returned && <Check className="h-3 w-3" />}
                                </button>
                                <div className="flex-1 min-w-0">
                                  <div className={`text-sm font-medium ${a.returned ? "line-through text-muted-foreground" : ""}`}>
                                    <span className="font-mono text-xs text-muted-foreground mr-1.5">#{eq.number}</span>
                                    {eq.name}
                                  </div>
                                  <div className="text-xs text-muted-foreground">{eq.type} · {statusLabel(eq.status)}</div>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => unassignEquipment(a.id)} aria-label="Remover" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            );
                          })}
                          {addingTo === t.id ? (
                            <div className="flex gap-2 pt-1">
                              <Select value={equipChoice} onValueChange={setEquipChoice}>
                                <SelectTrigger className="flex-1"><SelectValue placeholder="Escolha um equipamento..." /></SelectTrigger>
                                <SelectContent>
                                  {equipment.length === 0 && <div className="px-2 py-1.5 text-sm text-muted-foreground">Cadastre equipamentos primeiro.</div>}
                                  {equipment.map((e) => {
                                    const taken = inUseIds.has(e.id);
                                    return (
                                      <SelectItem key={e.id} value={e.id}>
                                        #{e.number} — {e.name} {taken ? "(em uso)" : ""}
                                      </SelectItem>
                                    );
                                  })}
                                </SelectContent>
                              </Select>
                              <Button size="sm" onClick={() => handleAssign(t.id)} disabled={!equipChoice}>Adicionar</Button>
                              <Button size="sm" variant="ghost" onClick={() => { setAddingTo(null); setEquipChoice(""); }}>Cancelar</Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setAddingTo(t.id)} className="w-full">
                              <Package className="h-3.5 w-3.5 mr-1.5" /> Atribuir equipamento
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <Dialog open={teamDialogOpen} onOpenChange={setTeamDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nova equipe</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Evento</Label>
              <Select value={eventChoice} onValueChange={setEventChoice}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Outro / digitar manualmente</SelectItem>
                  {events.map((e) => <SelectItem key={e.id} value={e.id}>{e.title} ({new Date(e.date + "T00:00:00").toLocaleDateString("pt-BR")})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {eventChoice === "custom" && (
              <div>
                <Label htmlFor="event-name">Nome do evento</Label>
                <Input id="event-name" value={eventName} onChange={(e) => setEventName(e.target.value)} placeholder="ex: Casamento João e Maria" />
              </div>
            )}
            <div>
              <Label htmlFor="team-name">Nome da equipe *</Label>
              <Input id="team-name" value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="ex: Equipe A — Fotografia" />
            </div>
            <div>
              <Label htmlFor="team-notes">Observações</Label>
              <Textarea id="team-notes" value={teamNotes} onChange={(e) => setTeamNotes(e.target.value)} rows={3} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeamDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateTeam}>Criar equipe</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
