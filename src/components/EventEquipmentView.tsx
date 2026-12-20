import { useMemo, useState } from "react";
import { Plus, Trash2, Users, Package, Check, X, ChevronDown, ChevronRight, UserPlus, Search, Printer, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useEquipment, useEventTeams } from "@/hooks/use-equipment";
import { statusLabel, EQUIPMENT_TYPES, categoryMeta } from "@/lib/equipment";
import type { EventItem } from "@/lib/events";
import { printTeamHandover } from "@/lib/export";
import { CardsSkeleton } from "@/components/LoadingSkeletons";
import { toast } from "sonner";
import { localDateISO } from "@/lib/task-core";
import { confirmDialog } from "@/components/ConfirmHost";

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
  const [search, setSearch] = useState("");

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
    const m = new Map<string, string>();
    assignments.forEach((a) => { if (!a.returned) m.set(a.equipment_id, a.team_id); });
    return m;
  }, [assignments]);

  // Aplica busca: por nome de equipe, evento, participante ou equipamento (#número ou nome)
  const visibleTeamIds = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return null; // null => mostrar tudo
    const ok = new Set<string>();
    teams.forEach((t) => {
      const haystack = [t.team_name, t.event_name, ...(t.members ?? [])].filter(Boolean).join(" ").toLowerCase();
      if (haystack.includes(q)) { ok.add(t.id); return; }
      const ev = events.find((e) => e.id === t.event_id);
      if (ev && ev.title.toLowerCase().includes(q)) { ok.add(t.id); return; }
      const list = assignmentsByTeam.get(t.id) ?? [];
      if (list.some((a) => {
        const eq = equipmentById.get(a.equipment_id);
        return eq && (`${eq.number} ${eq.name} ${eq.type}`.toLowerCase().includes(q));
      })) { ok.add(t.id); }
    });
    return ok;
  }, [search, teams, events, assignmentsByTeam, equipmentById]);

  const grouped = useMemo(() => {
    const filteredTeams = visibleTeamIds ? teams.filter((t) => visibleTeamIds.has(t.id)) : teams;
    const m = new Map<string, typeof teams>();
    filteredTeams.forEach((t) => {
      const key = t.event_id ?? t.event_name ?? "Sem evento";
      const list = m.get(key) ?? [];
      list.push(t); m.set(key, list);
    });
    return Array.from(m.entries()).map(([key, list]) => {
      const ev = events.find((e) => e.id === key);
      return { key, label: ev?.title ?? list[0]?.event_name ?? "Sem evento", date: ev?.date, teams: list };
    }).sort((a, b) => {
      // próximos primeiro: datas futuras crescentes, depois passadas decrescentes, depois sem data
      const ad = a.date ?? "", bd = b.date ?? "";
      if (!ad && !bd) return 0;
      if (!ad) return 1;
      if (!bd) return -1;
      const today = localDateISO();
      const aFuture = ad >= today, bFuture = bd >= today;
      if (aFuture && bFuture) return ad.localeCompare(bd);
      if (aFuture) return -1;
      if (bFuture) return 1;
      return bd.localeCompare(ad);
    });
  }, [teams, events, visibleTeamIds]);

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
      const created = await createTeam({
        event_id: ev?.id ?? null,
        event_name: ev?.title ?? (eventName.trim() || null),
        team_name: teamName.trim(),
        members: [],
        notes: teamNotes.trim() || null,
      });
      toast.success("Equipe cadastrada.");
      setExpanded((prev) => { const n = new Set(prev); n.add(created.id); return n; });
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

  async function markAllReturned(teamId: string, value: boolean) {
    const list = assignmentsByTeam.get(teamId) ?? [];
    const pending = list.filter((a) => a.returned !== value);
    if (pending.length === 0) return;
    try {
      await Promise.all(pending.map((a) => setReturned(a.id, value)));
      toast.success(value ? "Todos marcados como devolvidos." : "Devoluções desfeitas.");
    } catch (e: any) { toast.error(e?.message ?? "Erro."); }
  }

  function handlePrint(team: typeof teams[number]) {
    const ev = events.find((e) => e.id === team.event_id);
    const eventLabel = ev?.title ?? team.event_name ?? "Sem evento";
    const list = assignmentsByTeam.get(team.id) ?? [];
    printTeamHandover(team, list, equipmentById, eventLabel, ev?.date);
  }

  const pickerEquipment = useMemo(() => {
    const q = pickerSearch.toLowerCase().trim();
    return equipment.filter((e) => {
      if (pickerType !== "all" && e.type !== pickerType) return false;
      if (q && !(`${e.number} ${e.name} ${e.type}`.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [equipment, pickerType, pickerSearch]);

  // Totais de cabeçalho
  const headerCounts = useMemo(() => {
    const totalTeams = teams.length;
    const totalAssign = assignments.length;
    const returned = assignments.filter((a) => a.returned).length;
    const pending = totalAssign - returned;
    return { totalTeams, totalAssign, returned, pending };
  }, [teams, assignments]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Users className="h-5 w-5" /> Equipamentos ZFORCE para Evento</h2>
          <p className="text-sm text-muted-foreground">Cadastre equipes, seus participantes e os equipamentos utilizados.</p>
        </div>
        <Button onClick={() => setTeamDialogOpen(true)} size="sm"><Plus className="h-4 w-4 mr-1.5" /> Nova equipe</Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-2xl">
        <div className="bg-accent/50 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-primary">{headerCounts.totalTeams}</div>
          <div className="text-[10px] text-muted-foreground">Equipes</div>
        </div>
        <div className="bg-accent/50 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-primary">{headerCounts.totalAssign}</div>
          <div className="text-[10px] text-muted-foreground">Itens alocados</div>
        </div>
        <div className="bg-warning/10 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-warning dark:text-warning">{headerCounts.pending}</div>
          <div className="text-[10px] text-muted-foreground">A devolver</div>
        </div>
        <div className="bg-success/10 rounded-md p-2.5 text-center">
          <div className="text-xl font-bold text-success">{headerCounts.returned}</div>
          <div className="text-[10px] text-muted-foreground">Devolvidos</div>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar equipe, evento, participante ou equipamento..."
          className="pl-8"
        />
      </div>

      {loading ? (
        <CardsSkeleton count={4} />
      ) : grouped.length === 0 ? (
        <div className="bg-card border rounded-lg p-8 text-center text-muted-foreground text-sm">
          {teams.length === 0 ? "Nenhuma equipe cadastrada ainda." : "Nenhuma equipe corresponde à busca."}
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
                  const pct = list.length > 0 ? Math.round((returnedCount / list.length) * 100) : 0;
                  const allReturned = list.length > 0 && returnedCount === list.length;
                  return (
                    <div key={t.id} className="bg-card border rounded-lg">
                      <div className="flex items-center gap-2 p-3">
                        <button onClick={() => toggleExpand(t.id)} className="p-1 hover:bg-accent rounded" aria-label="Expandir">
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold flex items-center gap-2">
                            {t.team_name}
                            {allReturned && <span className="text-[10px] bg-success/15 text-success px-1.5 py-0.5 rounded font-medium">tudo devolvido</span>}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {members.length} participante{members.length === 1 ? "" : "s"} · {list.length} equip. · {returnedCount}/{list.length || 0} devolv.
                          </div>
                          {list.length > 0 && (
                            <div className="h-1 mt-1.5 w-full max-w-[260px] bg-muted rounded-full overflow-hidden">
                              <div className={`h-full transition-all ${allReturned ? "bg-success" : "bg-warning"}`} style={{ width: `${pct}%` }} />
                            </div>
                          )}
                        </div>
                        <Button
                          variant="ghost" size="icon"
                          onClick={() => handlePrint(t)}
                          aria-label="Imprimir ficha de saída"
                          title="Imprimir ficha de saída"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost" size="icon"
                          onClick={async () => { if (await confirmDialog(`Excluir a equipe "${t.team_name}"?`)) deleteTeam(t.id); }}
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
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground tracking-wide flex items-center gap-1.5">
                                <Package className="h-3.5 w-3.5" /> Equipamentos utilizados pela equipe
                              </h4>
                              <div className="flex gap-1">
                                {list.length > 0 && (
                                  <Button
                                    size="sm" variant="outline" className="h-7 text-xs"
                                    onClick={() => markAllReturned(t.id, !allReturned)}
                                    title={allReturned ? "Desmarcar devoluções" : "Marcar tudo como devolvido"}
                                  >
                                    <CheckCheck className="h-3 w-3 mr-1" /> {allReturned ? "Desmarcar" : "Devolver tudo"}
                                  </Button>
                                )}
                                <Button
                                  size="sm" variant="outline" className="h-7 text-xs"
                                  onClick={() => { setEquipPicker({ teamId: t.id }); setPickerSearch(""); setPickerType("all"); }}
                                >
                                  <Plus className="h-3 w-3 mr-1" /> Selecionar
                                </Button>
                              </div>
                            </div>
                            {list.length === 0 ? (
                              <p className="text-xs text-muted-foreground">Nenhum equipamento atribuído. Clique em "Selecionar" para escolher do banco.</p>
                            ) : (
                              <div className="space-y-1.5">
                                {list
                                  .slice()
                                  .sort((a, b) => {
                                    const ea = equipmentById.get(a.equipment_id);
                                    const eb = equipmentById.get(b.equipment_id);
                                    return (ea?.number ?? "").localeCompare(eb?.number ?? "", "pt-BR", { numeric: true });
                                  })
                                  .map((a) => {
                                  const eq = equipmentById.get(a.equipment_id);
                                  if (!eq) return null;
                                  return (
                                    <div key={a.id} className={`flex items-center gap-2 p-2 rounded-md border ${a.returned ? "bg-success/5" : "bg-background"}`}>
                                      <button
                                        onClick={() => setReturned(a.id, !a.returned)}
                                        className={`h-5 w-5 rounded border flex items-center justify-center shrink-0 ${a.returned ? "bg-success border-success text-white" : "border-muted-foreground/40"}`}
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
            <p className="text-xs text-muted-foreground">Clique em um equipamento para incluir/remover desta equipe. Agrupados por categoria.</p>
            <div className="max-h-[420px] overflow-y-auto space-y-4 pr-1">
              {pickerEquipment.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-6">Nenhum equipamento encontrado.</p>
              )}
              {(() => {
                const byCat = new Map<string, typeof pickerEquipment>();
                pickerEquipment.forEach((e) => {
                  const l = byCat.get(e.type) ?? [];
                  l.push(e); byCat.set(e.type, l);
                });
                const ordered = EQUIPMENT_TYPES.filter((t) => byCat.has(t))
                  .concat(Array.from(byCat.keys()).filter((t) => !EQUIPMENT_TYPES.includes(t)));
                return ordered.map((cat) => {
                  const list = byCat.get(cat)!;
                  const meta = categoryMeta(cat);
                  const Icon = meta.icon;
                  return (
                    <div key={cat}>
                      <div className="flex items-center gap-2 mb-1.5 sticky top-0 bg-background/95 backdrop-blur py-1 z-[1]">
                        <div className={`h-6 w-6 rounded flex items-center justify-center ${meta.hint}`}>
                          <Icon className={`h-3.5 w-3.5 ${meta.color}`} />
                        </div>
                        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{cat}</span>
                        <span className="text-[10px] text-muted-foreground">· {list.length}</span>
                      </div>
                      <div className="space-y-1.5">
                        {list.map((e) => {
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
                                  {e.subtype ? `${e.subtype} · ` : ""}{statusLabel(e.status)}
                                  {lockedByOther && <span className="ml-1 text-warning dark:text-warning">· em uso por {otherTeamName ?? "outra equipe"}</span>}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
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
