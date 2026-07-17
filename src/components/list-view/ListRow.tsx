import { memo } from "react";
import { CheckCircle2, FileText } from "lucide-react";
import { DriveLinkPreview } from "@/components/DriveLinkPreview";
import { PlatformBadges } from "@/components/PlatformBadges";
import { StatusChip } from "@/components/StatusChip";
import { typeColor, getDriveLinks, isPostOverdue, type Post } from "@/lib/posts";

interface RowProps {
  post: Post;
  onSelect: (p: Post) => void;
}

function ListRowBase({ post: p, onSelect }: RowProps) {
  const overdue = isPostOverdue(p);
  return (
    <button
      onClick={() => onSelect(p)}
      className={`w-full text-left p-3 sm:p-4 hover:bg-muted/40 transition-colors flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 relative ${
        overdue ? "bg-destructive/[0.04]" : ""
      }`}
    >
      {overdue && (
        <span
          aria-hidden
          className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-destructive to-destructive/50"
        />
      )}
      {p.cover_url ? (
        <img
          src={p.cover_url}
          alt=""
          loading="lazy"
          className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg object-cover shrink-0 border"
        />
      ) : (
        <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-lg bg-muted shrink-0 hidden sm:block" />
      )}
      <div className="text-xs text-muted-foreground sm:w-28 shrink-0 font-medium">
        {new Date(p.date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
        {p.time ? <span className="ml-1 text-foreground">{p.time.slice(0, 5)}</span> : null}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm truncate flex items-center gap-1.5">
          {p.completed && (
            <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-label="Deu tudo certo" />
          )}
          <span className={p.completed ? "line-through text-muted-foreground" : ""}>{p.title}</span>
          {p.script_id && (
            <FileText className="h-3.5 w-3.5 text-primary shrink-0" aria-label="Roteiro vinculado">
              <title>Roteiro vinculado</title>
            </FileText>
          )}
        </div>
        {p.campaign && <div className="text-xs text-muted-foreground truncate">Campanha: {p.campaign}</div>}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <span
          className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white"
          style={{ backgroundColor: typeColor(p.type) }}
        >
          {p.type}
        </span>
        <StatusChip post={p} />
        <PlatformBadges platforms={p.platforms} />
        {p.owner && <span className="text-xs text-muted-foreground">{p.owner}</span>}
        {getDriveLinks(p).map((link, i) => (
          <DriveLinkPreview
            key={i}
            url={link.url}
            label={link.label}
            onClick={(e) => e.stopPropagation()}
          />
        ))}
      </div>
    </button>
  );
}

/**
 * Shallow memo restricted to visually-relevant fields.
 * Rerenders only when a card's own display data actually changes.
 */
export const ListRow = memo(ListRowBase, (a, b) => {
  if (a.onSelect !== b.onSelect) return false;
  const p = a.post;
  const n = b.post;
  return (
    p.id === n.id &&
    p.updated_at === n.updated_at &&
    p.title === n.title &&
    p.date === n.date &&
    p.time === n.time &&
    p.type === n.type &&
    p.status === n.status &&
    p.owner === n.owner &&
    p.campaign === n.campaign &&
    p.completed === n.completed &&
    p.cover_url === n.cover_url &&
    p.script_id === n.script_id &&
    p.platforms === n.platforms &&
    p.drive_url === n.drive_url &&
    p.drive_links === n.drive_links
  );
});
