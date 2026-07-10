import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bell, Plus, Send, Trash2, Pencil, Loader2, History, Zap, FileText, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AutomationsTab from "@/components/alerts/AutomationsTab";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type Priority = "baixa" | "normal" | "alta" | "urgente";

interface Template {
  id: string;
  name: string;
  title: string;
  message: string;
  priority: Priority;
}

interface HistoryItem {
  id: string;
  kind: string;
  title: string;
  message: string;
  priority: Priority;
  status: string;
  created_at: string;
}

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "baixa", label: "Baixa" },
  { value: "normal", label: "Normal" },
  { value: "alta", label: "Alta" },
  { value: "urgente", label: "Urgente" },
];

function priorityBadge(p: string) {
  const map: Record<string, string> = {
    baixa: "bg-muted text-muted-foreground",
    normal: "bg-primary/15 text-primary",
    alta: "bg-warning/20 text-warning-foreground",
    urgente: "bg-destructive/15 text-destructive",
  };
  return map[p] ?? map.normal;
}

export default function Alerts() {
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <header className="flex items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/" aria-label="Voltar"><ArrowLeft className="h-4 w-4 mr-1.5" /> Voltar</Link>
          </Button>
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" />
            <h1 className="text-xl sm:text-2xl font-bold">Central de Alertas</h1>
          </div>
          <div className="w-16" />
        </header>

        <p className="text-sm text-muted-foreground">
          Prepare, dispare e acompanhe alertas da equipe. Os canais externos serão integrados em breve.
        </p>

        <Tabs defaultValue="auto" className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="auto"><Zap className="h-4 w-4 mr-1.5" />Automáticos</TabsTrigger>
            <TabsTrigger value="manual"><Send className="h-4 w-4 mr-1.5" />Manuais</TabsTrigger>
            <TabsTrigger value="templates"><FileText className="h-4 w-4 mr-1.5" />Modelos</TabsTrigger>
            <TabsTrigger value="history"><History className="h-4 w-4 mr-1.5" />Histórico</TabsTrigger>
          </TabsList>

          <TabsContent value="auto" className="mt-6"><AutomationsTab /></TabsContent>
          <TabsContent value="manual" className="mt-6"><ManualTab /></TabsContent>
          <TabsContent value="templates" className="mt-6"><TemplatesTab /></TabsContent>
          <TabsContent value="history" className="mt-6"><HistoryTab /></TabsContent>
        </Tabs>
      </div>
    </main>
  );
}

/* ------------- Automáticos ------------- */
function AutomationsTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Automações de alerta</h2>
          <p className="text-sm text-muted-foreground">Regras que disparam alertas automaticamente.</p>
        </div>
        <Button onClick={() => toast.info("Em breve: construtor de automações")}>
          <Plus className="h-4 w-4 mr-1.5" /> Nova Automação
        </Button>
      </div>
      <EmptyState
        icon={Zap}
        title="Nenhuma automação criada"
        hints={["Automações permitirão disparar alertas a partir de eventos como novas tarefas ou prazos vencidos."]}
      />
    </div>
  );
}

/* ------------- Manuais ------------- */
function ManualTab() {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<Priority>("normal");
  const [sending, setSending] = useState(false);

  const send = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Preencha título e mensagem");
      return;
    }
    setSending(true);
    const { error } = await supabase.from("alert_history").insert({
      created_by: user?.id ?? null,
      kind: "manual",
      title: title.trim(),
      message: message.trim(),
      priority,
      status: "queued",
    });
    setSending(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Alerta registrado (envio a canais será integrado em breve)");
    setTitle(""); setMessage(""); setPriority("normal");
  };

  return (
    <div className="max-w-2xl space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
      <div>
        <h2 className="text-lg font-semibold">Enviar alerta manual</h2>
        <p className="text-sm text-muted-foreground">O alerta será registrado no histórico. Integração com canais em breve.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="title">Título</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="message">Mensagem</Label>
        <Textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} maxLength={500} />
      </div>
      <div className="space-y-1.5">
        <Label>Prioridade</Label>
        <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="flex justify-end">
        <Button onClick={send} disabled={sending}>
          {sending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
          Enviar Alerta
        </Button>
      </div>
    </div>
  );
}

/* ------------- Modelos ------------- */
function TemplatesTab() {
  const { user } = useAuth();
  const [items, setItems] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState({ name: "", title: "", message: "", priority: "normal" as Priority });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("alert_templates").select("id,name,title,message,priority").order("created_at", { ascending: false });
    setLoading(false);
    if (error) { toast.error(error.message); return; }
    setItems((data ?? []) as Template[]);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", title: "", message: "", priority: "normal" });
    setOpen(true);
  };
  const openEdit = (t: Template) => {
    setEditing(t);
    setForm({ name: t.name, title: t.title, message: t.message, priority: t.priority });
    setOpen(true);
  };

  const save = async () => {
    if (!form.name.trim() || !form.title.trim() || !form.message.trim()) { toast.error("Preencha todos os campos"); return; }
    setSaving(true);
    if (editing) {
      const { error } = await supabase.from("alert_templates").update({
        name: form.name.trim(), title: form.title.trim(), message: form.message.trim(), priority: form.priority,
      }).eq("id", editing.id);
      setSaving(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Modelo atualizado");
    } else {
      const { error } = await supabase.from("alert_templates").insert({
        created_by: user!.id, name: form.name.trim(), title: form.title.trim(), message: form.message.trim(), priority: form.priority,
      });
      setSaving(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Modelo criado");
    }
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Excluir este modelo?")) return;
    const { error } = await supabase.from("alert_templates").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Modelo excluído");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Modelos de mensagem</h2>
          <p className="text-sm text-muted-foreground">Salve textos reutilizáveis para agilizar o envio.</p>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-1.5" /> Novo Modelo</Button>
      </div>

      {loading ? (
        <div className="grid place-items-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : items.length === 0 ? (
        <EmptyState icon={FileText} title="Nenhum modelo salvo" hints={["Crie modelos para não escrever a mesma coisa toda vez."]} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((t) => (
            <div key={t.id} className="rounded-xl border bg-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{t.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{t.title}</p>
                </div>
                <Badge className={priorityBadge(t.priority)}>{t.priority}</Badge>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-wrap">{t.message}</p>
              <div className="flex justify-end gap-1 pt-1">
                <Button variant="ghost" size="sm" onClick={() => openEdit(t)}><Pencil className="h-3.5 w-3.5" /></Button>
                <Button variant="ghost" size="sm" onClick={() => remove(t.id)} className="text-destructive hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Editar modelo" : "Novo modelo"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nome do modelo</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} />
            </div>
            <div className="space-y-1.5">
              <Label>Título do alerta</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={120} />
            </div>
            <div className="space-y-1.5">
              <Label>Mensagem</Label>
              <Textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={4} maxLength={500} />
            </div>
            <div className="space-y-1.5">
              <Label>Prioridade</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as Priority })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------- Histórico ------------- */
function HistoryTab() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase.from("alert_history").select("*").order("created_at", { ascending: false }).limit(100);
      setLoading(false);
      if (error) { toast.error(error.message); return; }
      setItems((data ?? []) as HistoryItem[]);
    })();
  }, []);

  if (loading) return <div className="grid place-items-center py-10"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>;
  if (items.length === 0) return <EmptyState icon={History} title="Nenhum alerta enviado ainda" hints={["Envie um alerta manual ou crie uma automação para começar."]} />;

  return (
    <div className="rounded-xl border bg-card divide-y">
      {items.map((h) => (
        <div key={h.id} className="p-4 flex items-start gap-3">
          <div className="mt-0.5 h-9 w-9 rounded-lg bg-primary/10 text-primary grid place-items-center shrink-0">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-medium truncate">{h.title}</p>
              <Badge variant="outline" className="text-[10px]">{h.kind}</Badge>
              <Badge className={priorityBadge(h.priority)}>{h.priority}</Badge>
              <Badge variant="secondary" className="text-[10px]">{h.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">{h.message}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {format(new Date(h.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
