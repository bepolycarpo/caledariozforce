import { useMemo, useState } from "react";
import { Plus, Trash2, Users, Package, Check, X, ChevronDown, ChevronRight, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import { statusLabel, EQUIPMENT_TYPES } from "@/lib/equipment";
import type { EventItem } from "@/lib/events";
import { toast } from "sonner";

interface Props {
  events: EventItem[];
}

export function EventEquipmentView({ events }: Props) {
  const { equipment } = useEquipment();
  const { teams, assignments, loading, createTeam, updateTeam, deleteTeam, assignEquipment, unassignEquipment, setReturned } = useEventTeams();

  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const [teamName, setTeamName] = useState("");
  const [eventChoice, setEventChoice] = useState<string>("custom");
  const [eventName, setEventName] = useState("");
  const [teamNotes, setTeamNotes] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [equipPicker, setEquipPicker] = useState<{ teamId: string } | null>(null);
  const [pickerType, setPickerType] = useState<string>("all");
  const [pickerSearch, setPickerSearch] = useState("");
  const [memberInput, setMemberInput] = useState<Record<string, string>>({});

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

  const inUseTeamByEquip = useMemo(() => {
    const m = new Map<string, string>(); // equipment_id -> team_id (only non-returned)
    assignments.forEach((a) => { if (!a.returned) m.set(a.equipment_id, a.team_id); });
    return m;
  }, [assignments]);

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
        members: [],
        notes: teamNotes.trim() || null,
      });
      toast.success("Equipe cadastrada.");
      setTeamDialogOpen(false);
      setTeamName(""); setEventName(""); setTeamNotes(""); setEventChoice("custom");
    } catch (e: any) { toast.error(e?.message ?? "Erro ao salvar."); }
  }

  async function addMember(team: typeof teams[number]) {
    const name = (memberInput[team.id] ?? "").trim();
    if (!name) return;
    try {
      await updateTeam(team.id, { members: [...(team.members ?? []), name] });
      setMemberInput((p) => ({ ...p, [team.id]: "" }));
    } catch (e: any) { toast.error(e?.message ?? "Erro."); }
  }

  async function removeMember(team: typeof teams[number], idx: number) {
    try {
      const next = [...(team.members ?? [])];
      next.splice(idx, 1);
      await updateTeam(team.id, { members: next });
    } catch (e: any) { toast.error(e?.message ?? "Erro."); }
  }

  async function toggleEquipment(teamId: string, equipmentId: string) {
    const existing = assignments.find((a) => a.team_id === teamId && a.equipment_id === equipmentId);
    try {
      if (existing) await unassignEquipment(existing.id);
      else await assignEquipment(teamId, equipmentId);
    } catch (e: any) { toast.error(e?.message ?? "Erro."); }
  }

  const pickerEquipment = useMemo(() => {
    const q = pickerSearch.toLowerCase().trim();
    return equipment.filter((e) => {
      if (pickerType !== "all" && e.type !== pickerType) return false;
      if (q && !(`${e.number} ${e.name} ${e.type}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [equipment, pickerType, pickerSearch]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Users className="h-5 w-5" /> Checklist Equipamentos para Evento</h2>
          <p className="text-sm text-muted-foreground">Cadastre equipes, seus participantes e os equipamentos utilizados.</p>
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
                  const members = t.members ?? [];
                  return (
                    <div key={t.id} className="bg-card border rounded-lg">
                      <div className="flex items-center gap-2 p-3">
                        <button onClick={() => toggleExpand(t.id)} className="p-1 hover:bg-accent rounded" aria-label="Expandir">
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold">{t.team_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {members.length} participante{members.length === 1 ? "" : "s"} · {list.length} equipamento{list.length === 1 ? "" : "s"} · {returnedCount} devolv.
                          </div>
                        </div>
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
                        <div className="border-t p-4 grid md:grid-cols-2 gap-5">
                          {/* PARTICIPANTES */}
                          <div className="space-y-2">
                            <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5" /> A equipe é composta por
                            </h4>
                            <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                              {members.length === 0 && <span className="text-xs text-muted-foreground">Nenhum participante.</span>}
                              {members.map((m, i) => (
                                <span key={`${m}-${i}`} className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-medium px-2 py-1 rounded-full">
                                  {m}
                                  <button onClick={() => removeMember(t, i)} aria-label={`Remover ${m}`} className="hover:text-destructive">
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                            <form
                              onSubmit={(e) => { e.preventDefault(); addMember(t); }}
                              className="flex gap-2"
                            >
                              <Input
                                value={memberInput[t.id] ?? ""}
                                onChange={(e) => setMemberInput((p) => ({ ...p, [t.id]: e.target.value }))}
                                placeholder="Nome do participante..."
                                className="h-8 text-sm"
                              />
                              <Button type="submit" size="sm" variant="outline" className="h-8">
                                <UserPlus className="h-3.5 w-3.5 mr-1" /> Adicionar
                              </Button>
                            </form>
                            {t.notes && <p className="text-xs text-muted-foreground pt-2 border-t whitespace-pre-line">{t.notes}</p>}
                          </div>

                          {/* EQUIPAMENTOS UTILIZADOS */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide flex items-center gap-1.5">
                                <Package className="h-3.5 w-3.5" /> Equipamentos utilizados pela equipe
                              </h4>
                              <Button
                                size="sm" variant="outline" className="h-7 text-xs"
                                onClick={() => { setEquipPicker({ teamId: t.id }); setPickerSearch(""); setPickerType("all"); }}
                              >
                                <Plus className="h-3 w-3 mr-1" /> Selecionar
                              </Button>
                            </div>
                            {list.length === 0 ? (
                              <p className="text-xs text-muted-foreground">Nenhum equipamento atribuído. Clique em "Selecionar" para escolher do banco.</p>
                            ) : (
                              <div className="space-y-1.5">
                                {list.map((a) => {
                                  const eq = equipmentById.get(a.equipment_id);
                                  if (!eq) return null;
                                  return (
                                    <div key={a.id} className={`flex items-center gap-2 p-2 rounded-md border ${a.returned ? "bg-emerald-500/5" : "bg-background"}`}>
                                      <button
                                        onClick={() => setReturned(a.id, !a.returned)}
                                        className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 ${a.returned ? "bg-emerald-500 border-emerald-500 text-white" : "border-muted-foreground/40"}`}
                                        aria-label={a.returned ? "Marcar como não devolvido" : "Marcar como devolvido"}
                                      >
                                        {a.returned && <Check className="h-3 w-3" />}
                                      </button>
                                      <div className="flex-1 min-w-0">
                                        <div className={`text-sm font-medium truncate ${a.returned ? "line-through text-muted-foreground" : ""}`}>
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
                              </div>
                            )}
                          </div>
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

      {/* Dialog: nova equipe */}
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
            <p className="text-xs text-muted-foreground">Participantes e equipamentos são adicionados depois, dentro do cartão da equipe.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTeamDialogOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreateTeam}>Criar equipe</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog: seletor visual de equipamentos */}
      <Dialog open={!!equipPicker} onOpenChange={(v) => { if (!v) setEquipPicker(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Selecionar equipamentos do banco</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Input
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Buscar por número, nome ou tipo..."
                className="flex-1 min-w-[200px]"
              />
              <Select value={pickerType} onValueChange={setPickerType}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  {EQUIPMENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">Clique em um equipamento para incluir/remover desta equipe.</p>
            <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
              {pickerEquipment.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">Nenhum equipamento encontrado.</p>
              )}
              {pickerEquipment.map((e) => {
                const teamId = equipPicker?.teamId;
                if (!teamId) return null;
                const selected = assignments.some((a) => a.team_id === teamId && a.equipment_id === e.id);
                const usedByOther = inUseTeamByEquip.get(e.id);
                const lockedByOther = !!usedByOther && usedByOther !== teamId;
                const otherTeamName = lockedByOther ? teams.find((t) => t.id === usedByOther)?.team_name : null;
                return (
                  <button
                    key={e.id}
                    onClick={() => toggleEquipment(teamId, e.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-md border text-left transition ${
                      selected ? "bg-primary/10 border-primary" : lockedByOther ? "bg-muted/40 hover:bg-muted/60" : "bg-background hover:bg-accent"
                    }`}
                  >
                    <div className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 ${selected ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40"}`}>
                      {selected && <Check className="h-3 w-3" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        <span className="font-mono text-xs text-muted-foreground mr-1.5">#{e.number}</span>
                        {e.name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {e.type} · {statusLabel(e.status)}
                        {lockedByOther && <span className="ml-1 text-amber-600">· em uso por {otherTeamName ?? "outra equipe"}</span>}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setEquipPicker(null)}>Concluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
