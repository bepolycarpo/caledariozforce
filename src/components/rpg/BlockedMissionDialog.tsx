import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type BlockedAction = "complete" | "reopen";

interface Props {
  open: boolean;
  action: BlockedAction;
  onOpenChange: (open: boolean) => void;
}

/**
 * Explica ao usuário porque uma tentativa de concluir/reabrir a missão
 * da guilda foi bloqueada. Compartilhado por Panel, Banner e AlertDialog.
 */
export function BlockedMissionDialog({ open, action, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-destructive" />
            Ação bloqueada
          </DialogTitle>
          <DialogDescription>
            {action === "reopen"
              ? "Você não tem permissão para reabrir uma missão já concluída."
              : "Você não tem permissão para concluir esta missão."}
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg border border-border/70 bg-muted/40 p-3 text-sm space-y-2">
          <p className="font-medium">Por que estou vendo isso?</p>
          <p className="text-muted-foreground text-xs leading-relaxed">
            Só usuários com o papel <strong>Admin</strong> ou <strong>Mestre da Guilda</strong> podem
            marcar o último tópico (concluindo a missão) ou reabrir uma missão finalizada. Isso evita
            que a guilda perca o registro de conquistas por engano.
          </p>
          <p className="text-muted-foreground text-xs leading-relaxed">
            Você pode continuar marcando/desmarcando outros tópicos normalmente. Para liberar a
            conclusão, peça a um admin em <strong>Usuários</strong> para ativar o papel “Mestre da
            Guilda” na sua conta.
          </p>
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Entendi</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
