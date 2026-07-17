import { memo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Upload, X } from "lucide-react";

interface Props {
  coverUrl: string;
  uploading: boolean;
  onFileSelected: (file: File) => void;
  onRemove: () => void;
}

function PostCoverSectionBase({ coverUrl, uploading, onFileSelected, onRemove }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="grid gap-2">
      <Label>Imagem / referência</Label>
      <div className="flex items-center gap-3">
        {coverUrl ? (
          <div className="relative">
            <img src={coverUrl} alt="capa" className="h-32 w-32 rounded-md border object-cover" />
            <button
              type="button"
              aria-label="Remover imagem"
              onClick={onRemove}
              className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground rounded-full h-5 w-5 flex items-center justify-center"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <div className="h-32 w-32 rounded-md border border-dashed flex items-center justify-center text-muted-foreground text-xs">
            Sem imagem
          </div>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFileSelected(f);
            if (fileRef.current) fileRef.current.value = "";
          }}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          <Upload className="h-4 w-4 mr-2" />
          {uploading ? "Enviando…" : "Enviar imagem"}
        </Button>
      </div>
    </div>
  );
}

export const PostCoverSection = memo(PostCoverSectionBase);
