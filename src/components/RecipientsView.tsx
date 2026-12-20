import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { BarChart3, Mail, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/ConfirmHost";

type Recipient = {
  id: string;
  email: string;
  name: string | null;
  active: boolean;
  notify_new_post: boolean;
  notify_reminders: boolean;
  notify_deletion: boolean;
  notify_daily_summary: boolean;
  notify_approval_pending: boolean;
};

export function RecipientsView() {
  const [items, setItems] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("notification_recipients")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) toast.error("Erro ao carregar destinatários");
    else setItems((data ?? []) as Recipient[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    const channel = supabase
      .channel("recipients-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notification_recipients" },
        () => load()
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error("Informe um e-mail válido");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("notification_recipients")
      .insert({ email: cleanEmail, name: name.trim() || null });
    setSaving(false);
    if (error) {
      if (error.code === "23505") toast.error("Este e-mail já está cadastrado");
      else toast.error("Erro ao cadastrar");
      return;
    }
    setEmail("");
    setName("");
    toast.success("Destinatário cadastrado");
  };

  const toggle = async (
    r: Recipient,
    patch: Partial<Pick<Recipient, "active" | "notify_new_post" | "notify_reminders" | "notify_deletion" | "notify_daily_summary" | "notify_approval_pending">>,
  ) => {
    setItems((prev) => prev.map((it) => (it.id === r.id ? { ...it, ...patch } : it)));
    const { error } = await supabase
      .from("notification_recipients")
      .update(patch)
      .eq("id", r.id);
    if (error) toast.error("Erro ao atualizar");
  };

  const remove = async (r: Recipient) => {
    if (!(await confirmDialog(`Remover ${r.email}?`))) return;
    const { error } = await supabase
      .from("notification_recipients")
      .delete()
      .eq("id", r.id);
    if (error) toast.error("Erro ao remover");
    else toast.success("Removido");
  };

  return (
    <div className="space-y-6">
      <div className="bg-card rounded-lg border p-5">
        <div className="flex items-center justify-between gap-3 mb-1">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Destinatários de notificação</h2>
          </div>
          <Link
            to="/emails"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Painel de e-mails
          </Link>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Estes e-mails recebem novas postagens, lembretes, resumo diário (7h), aprovação pendente e exclusões — cada um controla o quê pega.
        </p>
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <Input
            type="email"
            placeholder="email@exemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            aria-label="E-mail"
          />
          <Input
            placeholder="Nome (opcional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Nome"
          />
          <Button type="submit" disabled={saving}>
            <Plus className="h-4 w-4 mr-1.5" />
            Adicionar
          </Button>
        </form>
      </div>

      <div className="bg-card rounded-lg border">
        <div className="px-5 py-3 border-b text-sm font-medium">
          {loading ? "Carregando..." : `${items.length} destinatário(s)`}
        </div>
        {items.length === 0 && !loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            Nenhum destinatário cadastrado ainda.
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{r.email}</div>
                  {r.name && (
                    <div className="text-xs text-muted-foreground truncate">{r.name}</div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={r.active && r.notify_new_post}
                      disabled={!r.active}
                      onCheckedChange={(v) => toggle(r, { notify_new_post: v })}
                      aria-label="Receber novas postagens"
                    />
                    <span className="text-muted-foreground">Novas postagens</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={r.active && r.notify_reminders}
                      disabled={!r.active}
                      onCheckedChange={(v) => toggle(r, { notify_reminders: v })}
                      aria-label="Receber lembretes"
                    />
                    <span className="text-muted-foreground">Lembretes</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={r.active && r.notify_daily_summary}
                      disabled={!r.active}
                      onCheckedChange={(v) => toggle(r, { notify_daily_summary: v })}
                      aria-label="Receber resumo diário"
                    />
                    <span className="text-muted-foreground">Resumo 7h</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={r.active && r.notify_approval_pending}
                      disabled={!r.active}
                      onCheckedChange={(v) => toggle(r, { notify_approval_pending: v })}
                      aria-label="Receber aprovações pendentes"
                    />
                    <span className="text-muted-foreground">Aprovação</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <Switch
                      checked={r.active && r.notify_deletion}
                      disabled={!r.active}
                      onCheckedChange={(v) => toggle(r, { notify_deletion: v })}
                      aria-label="Receber relatório de exclusão"
                    />
                    <span className="text-muted-foreground">Exclusões</span>
                  </label>
                  <div className="flex items-center gap-2 pl-2 sm:border-l">
                    <span className={r.active ? "text-foreground font-medium" : "text-muted-foreground"}>
                      {r.active ? "Ativo" : "Pausado"}
                    </span>
                    <Switch
                      checked={r.active}
                      onCheckedChange={(v) => toggle(r, { active: v })}
                      aria-label="Ativar/pausar destinatário"
                    />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(r)}
                    aria-label="Remover"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
