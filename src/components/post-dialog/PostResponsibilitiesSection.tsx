import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  owner: string;
  campaign: string;
  onOwnerChange: (v: string) => void;
  onCampaignChange: (v: string) => void;
}

function PostResponsibilitiesSectionBase({
  owner,
  campaign,
  onOwnerChange,
  onCampaignChange,
}: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="grid gap-2">
        <Label>Responsável</Label>
        <Input
          value={owner}
          onChange={(e) => onOwnerChange(e.target.value)}
          placeholder="Nome"
        />
      </div>
      <div className="grid gap-2">
        <Label>Campanha</Label>
        <Input
          value={campaign}
          onChange={(e) => onCampaignChange(e.target.value)}
          placeholder="Nome da campanha"
        />
      </div>
    </div>
  );
}

export const PostResponsibilitiesSection = memo(PostResponsibilitiesSectionBase);
