import { ExternalLink, Link2 } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { cn } from "@/lib/utils";

interface DriveLinkPreviewProps {
  url: string;
  label?: string;
  className?: string;
  iconClassName?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export function DriveLinkPreview({ url, label = "Drive", className, iconClassName, onClick }: DriveLinkPreviewProps) {
  const open = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onClick) onClick(e);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const host = (() => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return "Link externo";
    }
  })();

  return (
    <HoverCard openDelay={150} closeDelay={100}>
      <HoverCardTrigger asChild>
        <span
          role="link"
          tabIndex={0}
          onClick={open}
          onKeyDown={(e) => { if (e.key === "Enter") open(e as any); }}
          aria-label={`Abrir link do ${label} em nova aba`}
          className={cn(
            "inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer",
            className
          )}
        >
          <ExternalLink className={cn("h-3 w-3", iconClassName)} />
          {label}
        </span>
      </HoverCardTrigger>
      <HoverCardContent side="top" align="center" className="w-72 p-3 space-y-2">
        <div className="flex items-start gap-2">
          <div className="bg-primary/10 text-primary rounded-md p-2 shrink-0">
            <Link2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground">{host}</p>
            <p className="text-[11px] text-muted-foreground break-all line-clamp-3" title={url}>{url}</p>
          </div>
        </div>
        <p className="text-[10px] text-muted-foreground">Clique para abrir em uma nova aba.</p>
      </HoverCardContent>
    </HoverCard>
  );
}
