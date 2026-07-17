import { memo } from "react";
import { Label } from "@/components/ui/label";
import { StatusSelector } from "@/components/StatusSelector";

interface Props {
  status: string;
  onChange: (v: string) => void;
}

function PostStatusSectionBase({ status, onChange }: Props) {
  return (
    <div className="grid gap-2">
      <Label>Status</Label>
      <StatusSelector value={status} onChange={onChange} />
    </div>
  );
}

export const PostStatusSection = memo(PostStatusSectionBase);
