import { memo } from "react";
import { Copy, Printer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { KIND_META, type DailyItem } from "@/lib/daily";

interface Props {
  item: DailyItem | null;
  onClose: () => void;
  onEdit: (it: DailyItem) => void;
  onDuplicate: (it: DailyItem) => void;
  onPrint: (it: DailyItem) => void;
  onDelete: (it: DailyItem) => void;
}

function DailyMobileActionsBase({ item, onClose, onEdit, onDuplicate, onPrint, onDelete }: Props) {
  return (
    <AlertDialog open={!!item} onOpenChange={(v) => { if (!v) onClose(); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{item?.title}</AlertDialogTitle>
          <AlertDialogDescription>
            O que você quer fazer com este {item ? KIND_META[item.kind].short.toLowerCase() : "item"}?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="flex flex-col gap-2">
          <Button variant="outline" onClick={() => { if (item) onEdit(item); onClose(); }}>
            Editar
          </Button>
          <Button variant="outline" onClick={() => { if (item) onDuplicate(item); onClose(); }}>
            <Copy className="h-4 w-4 mr-2" /> Duplicar
          </Button>
          <Button variant="outline" onClick={() => { if (item) onPrint(item); onClose(); }}>
            <Printer className="h-4 w-4 mr-2" /> Imprimir
          </Button>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => { if (item) onDelete(item); onClose(); }}
          >
            <Trash2 className="h-4 w-4 mr-2" /> Excluir
          </Button>
        </div>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export const DailyMobileActions = memo(DailyMobileActionsBase);
