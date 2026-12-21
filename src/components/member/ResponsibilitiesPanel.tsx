import { useState } from "react";
import { Check, Loader2, Pencil, Plus, Target, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmDialog } from "@/components/ConfirmHost";
import type { Responsibility } from "@/hooks/use-member-area";

interface Props {
  items: Responsibility[];
  loading: boolean;
  /** Só administradores definem as funções de cada pessoa. */
  canEdit: boolean;
  /** "Suas funções na equipe" ou "Funções do Markim na equipe". */
  heading?: string;
  onAdd: (title: string, description: string) => Promise<boolean>;
  onUpdate: (id: string, title: string, description: string) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}

export function ResponsibilitiesPanel({ items, loading, canEdit, heading = "Painel de responsabilidades", onAdd, onUpdate, onRemove }: Props) {
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <section className="bg-card border rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" aria-hidden /> {heading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {canEdit
              ? "As funções que esta pessoa executa na ZFORCE. Só administradores mudam esta lista."
              : "As funções que você executa na ZFORCE. Quem define é a coordenação."}
          </p>
        </div>
        {canEdit && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus /> Adicionar função
          </Button>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
        </div>
      ) : (
        <ol className="space-y-2">
          {items.map((r, i) =>
            editingId === r.id ? (
              <li key={r.id}>
                <ResponsibilityEditor
                  initialTitle={r.title}
                  initialDescription={r.description ?? ""}
                  onCancel={() => setEditingId(null)}
                  onSave={async (t, d) => {
                    const ok = await onUpdate(r.id, t, d);
                    if (ok) setEditingId(null);
                    else toast.error("Não foi possível salvar.");
                  }}
                />
              </li>
            ) : (
              <li key={r.id} className="group flex items-start gap-3 rounded-xl border border-border/70 bg-background/40 p-3.5">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{r.title}</p>
                  {r.description && <p className="text-sm text-muted-foreground mt-0.5 whitespace-pre-wrap">{r.description}</p>}
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label={`Editar ${r.title}`} onClick={() => setEditingId(r.id)}>
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      aria-label={`Remover ${r.title}`}
                      onClick={async () => {
                        const yes = await confirmDialog(`Remover a função “${r.title}” do painel desta pessoa?`, "Remover");
                        if (yes && !(await onRemove(r.id))) toast.error("Não foi possível remover.");
                      }}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                )}
              </li>
            ),
          )}
          {items.length === 0 && !adding && (
            <li className="rounded-xl border border-dashed border-border/80 p-5 text-center text-sm text-muted-foreground">
              {canEdit ? "Nenhuma função cadastrada ainda. Toque em “Adicionar função”." : "A coordenação ainda não cadastrou suas funções."}
            </li>
          )}
        </ol>
      )}

      {adding && (
        <ResponsibilityEditor
          onCancel={() => setAdding(false)}
          onSave={async (t, d) => {
            const ok = await onAdd(t, d);
            if (ok) setAdding(false);
            else toast.error("Não foi possível adicionar.");
          }}
        />
      )}
    </section>
  );
}

function ResponsibilityEditor({
  initialTitle = "",
  initialDescription = "",
  onSave,
  onCancel,
}: {
  initialTitle?: string;
  initialDescription?: string;
  onSave: (title: string, description: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-2 rounded-xl border border-primary/40 bg-primary/[0.05] p-3.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setBusy(true);
        await onSave(title, description);
        setBusy(false);
      }}
    >
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Função (ex.: Edição dos vídeos do ZCast)"
        maxLength={120}
        aria-label="Nome da função"
      />
      <Textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Detalhes (opcional): o que entrega, prazo, com quem fala…"
        rows={2}
        maxLength={500}
        aria-label="Detalhes da função"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          <X /> Cancelar
        </Button>
        <Button type="submit" size="sm" disabled={busy || !title.trim()}>
          {busy ? <Loader2 className="animate-spin" /> : <Check />} Salvar
        </Button>
      </div>
    </form>
  );
}
