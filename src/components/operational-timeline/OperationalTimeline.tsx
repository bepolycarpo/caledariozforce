import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Pencil, Trash2, Check, X, Sparkles, MessageSquare, History } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useOperationalTimeline } from "@/hooks/use-operational-timeline";
import {
  describeActivity,
  MAX_COMMENT_LENGTH,
  type OperationalComment,
  type TimelineEntry,
} from "@/lib/operational-timeline";
import { confirmDialog } from "@/components/ConfirmHost";

interface Props {
  postId?: string | null;
  dailyItemId?: string | null;
  className?: string;
}

interface ProfileLite {
  id: string;
  display_name: string | null;
  email: string | null;
  avatar_url: string | null;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function initials(name: string | null | undefined, email: string | null | undefined): string {
  const src = (name || email || "?").trim();
  const parts = src.split(/\s+/).slice(0, 2);
  return parts.map((p) => p.charAt(0).toUpperCase()).join("") || "?";
}

export function OperationalTimeline({ postId, dailyItemId, className }: Props) {
  const { user } = useAuth();
  const {
    timeline,
    loading,
    error,
    parentReady,
    addComment,
    editComment,
    removeComment,
  } = useOperationalTimeline({ postId, dailyItemId });

  const [newBody, setNewBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBody, setEditBody] = useState("");
  const [profiles, setProfiles] = useState<Record<string, ProfileLite>>({});

  const authorIds = useMemo(() => {
    const s = new Set<string>();
    timeline.forEach((e) => {
      if (e.kind === "comment") s.add(e.data.createdBy);
      else if (e.data.actorId) s.add(e.data.actorId);
    });
    return Array.from(s);
  }, [timeline]);

  useEffect(() => {
    const missing = authorIds.filter((id) => !(id in profiles));
    if (missing.length === 0) return;
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id,display_name,email,avatar_url")
        .in("id", missing);
      if (!alive || !data) return;
      setProfiles((prev) => {
        const next = { ...prev };
        for (const row of data) next[row.id] = row as ProfileLite;
        return next;
      });
    })();
    return () => { alive = false; };
  }, [authorIds, profiles]);

  if (!parentReady) {
    return (
      <div className={`rounded-lg border border-dashed p-4 text-sm text-muted-foreground ${className ?? ""}`}>
        Salve o item para adicionar comentários e visualizar o histórico.
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const value = newBody.trim();
    if (!value) return;
    setSubmitting(true);
    try {
      await addComment(value);
      setNewBody("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao comentar.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSave(id: string) {
    const value = editBody.trim();
    if (!value) return;
    try {
      await editComment(id, value);
      setEditingId(null);
      setEditBody("");
      toast.success("Comentário atualizado.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao editar.");
    }
  }

  async function handleRemove(id: string) {
    if (!(await confirmDialog("Remover este comentário?"))) return;
    try {
      await removeComment(id);
      toast.success("Comentário removido.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover.");
    }
  }

  return (
    <section className={`space-y-4 ${className ?? ""}`} data-help-target="timeline-root">
      <header className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold">Comentários e histórico</h3>
      </header>

      {/* Novo comentário */}
      <form onSubmit={handleSubmit} className="space-y-2" data-help-target="timeline-new">
        <Textarea
          value={newBody}
          onChange={(e) => setNewBody(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
          placeholder="Escreva um comentário para a equipe…"
          rows={3}
          disabled={submitting}
          aria-label="Novo comentário"
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{newBody.length}/{MAX_COMMENT_LENGTH}</span>
          <Button type="submit" size="sm" disabled={submitting || newBody.trim().length === 0}>
            {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <MessageSquare className="h-3.5 w-3.5 mr-1.5" />}
            Comentar
          </Button>
        </div>
      </form>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading && timeline.length === 0 ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
        </div>
      ) : timeline.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum comentário ainda. Seja o primeiro a registrar uma observação.
        </p>
      ) : (
        <ol className="space-y-3" data-help-target="timeline-list">
          {timeline.map((entry) => (
            <TimelineItem
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              profile={
                entry.kind === "comment"
                  ? profiles[entry.data.createdBy]
                  : entry.data.actorId ? profiles[entry.data.actorId] : undefined
              }
              currentUserId={user?.id ?? null}
              editingId={editingId}
              editBody={editBody}
              onStartEdit={(c) => { setEditingId(c.id); setEditBody(c.body); }}
              onCancelEdit={() => { setEditingId(null); setEditBody(""); }}
              onEditBody={setEditBody}
              onSaveEdit={handleEditSave}
              onRemove={handleRemove}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

interface ItemProps {
  entry: TimelineEntry;
  profile?: ProfileLite;
  currentUserId: string | null;
  editingId: string | null;
  editBody: string;
  onStartEdit: (c: OperationalComment) => void;
  onCancelEdit: () => void;
  onEditBody: (v: string) => void;
  onSaveEdit: (id: string) => void;
  onRemove: (id: string) => void;
}

function TimelineItem({
  entry, profile, currentUserId,
  editingId, editBody, onStartEdit, onCancelEdit, onEditBody, onSaveEdit, onRemove,
}: ItemProps) {
  const displayName = profile?.display_name || profile?.email || "Usuário";
  const avatar = (
    <Avatar className="h-8 w-8 shrink-0">
      {profile?.avatar_url ? <AvatarImage src={profile.avatar_url} alt={displayName} /> : null}
      <AvatarFallback className="text-xs">{initials(profile?.display_name ?? null, profile?.email ?? null)}</AvatarFallback>
    </Avatar>
  );

  if (entry.kind === "activity") {
    return (
      <li className="flex items-start gap-3 text-sm text-muted-foreground">
        <div className="mt-1 h-8 w-8 shrink-0 rounded-full bg-muted flex items-center justify-center">
          <History className="h-4 w-4" aria-hidden />
        </div>
        <div className="flex-1 pt-1">
          <p>
            <span className="font-medium text-foreground">{displayName}</span>{" "}
            {describeActivity(entry.data)}
          </p>
          <time className="text-xs">{formatDateTime(entry.createdAt)}</time>
        </div>
      </li>
    );
  }

  const c = entry.data;
  const isMine = currentUserId != null && c.createdBy === currentUserId;
  const isEditing = editingId === c.id;

  return (
    <li className="flex items-start gap-3">
      {avatar}
      <div className="flex-1 rounded-lg border bg-card px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">{displayName}</span>
          <time className="text-xs text-muted-foreground">
            {formatDateTime(c.createdAt)}
            {c.editedAt ? " · editado" : ""}
          </time>
        </div>
        {isEditing ? (
          <div className="mt-2 space-y-2">
            <Textarea
              value={editBody}
              onChange={(e) => onEditBody(e.target.value.slice(0, MAX_COMMENT_LENGTH))}
              rows={3}
              aria-label="Editar comentário"
            />
            <div className="flex items-center gap-2 justify-end">
              <Button size="sm" variant="ghost" onClick={onCancelEdit}>
                <X className="h-3.5 w-3.5 mr-1" /> Cancelar
              </Button>
              <Button size="sm" onClick={() => onSaveEdit(c.id)} disabled={editBody.trim().length === 0}>
                <Check className="h-3.5 w-3.5 mr-1" /> Salvar
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-sm whitespace-pre-wrap break-words">{c.body}</p>
        )}
        {isMine && !isEditing && (
          <div className="mt-2 flex items-center gap-1 justify-end">
            <Button size="sm" variant="ghost" onClick={() => onStartEdit(c)} aria-label="Editar comentário">
              <Pencil className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => onRemove(c.id)}
              aria-label="Remover comentário"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </li>
  );
}
