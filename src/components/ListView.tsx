import { ExternalLink } from "lucide-react";
import { typeColor, statusColor, type Post } from "@/lib/posts";


interface Props {
  posts: Post[];
  onSelectPost: (p: Post) => void;
}

export function ListView({ posts, onSelectPost }: Props) {
  const sorted = [...posts].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));

  if (sorted.length === 0) {
    return <div className="bg-card rounded-lg border p-12 text-center text-muted-foreground">Nenhuma postagem encontrada.</div>;
  }

  return (
    <div className="bg-card rounded-lg border divide-y">
      {sorted.map((p) => (
        <button
          key={p.id}
          onClick={() => onSelectPost(p)}
          className="w-full text-left p-3 sm:p-4 hover:bg-muted/40 transition-colors flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4"
        >
          {p.cover_url ? (
            <img src={p.cover_url} alt="" loading="lazy" className="h-16 w-16 sm:h-20 sm:w-20 rounded-md object-cover shrink-0 border" />
          ) : (
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-md bg-muted shrink-0 hidden sm:block" />
          )}
          <div className="text-xs text-muted-foreground sm:w-28 shrink-0 font-medium">
            {new Date(p.date + "T00:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
            {p.time ? <span className="ml-1 text-foreground">{p.time.slice(0,5)}</span> : null}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm truncate">{p.title}</div>
            {p.campaign && <div className="text-xs text-muted-foreground truncate">Campanha: {p.campaign}</div>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: typeColor(p.type) }}>{p.type}</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: statusColor(p.status) }}>{p.status}</span>
            {p.owner && <span className="text-xs text-muted-foreground">{p.owner}</span>}
            {p.drive_url && (
              <span
                role="link"
                tabIndex={0}
                onClick={(e) => { e.stopPropagation(); window.open(p.drive_url!, "_blank", "noopener,noreferrer"); }}
                onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); window.open(p.drive_url!, "_blank", "noopener,noreferrer"); } }}
                aria-label="Abrir link do Drive"
                className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20"
              >
                <ExternalLink className="h-3 w-3" /> Drive
              </span>
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

