import { memo } from "react";
import { Pin, Link2, Lock } from "lucide-react";
import type { ContentIdeaRow, ContentLineRow, IdeaSubcategoryRow, IdeaStatus } from "@/lib/content-ideas";
import { IDEA_STATUS_LABELS, statusBadgeTone } from "@/lib/content-ideas";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface Props {
  idea: ContentIdeaRow;
  line?: ContentLineRow;
  subcategory?: IdeaSubcategoryRow;
  authorName?: string;
  onOpen: (idea: ContentIdeaRow) => void;
}

function IdeaCardBase({ idea, line, subcategory, authorName, onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={() => onOpen(idea)}
      className="group text-left w-full rounded-xl border border-border/60 bg-card hover:bg-card/80 hover:border-border transition-colors p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2 mb-1">
        <h3 className="font-medium text-sm leading-snug line-clamp-2 flex-1">{idea.title}</h3>
        <div className="flex items-center gap-1 shrink-0">
          {idea.is_pinned && <Pin className="h-3 w-3 text-amber-500 fill-amber-500" aria-label="Fixada" />}
          {idea.visibility === "private" && <Lock className="h-3 w-3 text-muted-foreground" aria-label="Privada" />}
          {idea.converted_post_id && <Link2 className="h-3 w-3 text-emerald-500" aria-label="Vinculada a postagem" />}
        </div>
      </div>

      {idea.body && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{idea.body}</p>
      )}

      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
        {line && (
          <span
            className="px-1.5 py-0.5 rounded-md"
            style={{ backgroundColor: `${line.color ?? "#94a3b8"}20`, color: line.color ?? undefined }}
          >
            {line.name}{subcategory ? ` · ${subcategory.name}` : ""}
          </span>
        )}
        <span className={`px-1.5 py-0.5 rounded-md ${statusBadgeTone(idea.status as IdeaStatus)}`}>
          {IDEA_STATUS_LABELS[idea.status as IdeaStatus] ?? idea.status}
        </span>
        <span className="text-muted-foreground ml-auto">
          {authorName ? `${authorName} · ` : ""}
          {formatDistanceToNow(new Date(idea.created_at), { addSuffix: true, locale: ptBR })}
        </span>
      </div>
    </button>
  );
}

export const IdeaCard = memo(IdeaCardBase);
