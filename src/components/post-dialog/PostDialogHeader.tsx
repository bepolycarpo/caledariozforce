import { memo } from "react";
import { DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface Props {
  isEdit: boolean;
}

function PostDialogHeaderBase({ isEdit }: Props) {
  return (
    <DialogHeader>
      <DialogTitle>{isEdit ? "Editar postagem" : "Nova postagem"}</DialogTitle>
    </DialogHeader>
  );
}

export const PostDialogHeader = memo(PostDialogHeaderBase);
