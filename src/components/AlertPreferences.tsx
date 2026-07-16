import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Loader2, MessageSquare, ListChecks, FileText, Clock, AlertTriangle, CalendarDays, Mic, Sun, SendHorizonal, CheckSquare, Trophy } from "lucide-react";
import { toast } from "sonner";

type PrefKey =
  | "notify_chat_message"
  | "notify_task_assigned"
  | "notify_post_assigned"
  | "notify_post_upcoming"
  | "notify_post_late"
  | "notify_event_upcoming"
  | "notify_recording_upcoming"
  | "notify_daily_pending"
  | "notify_review_submitted"
  | "notify_review_decided"
  | "notify_guild_mission";

type Prefs = Record<PrefKey, boolean>;

const DEFAULTS: Prefs = {
  notify_chat_message: true,
  notify_task_assigned: true,
  notify_post_assigned: true,
  notify_post_upcoming: true,
  notify_post_late: true,
  notify_event_upcoming: true,
  notify_recording_upcoming: true,
  notify_daily_pending: true,
  notify_review_submitted: true,
  notify_review_decided: true,
  notify_guild_mission: true,
};


const GROUPS: Array<{
  title: string;
  items: Array<{ key: PrefKey; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    title: "Chat",
    items: [
      { key: "notify_chat_message", label: "Nova mensagem", desc: "Quando alguém te enviar mensagem no chat interno.", icon: MessageSquare },
    ],
  },
  {
    title: "Tarefas & Conteúdo",
    items: [
      { key: "notify_task_assigned", label: "Nova tarefa atribuída", desc: "Quando alguém colocar uma tarefa em seu nome.", icon: ListChecks },
      { key: "notify_post_assigned", label: "Novo conteúdo atribuído", desc: "Quando um post for atribuído a você.", icon: FileText },
      { key: "notify_daily_pending", label: "Dia a Dia pendente", desc: "Aviso às 20h se ainda houver item aberto.", icon: Sun },
    ],
  },
  {
    title: "Agenda de postagem",
    items: [
      { key: "notify_post_upcoming", label: "Postagem próxima do horário", desc: "Cerca de 30 minutos antes.", icon: Clock },
      { key: "notify_post_late", label: "Postagem atrasada", desc: "Passou do horário e não foi publicada.", icon: AlertTriangle },
    ],
  },
  {
    title: "Agenda & Gravação",
    items: [
      { key: "notify_event_upcoming", label: "Evento próximo", desc: "Cerca de 1 hora antes do evento.", icon: CalendarDays },
      { key: "notify_recording_upcoming", label: "Lembrete de gravação", desc: "Cerca de 1 hora antes da gravação.", icon: Mic },
    ],
  },
  {
    title: "Revisão de conteúdo",
    items: [
      { key: "notify_review_submitted", label: "Enviado para revisão", desc: "Quando alguém pede sua revisão.", icon: SendHorizonal },
      { key: "notify_review_decided", label: "Aprovado ou alteração pedida", desc: "Quando decidem sobre um conteúdo seu.", icon: CheckSquare },
    ],
  },
  {
    title: "Guilda",
    items: [
      { key: "notify_guild_mission", label: "Nova missão da guilda", desc: "Quando qualquer missão nova é criada pra guilda.", icon: Trophy },
    ],
  },
];


export function AlertPreferences() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<PrefKey | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setLoading(false); return; }
      setUserId(user.id);
      const { data } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data) {
        const merged = { ...DEFAULTS };
        const row = data as unknown as Record<string, unknown>;
        for (const k of Object.keys(DEFAULTS) as PrefKey[]) {
          if (typeof row[k] === "boolean") {
            merged[k] = row[k] as boolean;
          }
        }
        setPrefs(merged);
      }
      setLoading(false);
    })();
  }, []);

  const toggle = async (key: PrefKey, value: boolean) => {
    if (!userId) return;
    setSaving(key);
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    const { error } = await supabase
      .from("notification_preferences")
      .upsert({ user_id: userId, ...next }, { onConflict: "user_id" });
    setSaving(null);
    if (error) {
      toast.error("Não consegui salvar. Tente de novo.");
      setPrefs(prefs);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando preferências…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold">Preferências de alerta</h3>
        <p className="text-xs text-muted-foreground">
          Escolha o que quer receber em segundo plano. Vale para este e para outros dispositivos onde você ativar.
        </p>
      </div>

      <div className="space-y-5">
        {GROUPS.map((group) => (
          <div key={group.title} className="space-y-2">
            <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium">
              {group.title}
            </div>
            <div className="rounded-xl border border-border/60 bg-background/40 divide-y divide-border/60">
              {group.items.map(({ key, label, desc, icon: Icon }) => (
                <div key={key} className="flex items-start gap-3 p-3 sm:p-4">
                  <div className="mt-0.5 rounded-lg bg-primary/10 p-2 text-primary shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Label htmlFor={`pref-${key}`} className="text-sm font-medium cursor-pointer">
                      {label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{desc}</p>
                  </div>
                  <Switch
                    id={`pref-${key}`}
                    checked={prefs[key]}
                    disabled={saving === key}
                    onCheckedChange={(v) => toggle(key, v)}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
