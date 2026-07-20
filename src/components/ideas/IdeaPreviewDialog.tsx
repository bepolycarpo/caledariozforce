import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pencil, Pin, Archive, X, Link2, ExternalLink } from "lucide-react";
import type { ContentIdeaRow, ContentLineRow, IdeaSubcategoryRow, IdeaStatus } from "@/lib/content-ideas";
import { IDEA_STATUS_LABELS, IDEA_PRIORITY_LABELS, statusBadgeTone } from "@/lib/content-ideas";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Props {
  idea: ContentIdeaRow | null;
  line?: ContentLineRow;
  subcategory?: IdeaSubcategoryRow;
  authorName?: string;
  assignedName?: string;
  onOpenChange: (o: boolean) => void;
  onEdit: (idea: ContentIdeaRow) => void;
  onConvert?: (idea: ContentIdeaRow) => void;
  onTogglePin?: (idea: ContentIdeaRow) => void;
  onArchive?: (idea: ContentIdeaRow) => void;
  onDiscard?: (idea: ContentIdeaRow) => void;
}

export function IdeaPreviewDialog({
  idea, line, subcategory, authorName, assignedName,
  onOpenChange, onEdit, onConvert, onTogglePin, onArchive, onDiscard,
}: Props) {
  if (!idea) return null;
  const status = idea.status as IdeaStatus;
  const hasPost = !!idea.converted_post_id;

  return (
    <Dialog open={!!idea} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{idea.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {line && (
              <span className="px-2 py-0.5 rounded-md" style={{ backgroundColor: `${line.color ?? "#94a3b8"}20`, color: line.color ?? undefined }}>
                {line.name}{subcategory ? ` · ${subcategory.name}` : ""}
              </span>
            )}
            <span className={`px-2 py-0.5 rounded-md ${statusBadgeTone(status)}`}>{IDEA_STATUS_LABELS[status]}</span>
            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground">Prioridade: {IDEA_PRIORITY_LABELS[idea.priority as keyof typeof IDEA_PRIORITY_LABELS] ?? idea.priority}</span>
            <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground">{idea.visibility === "private" ? "Privada" : "Coletiva"}</span>
          </div>

          {idea.body && (
            <section>
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Conteúdo</h4>
              <p className="text-sm whitespace-pre-wrap">{idea.body}</p>
            </section>
          )}

          {(idea.hook || idea.approach || idea.audience) && (
            <section className="grid gap-2">
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground">Desenvolvimento</h4>
              {idea.hook && <div className="text-sm"><span className="text-muted-foreground">Gancho: </span>{idea.hook}</div>}
              {idea.approach && <div className="text-sm"><span className="text-muted-foreground">Abordagem: </span>{idea.approach}</div>}
              {idea.audience && <div className="text-sm"><span className="text-muted-foreground">Público: </span>{idea.audience}</div>}
            </section>
          )}

          {(idea.suggested_format || idea.suggested_platforms?.length || idea.suggested_date) && (
            <section className="grid gap-2">
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground">Sugestões</h4>
              {idea.suggested_format && <div className="text-sm"><span className="text-muted-foreground">Formato: </span>{idea.suggested_format}</div>}
              {idea.suggested_platforms?.length ? <div className="text-sm"><span className="text-muted-foreground">Plataformas: </span>{idea.suggested_platforms.join(", ")}</div> : null}
              {idea.suggested_date && <div className="text-sm"><span className="text-muted-foreground">Data sugerida: </span>{format(new Date(idea.suggested_date + "T00:00"), "d 'de' MMMM", { locale: ptBR })}</div>}
            </section>
          )}

          {(idea.source_url || idea.reference_notes) && (
            <section className="grid gap-2">
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground">Referências</h4>
              {idea.source_url && (
                <a href={idea.source_url} target="_blank" rel="noreferrer" className="text-sm text-primary hover:underline inline-flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" /> {idea.source_url}
                </a>
              )}
              {idea.reference_notes && <p className="text-sm whitespace-pre-wrap text-muted-foreground">{idea.reference_notes}</p>}
            </section>
          )}

          {idea.tags?.length ? (
            <section>
              <h4 className="text-xs uppercase tracking-wide text-muted-foreground mb-1">Tags</h4>
              <div className="flex flex-wrap gap-1">
                {idea.tags.map((t) => (
                  <span key={t} className="px-1.5 py-0.5 rounded-md bg-muted text-xs">{t}</span>
                ))}
              </div>
            </section>
          ) : null}

          {hasPost && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm inline-flex items-center gap-2">
              <Link2 className="h-4 w-4 text-emerald-500" />
              <span>Ideia vinculada a uma postagem.</span>
            </div>
          )}

          <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 pt-2 border-t border-border/40">
            <span>Autor: {authorName ?? "—"}</span>
            {assignedName && <span>Responsável: {assignedName}</span>}
            <span>Criada em {format(new Date(idea.created_at), "d MMM yyyy", { locale: ptBR })}</span>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-wrap sm:justify-between">
          <div className="flex gap-1 flex-wrap">
            {onTogglePin && (
              <Button variant="ghost" size="sm" onClick={() => onTogglePin(idea)}>
                <Pin className="h-4 w-4 mr-1" /> {idea.is_pinned ? "Desafixar" : "Fixar"}
              </Button>
            )}
            {onArchive && status !== "archived" && (
              <Button variant="ghost" size="sm" onClick={() => onArchive(idea)}>
                <Archive className="h-4 w-4 mr-1" /> Arquivar
              </Button>
            )}
            {onDiscard && status !== "discarded" && (
              <Button variant="ghost" size="sm" onClick={() => onDiscard(idea)}>
                <X className="h-4 w-4 mr-1" /> Descartar
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Fechar</Button>
            {onConvert && !hasPost && (
              <Button variant="secondary" size="sm" onClick={() => onConvert(idea)}>
                Converter em postagem
              </Button>
            )}
            <Button size="sm" onClick={() => onEdit(idea)}>
              <Pencil className="h-4 w-4 mr-1" /> Editar
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
