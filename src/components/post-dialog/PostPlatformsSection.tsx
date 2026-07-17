import { memo } from "react";
import { Label } from "@/components/ui/label";
import { PLATFORMS } from "@/lib/platforms";

interface Props {
  platforms: string[];
  onToggle: (value: string) => void;
}

function PostPlatformsSectionBase({ platforms, onToggle }: Props) {
  return (
    <div className="grid gap-2">
      <Label>
        Onde vai ser postado?{" "}
        <span className="text-muted-foreground text-xs font-normal">
          (selecione um ou vários)
        </span>
      </Label>
      <div className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => {
          const active = platforms.includes(p.value);
          const Icon = p.icon;
          return (
            <button
              type="button"
              key={p.value}
              aria-pressed={active}
              onClick={() => onToggle(p.value)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium border transition ${
                active
                  ? "text-white border-transparent shadow-sm"
                  : "bg-background text-foreground border-border hover:bg-muted"
              }`}
              style={active ? { backgroundColor: p.color } : undefined}
            >
              <Icon className="h-4 w-4" />
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const PostPlatformsSection = memo(PostPlatformsSectionBase);
