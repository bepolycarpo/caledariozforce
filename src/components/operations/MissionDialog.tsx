import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, CheckCircle2, RotateCcw, GripVertical, AlertTriangle, Info } from "lucide-react";
import { toast } from "sonner";
import { useApprovedProfiles } from "@/hooks/use-profiles";
import { useAuth } from "@/hooks/use-auth";
import {
  OPS_LABELS, useOperations, type OpsHorizon, type OpsStatus,
  type OpsPriority, type OpsComplexity, type OpsMission, type OpsTopic,
} from "@/hooks/use-operations";
import { VoiceMissionButton, type VoiceMissionResult } from "@/components/operations/VoiceMissionButton";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mission: OpsMission | null;
  onSaved?: () => void;
}

function newTopic(text = ""): OpsTopic {
  return { id: crypto.randomUUID(), text, done: false };
}

export function MissionDialog({ open, onOpenChange, mission, onSaved }: Props) {
  const { user } = useAuth();
  const { profiles } = useApprovedProfiles();
  const ops = useOperations();
  const isEdit = !!mission?.id;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [ownerId, setOwnerId] = useState<string>("");
  const [collaborators, setCollaborators] = useState<string[]>([]);
  const [horizon, setHorizon] = useState<OpsHorizon>("short");
  const [status, setStatus] = useState<OpsStatus>("todo");
  const [priority, setPriority] = useState<OpsPriority>("normal");
  const [complexity, setComplexity] = useState<OpsComplexity>("medium");
  const [effort, setEffort] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [dueTime, setDueTime] = useState<string>("");
  const [topics, setTopics] = useState<OpsTopic[]>([]);
  const [saving, setSaving] = useState(false);
  const [transcript, setTranscript] = useState<string>("");
  const [preview, setPreview] = useState<null | {
    transcript: string;
    title: string;
    description: string;
    priority: OpsPriority;
    horizon: OpsHorizon;
    due_date: string;
    due_time: string;
    topics: string[];
  }>(null);

  function applyVoice(r: VoiceMissionResult) {
    const m = r.mission ?? {};
    setPreview({
      transcript: r.transcript ?? "",
      title: m.title ?? "",
      description: m.description ?? "",
      priority: (m.priority as OpsPriority) ?? priority,
      horizon: (m.horizon as OpsHorizon) ?? horizon,
      due_date: m.due_date ?? "",
      due_time: m.due_time ?? "",
      topics: Array.isArray(m.topics) ? m.topics.filter((t) => t && t.trim()) : [],
    });
  }

  function confirmPreview() {
    if (!preview) return;
    setTranscript(preview.transcript);
    if (preview.title) setTitle(preview.title);
    if (preview.description) {
      setDescription((prev) => (prev ? `${prev}\n\n${preview.description}` : preview.description));
    }
    setPriority(preview.priority);
    setHorizon(preview.horizon);
    if (preview.due_date) setDueDate(preview.due_date);
    if (preview.due_time) setDueTime(preview.due_time);
    if (preview.topics.length > 0) {
      setTopics((prev) => [...prev, ...preview.topics.map((t) => newTopic(t.trim()))]);
    }
    setPreview(null);
    toast.success("Prévia aplicada. Ajuste o restante e salve.");
  }

  useEffect(() => {
    if (!open) return;
    if (mission && mission.id) {
      setTitle(mission.title);
      setDescription(mission.description ?? "");
      setCategory(mission.category ?? "");
      setOwnerId(mission.owner_id ?? user?.id ?? "");
      setCollaborators(mission.collaborator_ids ?? []);
      setHorizon(mission.horizon);
      setStatus(mission.status);
      setPriority(mission.priority);
      setComplexity(mission.complexity);
      setEffort(mission.estimated_effort_min ? String(mission.estimated_effort_min) : "");
      setDueDate(mission.due_date ?? "");
      setDueTime(mission.due_time ?? "");
      setTopics(mission.topics ?? []);
    } else {
      setTitle(""); setDescription(""); setCategory("");
      setOwnerId(user?.id ?? ""); setCollaborators([]);
      setHorizon(mission?.horizon ?? "short"); setStatus("todo");
      setPriority("normal"); setComplexity("medium");
      setEffort(""); setDueDate(""); setDueTime(""); setTopics([]);
    }
  }, [open, mission, user]);

  const isDone = mission?.status === "done";

  async function handleSave() {
    if (!title.trim()) { toast.error("Informe o título."); return; }
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description || null,
        category: category || null,
        owner_id: ownerId || null,
        collaborator_ids: collaborators,
        horizon, status, priority, complexity,
        estimated_effort_min: effort ? Number(effort) : null,
        due_date: dueDate || null,
        due_time: dueTime || null,
        topics,
      };
      if (isEdit && mission) {
        await ops.updateMission(mission.id, payload);
        toast.success("Missão atualizada.");
      } else {
        await ops.createMission(payload);
        toast.success("Missão criada.");
      }
      onSaved?.();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function handleReopen() {
    if (!mission?.id) return;
    try { await ops.reopen(mission.id); toast.success("Missão reaberta."); onOpenChange(false); }
    catch (err) { toast.error(err instanceof Error ? err.message : "Erro."); }
  }

  const topicPct = useMemo(() => {
    if (topics.length === 0) return 0;
    return Math.round((topics.filter((t) => t.done).length / topics.length) * 100);
  }, [topics]);

  const previewIssues = useMemo(() => {
    if (!preview) return [] as { level: "error" | "warn" | "info"; msg: string }[];
    const issues: { level: "error" | "warn" | "info"; msg: string }[] = [];
    const today = new Date(); today.setHours(0, 0, 0, 0);

    if (!preview.title.trim()) {
      issues.push({ level: "error", msg: "Título vazio — a missão precisa de um título." });
    } else if (preview.title.trim().length < 4) {
      issues.push({ level: "warn", msg: "Título muito curto — considere descrever melhor." });
    } else if (preview.title.length > 80) {
      issues.push({ level: "warn", msg: "Título com mais de 80 caracteres." });
    }

    if (!preview.description.trim()) {
      issues.push({ level: "warn", msg: "Descrição vazia — adicione contexto para quem for executar." });
    }

    if (preview.due_date) {
      const d = new Date(preview.due_date + "T00:00:00");
      if (Number.isNaN(d.getTime())) {
        issues.push({ level: "error", msg: "Data limite inválida." });
      } else if (d < today) {
        issues.push({ level: "error", msg: "Data limite está no passado." });
      } else if (preview.horizon === "short") {
        const diff = (d.getTime() - today.getTime()) / 86400000;
        if (diff > 30) issues.push({ level: "warn", msg: "Prazo marcado como curto, mas a data é distante (>30 dias)." });
      } else if (preview.horizon === "long") {
        const diff = (d.getTime() - today.getTime()) / 86400000;
        if (diff <= 30) issues.push({ level: "warn", msg: "Prazo marcado como longo, mas a data é próxima (≤30 dias)." });
      }
    } else if (preview.due_time) {
      issues.push({ level: "warn", msg: "Horário definido sem data limite." });
    }

    if (preview.due_time && !/^\d{2}:\d{2}$/.test(preview.due_time)) {
      issues.push({ level: "error", msg: "Horário inválido (use HH:MM)." });
    }

    if (!preview.priority) {
      issues.push({ level: "error", msg: "Prioridade ausente." });
    }

    const validTopics = preview.topics.filter((t) => t.trim());
    if (validTopics.length === 0) {
      issues.push({ level: "warn", msg: "Checklist vazio — sem etapas identificadas na fala." });
    } else if (validTopics.length !== preview.topics.length) {
      issues.push({ level: "info", msg: "Existem etapas em branco — remova ou preencha antes de aplicar." });
    }

    return issues;
  }, [preview]);

  const hasBlockingIssue = previewIssues.some((i) => i.level === "error");



  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar missão" : "Nova missão"}</DialogTitle>
        </DialogHeader>

        {!isDone && (
          <div className="rounded-lg border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent px-3 py-2.5">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-xs font-semibold flex items-center gap-1.5">
                  🎙️ Modo de voz
                </p>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  Aperte e fale tudo: título, descrição, prazo, prioridade, etapas. A IA preenche os campos.
                </p>
              </div>
              <VoiceMissionButton onResult={applyVoice} />
            </div>
            {transcript && (
              <details className="mt-2">
                <summary className="text-[11px] text-muted-foreground cursor-pointer hover:text-foreground">
                  Ver transcrição
                </summary>
                <p className="mt-1 text-[11px] text-muted-foreground italic whitespace-pre-wrap">{transcript}</p>
              </details>
            )}
          </div>
        )}

        {preview && !isDone && (
          <div className="rounded-lg border border-primary/40 bg-card px-3 py-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold">✨ Prévia da captura por voz — revise e ajuste</p>
              <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setPreview(null)}>
                Descartar
              </Button>
            </div>

            {previewIssues.length > 0 && (
              <ul className="space-y-1 rounded-md border bg-muted/40 px-2.5 py-2">
                {previewIssues.map((iss, idx) => {
                  const Icon = iss.level === "info" ? Info : AlertTriangle;
                  const color =
                    iss.level === "error"
                      ? "text-destructive"
                      : iss.level === "warn"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground";
                  return (
                    <li key={idx} className={`text-[11px] flex items-start gap-1.5 ${color}`}>
                      <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>{iss.msg}</span>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="space-y-1">
              <Label className="text-[11px]">Transcrição</Label>
              <Textarea
                rows={2}
                value={preview.transcript}
                onChange={(e) => setPreview({ ...preview, transcript: e.target.value })}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Título</Label>
              <Input
                value={preview.title}
                onChange={(e) => setPreview({ ...preview, title: e.target.value })}
                className="h-8"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-[11px]">Descrição</Label>
              <Textarea
                rows={3}
                value={preview.description}
                onChange={(e) => setPreview({ ...preview, description: e.target.value })}
              />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-[11px]">Prazo</Label>
                <Select value={preview.horizon} onValueChange={(v) => setPreview({ ...preview, horizon: v as OpsHorizon })}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["short","medium","long"] as OpsHorizon[]).map((h) => (
                      <SelectItem key={h} value={h}>{OPS_LABELS.horizon[h]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Prioridade</Label>
                <Select value={preview.priority} onValueChange={(v) => setPreview({ ...preview, priority: v as OpsPriority })}>
                  <SelectTrigger className="h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["urgent","high","normal","low"] as OpsPriority[]).map((p) => (
                      <SelectItem key={p} value={p}>{OPS_LABELS.priority[p]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Data limite</Label>
                <Input type="date" className="h-8" value={preview.due_date} onChange={(e) => setPreview({ ...preview, due_date: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Horário</Label>
                <Input type="time" className="h-8" value={preview.due_time} onChange={(e) => setPreview({ ...preview, due_time: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-[11px]">Checklist detectado</Label>
                <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => setPreview({ ...preview, topics: [...preview.topics, ""] })}>
                  <Plus className="h-3 w-3 mr-1" /> Etapa
                </Button>
              </div>
              <div className="space-y-1">
                {preview.topics.length === 0 && (
                  <p className="text-[11px] text-muted-foreground italic">Nenhuma etapa detectada.</p>
                )}
                {preview.topics.map((t, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <Input
                      value={t}
                      onChange={(e) => setPreview({
                        ...preview,
                        topics: preview.topics.map((x, idx) => idx === i ? e.target.value : x),
                      })}
                      className="h-8 flex-1"
                      placeholder={`Etapa ${i + 1}`}
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7"
                      onClick={() => setPreview({ ...preview, topics: preview.topics.filter((_, idx) => idx !== i) })}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button size="sm" variant="outline" onClick={() => setPreview(null)}>Descartar</Button>
              <Button size="sm" onClick={confirmPreview} disabled={hasBlockingIssue} title={hasBlockingIssue ? "Corrija os itens em vermelho para aplicar" : undefined}>
                Aplicar aos campos
              </Button>
            </div>
          </div>
        )}

        {isDone && (
          <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5" /> Missão concluída{mission?.completed_at ? ` em ${new Date(mission.completed_at).toLocaleString("pt-BR")}` : ""}.</span>
            <Button size="sm" variant="outline" onClick={handleReopen}>
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reabrir
            </Button>
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Título *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Refatorar landing page" />
          </div>

          <div className="space-y-1.5">
            <Label>Descrição</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="O que precisa ser feito, contexto, resultado esperado…" />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Prazo</Label>
              <Select value={horizon} onValueChange={(v) => setHorizon(v as OpsHorizon)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["short","medium","long"] as OpsHorizon[]).map((h) => (
                    <SelectItem key={h} value={h}>{OPS_LABELS.horizon[h]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as OpsStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["todo","in_progress","waiting","blocked","canceled"] as OpsStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>{OPS_LABELS.status[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Prioridade</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as OpsPriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["urgent","high","normal","low"] as OpsPriority[]).map((p) => (
                    <SelectItem key={p} value={p}>{OPS_LABELS.priority[p]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Complexidade</Label>
              <Select value={complexity} onValueChange={(v) => setComplexity(v as OpsComplexity)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["small","medium","large","strategic"] as OpsComplexity[]).map((c) => (
                    <SelectItem key={c} value={c}>{OPS_LABELS.complexity[c]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Data limite</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Horário</Label>
              <Input type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Esforço (min)</Label>
              <Input type="number" min="0" value={effort} onChange={(e) => setEffort(e.target.value)} placeholder="Ex.: 90" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Responsável</Label>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger><SelectValue placeholder="Selecionar…" /></SelectTrigger>
                <SelectContent>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.display_name || p.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Categoria</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Ex.: Marketing" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Colaboradores</Label>
            <div className="border rounded-md p-2 max-h-32 overflow-y-auto space-y-1">
              {profiles.filter((p) => p.id !== ownerId).map((p) => {
                const checked = collaborators.includes(p.id);
                return (
                  <label key={p.id} className="flex items-center gap-2 text-sm px-1 py-0.5 rounded hover:bg-muted/60 cursor-pointer">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={(v) => {
                        setCollaborators((c) => v ? [...c, p.id] : c.filter((x) => x !== p.id));
                      }}
                    />
                    {p.display_name || p.email}
                  </label>
                );
              })}
              {profiles.length === 0 && <p className="text-xs text-muted-foreground px-1">Nenhum perfil aprovado.</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label>Etapas / Checklist</Label>
              <span className="text-[11px] text-muted-foreground">{topics.filter(t=>t.done).length}/{topics.length} · {topicPct}%</span>
            </div>
            <div className="space-y-1.5">
              {topics.map((t, i) => (
                <div key={t.id} className="flex items-center gap-2">
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <Checkbox
                    checked={t.done}
                    onCheckedChange={(v) => {
                      setTopics((arr) => arr.map((x) => x.id === t.id ? { ...x, done: !!v } : x));
                    }}
                  />
                  <Input
                    value={t.text}
                    onChange={(e) => setTopics((arr) => arr.map((x) => x.id === t.id ? { ...x, text: e.target.value } : x))}
                    placeholder={`Etapa ${i+1}`}
                    className="h-8 flex-1"
                  />
                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setTopics((arr) => arr.filter((x) => x.id !== t.id))}>
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => setTopics((arr) => [...arr, newTopic("")])}>
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Adicionar etapa
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>{isEdit ? "Salvar" : "Criar missão"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
