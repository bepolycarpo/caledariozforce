import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { hasOwner, toggleOwner } from "@/lib/owners";

interface Props {
  owner: string;
  campaign: string;
  onOwnerChange: (v: string) => void;
  onCampaignChange: (v: string) => void;
  /** Nomes da equipe para escolher com um toque. */
  team?: string[];
  /** Postagem nova: o responsável é obrigatório. */
  required?: boolean;
}

function PostResponsibilitiesSectionBase({
  owner,
  campaign,
  onOwnerChange,
  onCampaignChange,
  team = [],
  required = false,
}: Props) {
  return (
    <div className="grid gap-3">
      <div className="grid gap-2">
        <Label htmlFor="post-owner">
          Responsável {required && <span className="text-destructive">*</span>}
        </Label>
        {team.length > 0 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Escolher responsável da equipe">
            {team.map((name) => {
              const on = hasOwner(owner, name);
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onOwnerChange(toggleOwner(owner, name))}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs font-semibold transition-colors",
                    on
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border/80 bg-card/60 text-foreground/85 hover:border-primary/60 hover:bg-primary/10",
                  )}
                >
                  {name}
                </button>
              );
            })}
          </div>
        )}
        <Input
          id="post-owner"
          value={owner}
          onChange={(e) => onOwnerChange(e.target.value)}
          placeholder={team.length > 0 ? "Toque nos nomes acima ou escreva (ex.: Social mídia)" : "Nome"}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="post-campaign">Campanha</Label>
        <Input
          id="post-campaign"
          value={campaign}
          onChange={(e) => onCampaignChange(e.target.value)}
          placeholder="Nome da campanha"
        />
      </div>
    </div>
  );
}

export const PostResponsibilitiesSection = memo(PostResponsibilitiesSectionBase);
