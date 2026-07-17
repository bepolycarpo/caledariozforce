import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface Props {
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}

function PostSubmitterSectionBase({ value, onChange, autoFocus }: Props) {
  return (
    <div className="grid gap-2 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <Label className="text-sm font-semibold">
        Quem está fazendo esta postagem? <span className="text-destructive">*</span>
      </Label>
      <Input
        required
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Digite seu nome (obrigatório)"
      />
    </div>
  );
}

export const PostSubmitterSection = memo(PostSubmitterSectionBase);
