import { useState } from "react";
import {
  CalendarDays,
  Check,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { confirmDialog } from "@/components/ConfirmHost";
import type {
  Responsibility,
  ResponsibilityScope,
} from "@/hooks/use-member-area";

const SECTIONS: {
  scope: ResponsibilityScope;
  label: string;
  hint: string;
  Icon: typeof CalendarDays;
}[] = [
  {
    scope: "dia_a_dia",
    label: "No dia a dia",
    hint: "A rotina da semana",
    Icon: CalendarDays,
  },
  {
    scope: "eventos",
    label: "Nos eventos",
    hint: "O que fazer em cada evento, live ou gravação",
    Icon: Sparkles,
  },
];

interface Props {
  items: Responsibility[];
  loading: boolean;
  /** Só administradores definem as funções de cada pessoa. */
  canEdit: boolean;
  /** "Suas funções na equipe" ou "Funções do Markim na equipe". */
  heading?: string;
  onAdd: (
    title: string,
    description: string,
    scope: ResponsibilityScope,
  ) => Promise<boolean>;
  onUpdate: (
    id: string,
    title: string,
    description: string,
  ) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  /** Marcar como feito: a própria pessoa ou um admin. Sem isto, a lista é só leitura. */
  onToggle?: (id: string, checked: boolean) => Promise<boolean>;
}

export function ResponsibilitiesPanel({
  items,
  loading,
  canEdit,
  heading = "Painel de responsabilidades",
  onAdd,
  onUpdate,
  onRemove,
  onToggle,
}: Props) {
  const [adding, setAdding] = useState<ResponsibilityScope | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const done = items.filter((r) => r.checked_at).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  return (
    <section className="bg-card border rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-primary" aria-hidden />{" "}
            {heading}
          </h2>
          <p className="text-sm text-muted-foreground">
            {canEdit
              ? "As funções que esta pessoa executa na ZFORCE. Só administradores mudam esta lista."
              : "O que é seu na ZFORCE. Marque o que já está em dia."}
          </p>
        </div>
        {items.length > 0 && (
          <div className="min-w-[160px] space-y-1.5" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>
                {done === items.length
                  ? "Tudo em dia"
                  : `${done} de ${items.length} em dia`}
              </span>
              <span className="text-muted-foreground">{percent}%</span>
            </div>
            <div
              className="h-2 rounded-full bg-muted overflow-hidden"
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Funções em dia"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando…
        </div>
      ) : (
        <div className="space-y-5">
          {SECTIONS.map((sec) => {
            const list = items.filter(
              (r) => (r.scope ?? "dia_a_dia") === sec.scope,
            );
            if (list.length === 0 && !canEdit) return null;
            const secDone = list.filter((r) => r.checked_at).length;
            return (
              <div key={sec.scope} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary/85">
                    <sec.Icon className="h-4 w-4" aria-hidden /> {sec.label}
                    {list.length > 0 && (
                      <span className="font-semibold normal-case tracking-normal text-muted-foreground">
                        · {secDone}/{list.length}
                      </span>
                    )}
                  </h3>
                  {canEdit && adding !== sec.scope && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 text-xs"
                      onClick={() => setAdding(sec.scope)}
                    >
                      <Plus /> Adicionar
                    </Button>
                  )}
                </div>
                <ol className="space-y-2">
                  {list.map((r, i) =>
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
                      <li
                        key={r.id}
                        className={cn(
                          "group flex items-start gap-3 rounded-xl border p-3.5 transition-colors",
                          r.checked_at
                            ? "border-primary/40 bg-primary/[0.06]"
                            : "border-border/70 bg-background/40",
                        )}
                      >
                        {onToggle ? (
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={!!r.checked_at}
                            aria-label={`${r.checked_at ? "Desmarcar" : "Marcar"}: ${r.title}`}
                            onClick={async () => {
                              if (!(await onToggle(r.id, !r.checked_at)))
                                toast.error(
                                  "Não foi possível marcar. Tente de novo.",
                                );
                            }}
                            className={cn(
                              "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 transition-[background-color,border-color,transform] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                              r.checked_at
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-primary/50 bg-transparent text-transparent hover:border-primary hover:bg-primary/10",
                            )}
                          >
                            <Check
                              className="h-4 w-4"
                              strokeWidth={3}
                              aria-hidden
                            />
                          </button>
                        ) : (
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-xs font-bold text-primary">
                            {i + 1}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "font-semibold leading-snug",
                              r.checked_at &&
                                "text-muted-foreground line-through decoration-primary/60",
                            )}
                          >
                            {r.title}
                          </p>
                          {r.description && (
                            <p className="text-sm text-muted-foreground mt-0.5 whitespace-pre-wrap">
                              {r.description}
                            </p>
                          )}
                        </div>
                        {canEdit && (
                          <div className="flex shrink-0 gap-1">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              aria-label={`Editar ${r.title}`}
                              onClick={() => setEditingId(r.id)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              aria-label={`Remover ${r.title}`}
                              onClick={async () => {
                                const yes = await confirmDialog(
                                  `Remover a função “${r.title}” do painel desta pessoa?`,
                                  "Remover",
                                );
                                if (yes && !(await onRemove(r.id)))
                                  toast.error("Não foi possível remover.");
                              }}
                            >
                              <Trash2 />
                            </Button>
                          </div>
                        )}
                      </li>
                    ),
                  )}
                  {list.length === 0 && adding !== sec.scope && (
                    <li className="rounded-xl border border-dashed border-border/80 p-4 text-center text-sm text-muted-foreground">
                      {sec.hint}: nada cadastrado ainda.
                    </li>
                  )}
                </ol>
                {adding === sec.scope && (
                  <ResponsibilityEditor
                    onCancel={() => setAdding(null)}
                    onSave={async (t, d) => {
                      const ok = await onAdd(t, d, sec.scope);
                      if (ok) setAdding(null);
                      else toast.error("Não foi possível adicionar.");
                    }}
                  />
                )}
              </div>
            );
          })}
          {items.length === 0 && !canEdit && (
            <p className="rounded-xl border border-dashed border-border/80 p-5 text-center text-sm text-muted-foreground">
              A coordenação ainda não cadastrou suas funções.
            </p>
          )}
        </div>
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
