import { CalendarX, CheckCircle2 } from "lucide-react";
import { DriveLinkPreview } from "@/components/DriveLinkPreview";
import { PlatformBadges } from "@/components/PlatformBadges";
import { typeColor, statusColor, statusLabel, getDriveLinks, type Post } from "@/lib/posts";


interface Props {
  posts: Post[];
  onSelectPost: (p: Post) => void;
}

export function ListView({ posts, onSelectPost }: Props) {
  const sorted = [...posts].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));

  if (sorted.length === 0) {
    return (
      <div className="bg-card rounded-lg border p-12 text-center">
        <CalendarX className="h-10 w-10 mx-auto text-muted-foreground/60 mb-3" aria-hidden="true" />
        <p className="text-sm font-medium">Nenhuma postagem encontrada</p>
        <p className="text-xs text-muted-foreground mt-1">
          Ajuste os filtros na barra lateral ou pressione <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px] font-mono">N</kbd> para criar uma nova.
        </p>
      </div>
    );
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
            <div className="font-medium text-sm truncate flex items-center gap-1.5">
              {p.completed && <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-label="Deu tudo certo" />}
              <span className={p.completed ? "line-through text-muted-foreground" : ""}>{p.title}</span>
            </div>
            {p.campaign && <div className="text-xs text-muted-foreground truncate">Campanha: {p.campaign}</div>}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: typeColor(p.type) }}>{p.type}</span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: statusColor(p.status) }}>{statusLabel(p.status)}</span>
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
      ))}
    </div>
  );
}

