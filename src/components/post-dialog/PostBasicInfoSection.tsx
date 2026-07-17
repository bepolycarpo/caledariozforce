import { memo } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  title: string;
  onTitleChange: (value: string) => void;
  onImproveTitle: () => void;
  improvingTitle: boolean;
  autoFocus?: boolean;
}

function PostBasicInfoSectionBase({
  title,
  onTitleChange,
  onImproveTitle,
  improvingTitle,
  autoFocus,
}: Props) {
  return (
    <div className="grid gap-2">
      <Label>Título</Label>
      <div className="flex gap-2">
        <Input
          className="flex-1"
          value={title}
          autoFocus={autoFocus}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Ex: Reels sobre tendências"
        />
        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={onImproveTitle}
          disabled={improvingTitle || !title.trim()}
          title="Melhorar título com IA"
          aria-label="Melhorar título com IA"
        >
          {improvingTitle ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-primary" />
          )}
        </Button>
      </div>
    </div>
  );
}

export const PostBasicInfoSection = memo(PostBasicInfoSectionBase);
