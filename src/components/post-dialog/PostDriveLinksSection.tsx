import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link2, Plus, X } from "lucide-react";
import type { DriveLink } from "@/lib/posts";

interface Props {
  driveLinks: DriveLink[];
  onAdd: () => void;
  onUpdate: (index: number, patch: Partial<DriveLink>) => void;
  onRemove: (index: number) => void;
}

function PostDriveLinksSectionBase({ driveLinks, onAdd, onUpdate, onRemove }: Props) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <Label className="flex items-center gap-1.5">
          <Link2 className="h-4 w-4" /> Links do Drive / referências
        </Label>
        <Button type="button" size="sm" variant="outline" onClick={onAdd} className="h-8">
          <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar link
        </Button>
      </div>
      {driveLinks.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Nenhum link. Adicione um ou mais (ex.: Capa, Vídeo, Descrição) apontando para
          Google Drive ou qualquer URL.
        </p>
      )}
      <div className="space-y-2">
        {driveLinks.map((link, idx) => {
          const valid = /^https?:\/\//i.test(link.url);
          return (
            <div key={idx} className="flex gap-2 items-start">
              <Input
                className="w-32 shrink-0"
                placeholder="Rótulo"
                value={link.label}
                onChange={(e) => onUpdate(idx, { label: e.target.value })}
              />
              <Input
                type="url"
                inputMode="url"
                placeholder="https://drive.google.com/..."
                value={link.url}
                onChange={(e) => onUpdate(idx, { url: e.target.value })}
              />
              {valid && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  asChild
                  aria-label={`Abrir ${link.label}`}
                >
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    <Link2 className="h-4 w-4" />
                  </a>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remover link"
                onClick={() => onRemove(idx)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const PostDriveLinksSection = memo(PostDriveLinksSectionBase);
