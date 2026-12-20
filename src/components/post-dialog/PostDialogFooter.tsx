import { memo } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";

interface Props {
  isEdit: boolean;
  saving: boolean;
  canSave: boolean;
  showDiscardDraft: boolean;
  onCancel: () => void;
  onSave: () => void;
  onDelete: () => void;
  onDiscardDraft: () => void;
}

function PostDialogFooterBase({
  isEdit,
  saving,
  canSave,
  showDiscardDraft,
  onCancel,
  onSave,
  onDelete,
  onDiscardDraft,
}: Props) {
  return (
    <DialogFooter className="gap-2 sm:gap-0 flex-col-reverse sm:flex-row">
      {isEdit && (
        <ConfirmDeleteButton
          className="sm:mr-auto"
          triggerAriaLabel="Excluir postagem"
          title="Excluir esta postagem?"
          description="A postagem sai do calendário agora e fica 30 dias na Lixeira, de onde dá para restaurar."
          onConfirm={onDelete}
        />
      )}
      {!isEdit && showDiscardDraft && (
        <Button
          variant="ghost"
          onClick={onDiscardDraft}
          className="sm:mr-auto text-muted-foreground hover:text-destructive"
          aria-label="Descartar rascunho"
        >
          <Trash2 className="h-4 w-4 mr-2" /> Descartar rascunho
        </Button>
      )}
      <Button variant="outline" onClick={onCancel}>
        Cancelar
      </Button>
      <Button onClick={onSave} disabled={saving || !canSave}>
        {saving ? "Salvando..." : "Salvar"}
      </Button>
    </DialogFooter>
  );
}

export const PostDialogFooter = memo(PostDialogFooterBase);
