import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Loader2, Plus, Play, TestTube2, Pencil, Trash2, Pause, Zap, Users, Radio, History as HistoryIcon, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/EmptyState";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  TRIGGER_OPTIONS, OFFSET_OPTIONS, AUDIENCE_OPTIONS, CHANNEL_OPTIONS,
  renderTemplate, SAMPLE_VARS, triggerLabel, audienceLabel, channelLabel,
  type TriggerType, type AudienceType, type Channel, type AutomationStatus,
} from "@/lib/automations";
import { confirmDialog } from "@/components/ConfirmHost";

interface Template { id: string; name: string; title: string; message: string; priority: string }
interface Automation {
  id: string;
  name: string;
  description: string | null;
  trigger_type: TriggerType;
  trigger_offset_minutes: number;
  audience_type: AudienceType;
  audience_user_id: string | null;
  template_id: string | null;
  channels: string[];
  status: AutomationStatus;
  last_run_at: string | null;
}
interface Profile { id: string; display_name: string | null; email: string }
interface Run {
  id: string; automation_id: string; related_item_type: string | null; related_item_id: string | null;
  target_user_id: string | null; generated_title: string | null; generated_message: string; channel: string;
  status: string; error_message: string | null; is_test: boolean; created_at: string;
}

const emptyForm = {
  name: "",
  description: "",
  trigger_type: "event_upcoming" as TriggerType,
  trigger_offset_minutes: 60,
  audience_type: "all" as AudienceType,
  audience_user_id: null as string | null,
  template_id: null as string | null,
  channels: ["history"] as Channel[],
  status: "active" as AutomationStatus,
};

export default function AutomationsTab() {
  const { user } = useAuth();
  const [items, setItems] = useState<Automation[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Automation | null>(null);
  const [runsOpen, setRunsOpen] = useState<Automation | null>(null);

  const load = async () => {
    setLoading(true);
    const [a, t, p] = await Promise.all([
      supabase.from("alert_automations").select("*").order("created_at", { ascending: false }),
      supabase.from("alert_templates").select("id,name,title,message,priority").order("name"),
      supabase.from("profiles").select("id,display_name,email").eq("approved", true).order("display_name"),
    ]);
    setLoading(false);
    if (a.error) toast.error(a.error.message);
    else setItems((a.data ?? []) as unknown as Automation[]);
    if (t.data) setTemplates(t.data as Template[]);
    if (p.data) setProfiles(p.data as Profile[]);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (a: Automation) => { setEditing(a); setDialogOpen(true); };

  const toggleStatus = async (a: Automation) => {
    const next: AutomationStatus = a.status === "active" ? "paused" : "active";
    const { error } = await supabase.from("alert_automations").update({ status: next }).eq("id", a.id);
    if (error) { toast.error(error.message); return; }
    toast.success(next === "active" ? "Automação ativada" : "Automação pausada");
    load();
  };

  const remove = async (id: string) => {
    if (!(await confirmDialog("Excluir esta automação? O histórico de execuções também será removido."))) return;
    const { error } = await supabase.from("alert_automations").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Automação excluída");
    load();
  };

  const runAutomation = async (a: Automation, opts: { isTest: boolean }) => {
    const tpl = templates.find((t) => t.id === a.template_id);
    if (!tpl) { toast.error("Selecione um modelo antes de executar"); return; }

    // Resolve audience
    let targets: (Profile | null)[] = [];
    if (a.audience_type === "all") targets = profiles;
    else if (a.audience_type === "admins") {
      const { data } = await supabase.from("user_roles").select("user_id").eq("role", "admin");
      const ids = new Set((data ?? []).map((r) => r.user_id));
      targets = profiles.filter((p) => ids.has(p.id));
    } else if (a.audience_type === "user" && a.audience_user_id) {
      targets = profiles.filter((p) => p.id === a.audience_user_id);
    } else {
      // owners, event_team, group need contextual data — no real target in manual run
      targets = [null];
    }
    if (targets.length === 0) targets = [null];

    const title = renderTemplate(tpl.title, SAMPLE_VARS);
    const message = renderTemplate(tpl.message, SAMPLE_VARS);
    const channels = a.channels.length > 0 ? a.channels : ["history"];

    const rows = targets.flatMap((tg) =>
      channels.map((ch) => ({
        automation_id: a.id,
        related_item_type: "manual_run",
        related_item_id: null,
        target_user_id: tg?.id ?? null,
        generated_title: title,
        generated_message: message,
        channel: ch,
        status: opts.isTest ? "ignorado" : "gerado",
        is_test: opts.isTest,
      }))
    );

    const { error: runErr } = await supabase.from("alert_automation_runs").insert(rows);
    if (runErr) { toast.error(runErr.message); return; }

    if (!opts.isTest) {
      // Register in alert_history when not a test
      await supabase.from("alert_history").insert({
        created_by: user?.id ?? null,
        kind: "auto",
        title,
        message,
        priority: tpl.priority ?? "normal",
        status: "queued",
      });
      await supabase.from("alert_automations").update({ last_run_at: new Date().toISOString() }).eq("id", a.id);
    }

    toast.success(opts.isTest ? "Teste executado (registrado como teste)" : `Automação executada (${rows.length} registros)`);
    load();
  };

  if (loading) {
    return <div className="grid place-items-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold">Automações</h2>
          <p className="text-sm text-muted-foreground">
            Regras que geram Alertas ZFORCE quando algo acontece no sistema.
          </p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-1.5" /> Nova Automação</Button>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={Zap} title="Nenhuma automação criada"
          hints={["Crie sua primeira automação — por exemplo: avisar 1 dia antes de cada gravação."]} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((a) => (
            <AutomationCard key={a.id} a={a}
              templateName={templates.find((t) => t.id === a.template_id)?.name}
              onEdit={() => openEdit(a)}
              onToggle={() => toggleStatus(a)}
              onDelete={() => remove(a.id)}
              onTest={() => runAutomation(a, { isTest: true })}
              onRun={() => runAutomation(a, { isTest: false })}
              onShowRuns={() => setRunsOpen(a)}
            />
          ))}
        </div>
      )}

      {dialogOpen && (
        <AutomationDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          editing={editing}
          templates={templates}
          profiles={profiles}
          userId={user!.id}
          onSaved={() => { setDialogOpen(false); load(); }}
        />
      )}

      {runsOpen && (
        <RunsDialog automation={runsOpen} onClose={() => setRunsOpen(null)} />
      )}
    </div>
  );
}

function statusBadge(s: string) {
  if (s === "active") return <Badge className="bg-success/15 text-success border-success/30">Ativa</Badge>;
  if (s === "paused") return <Badge className="bg-warning/15 text-warning-foreground border-warning/30">Pausada</Badge>;
  return <Badge variant="outline">Desativada</Badge>;
}

function AutomationCard({ a, templateName, onEdit, onToggle, onDelete, onTest, onRun, onShowRuns }: {
  a: Automation; templateName?: string;
  onEdit: () => void; onToggle: () => void; onDelete: () => void;
  onTest: () => void; onRun: () => void; onShowRuns: () => void;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold truncate">{a.name}</p>
          {a.description && <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>}
        </div>
        {statusBadge(a.status)}
      </div>
      <div className="text-xs text-muted-foreground space-y-1">
        <p className="flex items-center gap-1.5"><Zap className="h-3 w-3" /> {triggerLabel(a.trigger_type)}
          {a.trigger_offset_minutes > 0 && <span className="text-foreground/70">· {OFFSET_OPTIONS.find(o => o.value === a.trigger_offset_minutes)?.label ?? `${a.trigger_offset_minutes} min`}</span>}
        </p>
        <p className="flex items-center gap-1.5"><Users className="h-3 w-3" /> {audienceLabel(a.audience_type)}</p>
        <p className="flex items-center gap-1.5"><Radio className="h-3 w-3" /> {a.channels.map(channelLabel).join(", ") || "—"}</p>
        {!templateName && (
          <p className="flex items-center gap-1.5 text-warning-foreground"><AlertTriangle className="h-3 w-3" /> Sem modelo vinculado</p>
        )}
        <p className="text-[11px]">
          Última execução: {a.last_run_at ? format(new Date(a.last_run_at), "dd/MM HH:mm", { locale: ptBR }) : "nunca"}
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5 pt-1">
        <Button size="sm" variant="secondary" onClick={onRun} disabled={a.status !== "active"}><Play className="h-3.5 w-3.5 mr-1" />Executar</Button>
        <Button size="sm" variant="outline" onClick={onTest}><TestTube2 className="h-3.5 w-3.5 mr-1" />Testar</Button>
        <Button size="sm" variant="ghost" onClick={onShowRuns}><HistoryIcon className="h-3.5 w-3.5 mr-1" />Execuções</Button>
        <div className="flex-1" />
        <Button size="sm" variant="ghost" onClick={onToggle} title={a.status === "active" ? "Pausar" : "Ativar"}>
          {a.status === "active" ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </Button>
        <Button size="sm" variant="ghost" onClick={onEdit}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={onDelete} className="text-destructive hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    </div>
  );
}

function AutomationDialog({ open, onOpenChange, editing, templates, profiles, userId, onSaved }: {
  open: boolean; onOpenChange: (v: boolean) => void;
  editing: Automation | null; templates: Template[]; profiles: Profile[]; userId: string;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(() => editing ? {
    name: editing.name, description: editing.description ?? "",
    trigger_type: editing.trigger_type, trigger_offset_minutes: editing.trigger_offset_minutes,
    audience_type: editing.audience_type, audience_user_id: editing.audience_user_id,
    template_id: editing.template_id, channels: (editing.channels as Channel[]) ?? ["history"],
    status: editing.status,
  } : { ...emptyForm });
  const [saving, setSaving] = useState(false);

  const currentTrigger = TRIGGER_OPTIONS.find((t) => t.value === form.trigger_type);
  const template = templates.find((t) => t.id === form.template_id);
  const previewTitle = useMemo(() => template ? renderTemplate(template.title, SAMPLE_VARS) : "—", [template]);
  const previewMessage = useMemo(() => template ? renderTemplate(template.message, SAMPLE_VARS) : "Selecione um modelo para ver a prévia.", [template]);

  const toggleChannel = (c: Channel) => {
    setForm((f) => ({
      ...f,
      channels: f.channels.includes(c) ? f.channels.filter((x) => x !== c) : [...f.channels, c],
    }));
  };

  const save = async () => {
    if (!form.name.trim()) { toast.error("Informe o nome"); return; }
    if (form.channels.length === 0) { toast.error("Escolha ao menos um canal"); return; }
    if (form.audience_type === "user" && !form.audience_user_id) { toast.error("Escolha um usuário"); return; }
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      trigger_type: form.trigger_type,
      trigger_offset_minutes: currentTrigger?.hasOffset ? form.trigger_offset_minutes : 0,
      audience_type: form.audience_type,
      audience_user_id: form.audience_type === "user" ? form.audience_user_id : null,
      template_id: form.template_id,
      channels: form.channels,
      status: form.status,
    };
    let error;
    if (editing) {
      ({ error } = await supabase.from("alert_automations").update(payload).eq("id", editing.id));
    } else {
      ({ error } = await supabase.from("alert_automations").insert({ ...payload, created_by: userId }));
    }
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(editing ? "Automação atualizada" : "Automação criada");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editing ? "Editar automação" : "Nova automação"}</DialogTitle></DialogHeader>

        <Tabs defaultValue="basic">
          <TabsList className="grid grid-cols-3">
            <TabsTrigger value="basic">Básico</TabsTrigger>
            <TabsTrigger value="delivery">Entrega</TabsTrigger>
            <TabsTrigger value="preview">Prévia</TabsTrigger>
          </TabsList>

          <TabsContent value="basic" className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label>Nome</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} placeholder="Ex: Lembrete de gravação" />
            </div>
            <div className="space-y-1.5">
              <Label>Descrição</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} maxLength={280} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Gatilho</Label>
                <Select value={form.trigger_type} onValueChange={(v) => setForm({ ...form, trigger_type: v as TriggerType })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TRIGGER_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {currentTrigger?.hasOffset && (
                <div className="space-y-1.5">
                  <Label>Quando disparar</Label>
                  <Select value={String(form.trigger_offset_minutes)} onValueChange={(v) => setForm({ ...form, trigger_offset_minutes: Number(v) })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{OFFSET_OPTIONS.map((o) => <SelectItem key={o.value} value={String(o.value)}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch checked={form.status === "active"} onCheckedChange={(v) => setForm({ ...form, status: v ? "active" : "paused" })} />
              <div className="text-sm">
                <p className="font-medium">Automação ativa</p>
                <p className="text-xs text-muted-foreground">Desmarque para pausar sem excluir.</p>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="delivery" className="space-y-4 pt-4">
            <div className="space-y-1.5">
              <Label>Público-alvo</Label>
              <Select value={form.audience_type} onValueChange={(v) => setForm({ ...form, audience_type: v as AudienceType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{AUDIENCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {form.audience_type === "user" && (
              <div className="space-y-1.5">
                <Label>Usuário</Label>
                <Select value={form.audience_user_id ?? ""} onValueChange={(v) => setForm({ ...form, audience_user_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Escolha um usuário" /></SelectTrigger>
                  <SelectContent>{profiles.map((p) => <SelectItem key={p.id} value={p.id}>{p.display_name ?? p.email}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Modelo de mensagem</Label>
              <Select value={form.template_id ?? ""} onValueChange={(v) => setForm({ ...form, template_id: v || null })}>
                <SelectTrigger><SelectValue placeholder="Escolha um modelo" /></SelectTrigger>
                <SelectContent>{templates.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Variáveis: {"{{titulo}} {{data}} {{hora}} {{local}} {{responsavel}} {{status}} {{tipo}} {{link}} {{descricao}}"}</p>
            </div>
            <div className="space-y-2">
              <Label>Canais de entrega</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {CHANNEL_OPTIONS.map((c) => (
                  <label key={c.value}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-sm ${c.enabled ? "cursor-pointer hover:bg-accent/50" : "opacity-60 cursor-not-allowed"}`}>
                    <Checkbox
                      checked={form.channels.includes(c.value)}
                      disabled={!c.enabled}
                      onCheckedChange={() => c.enabled && toggleChannel(c.value)}
                    />
                    <div className="flex-1">
                      <p>{c.label}</p>
                      {c.hint && <p className="text-[10px] text-muted-foreground">{c.hint}</p>}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="preview" className="space-y-3 pt-4">
            <div className="rounded-xl border bg-gradient-surface p-4">
              <p className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Prévia com dados simulados</p>
              <p className="font-semibold">{previewTitle}</p>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap mt-1">{previewMessage}</p>
            </div>
            <p className="text-xs text-muted-foreground">
              Dados reais serão usados quando a automação rodar a partir de um item do sistema.
            </p>
          </TabsContent>
        </Tabs>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RunsDialog({ automation, onClose }: { automation: Automation; onClose: () => void }) {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("alert_automation_runs")
        .select("*").eq("automation_id", automation.id)
        .order("created_at", { ascending: false }).limit(100);
      setLoading(false);
      if (error) toast.error(error.message);
      setRuns((data ?? []) as Run[]);
    })();
  }, [automation.id]);

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Execuções — {automation.name}</DialogTitle></DialogHeader>
        {loading ? (
          <div className="grid place-items-center py-8"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : runs.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma execução registrada.</p>
        ) : (
          <div className="divide-y border rounded-lg">
            {runs.map((r) => (
              <div key={r.id} className="p-3 space-y-1">
                <div className="flex items-center gap-2 flex-wrap text-xs">
                  <Badge variant="outline">{r.channel}</Badge>
                  <Badge className={r.status === "gerado" || r.status === "enviado" ? "bg-success/15 text-success"
                    : r.status === "falhou" ? "bg-destructive/15 text-destructive"
                    : "bg-muted text-muted-foreground"}>{r.status}</Badge>
                  {r.is_test && <Badge variant="secondary">teste</Badge>}
                  <span className="text-muted-foreground ml-auto">
                    {format(new Date(r.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                  </span>
                </div>
                {r.generated_title && <p className="text-sm font-medium">{r.generated_title}</p>}
                <p className="text-xs text-muted-foreground line-clamp-2 whitespace-pre-wrap">{r.generated_message}</p>
                {r.error_message && <p className="text-xs text-destructive">Erro: {r.error_message}</p>}
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
