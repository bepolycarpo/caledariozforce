import { useEffect, useRef, useState } from "react";
import { Sparkles, Pencil, Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

const ANNOUNCEMENT_ID = "global";
const DEFAULT_MESSAGE = "Bem-vindos à ZFORCE, aonde tudo é feito por nerds para nerds 🤓";
const MAX_LENGTH = 280;

/**
 * Banner de aviso compartilhado no topo do calendário.
 * Qualquer usuário aprovado pode editar; a mudança é vista por todos em tempo real.
 */
export function OnboardingTip() {
  const { user } = useAuth();
  const [message, setMessage] = useState<string>(DEFAULT_MESSAGE);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Carrega + realtime
  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("app_announcements")
        .select("message, updated_at")
        .eq("id", ANNOUNCEMENT_ID)
        .maybeSingle();
      if (!active) return;
      if (!error && data) {
        setMessage(data.message || DEFAULT_MESSAGE);
        setUpdatedAt(data.updated_at);
      }
      setLoading(false);
    })();

    const channel = supabase
      .channel("app_announcements_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "app_announcements", filter: `id=eq.${ANNOUNCEMENT_ID}` },
        (payload) => {
          const row = (payload.new as { message?: string; updated_at?: string } | null) ?? null;
          if (row?.message !== undefined) {
            setMessage(row.message || DEFAULT_MESSAGE);
            setUpdatedAt(row.updated_at ?? null);
          }
        },
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (editing) {
      setDraft(message);
      // Foca no próximo tick
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [editing, message]);

  const save = async () => {
    if (!user) {
      toast.error("Faça login para editar o aviso.");
      return;
    }
    const trimmed = draft.trim();
    if (trimmed.length === 0) {
      toast.error("O aviso não pode ficar vazio.");
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      toast.error(`Máximo ${MAX_LENGTH} caracteres.`);
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("app_announcements")
      .upsert({ id: ANNOUNCEMENT_ID, message: trimmed, updated_by: user.id }, { onConflict: "id" });
    setSaving(false);
    if (error) {
      toast.error(`Não consegui salvar: ${error.message}`);
      return;
    }
    setMessage(trimmed);
    setEditing(false);
    toast.success("Aviso atualizado para todos.");
  };

  const cancel = () => {
    setEditing(false);
    setDraft(message);
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 sm:p-5 animate-pulse">
        <div className="h-5 w-2/3 bg-primary/10 rounded" />
      </div>
    );
  }

  return (
    <div className="relative rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 sm:p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="shrink-0 h-9 w-9 rounded-full bg-primary/15 text-primary inline-flex items-center justify-center">
          <Sparkles className="h-4 w-4" aria-hidden />
        </div>

        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="space-y-2">
              <Textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => setDraft(e.target.value.slice(0, MAX_LENGTH))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    save();
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    cancel();
                  }
                }}
                rows={2}
                placeholder="Digite um aviso para toda a equipe…"
                className="resize-none text-sm"
                disabled={saving}
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] text-muted-foreground">
                  {draft.length}/{MAX_LENGTH} · ⌘/Ctrl + Enter para salvar
                </span>
                <div className="flex gap-2 ml-auto">
                  <Button size="sm" variant="ghost" onClick={cancel} disabled={saving}>
                    <X className="h-3.5 w-3.5 mr-1" /> Cancelar
                  </Button>
                  <Button size="sm" onClick={save} disabled={saving || draft.trim() === message.trim() || draft.trim().length === 0}>
                    {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                    Salvar para todos
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2">
              <p className="text-sm font-semibold flex-1 min-w-0 whitespace-pre-wrap break-words">
                {message}
              </p>
              {user && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  aria-label="Editar aviso"
                  title="Editar aviso da equipe"
                  className="shrink-0 h-7 w-7 inline-flex items-center justify-center rounded-full text-muted-foreground hover:bg-background/60 hover:text-foreground transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
          {!editing && updatedAt && (
            <p className="mt-1 text-[10px] text-muted-foreground/80">
              Editável por qualquer integrante · atualizado {formatRelative(updatedAt)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function formatRelative(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const min = Math.round(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `há ${d} d`;
  return new Date(iso).toLocaleDateString("pt-BR");
}
