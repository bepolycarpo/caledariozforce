/**
 * Confirmação da marca, chamada como função: `if (!(await confirmDialog("Excluir?"))) return;`
 *
 * Substitui o `window.confirm()` nativo (caixa cinza do navegador, fora da
 * identidade e que às vezes nem aparece no app instalado no celular).
 * O <ConfirmHost /> fica montado uma vez no topo do app.
 */
import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Request {
  message: string;
  confirmLabel: string;
  resolve: (ok: boolean) => void;
}

let enqueue: ((req: Request) => void) | null = null;

/** Rótulo do botão a partir da mensagem ("Remover…" → Remover; padrão Excluir). */
function labelFor(message: string): string {
  const first = message.trim().split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "") ?? "";
  return ["Remover", "Apagar", "Excluir"].includes(first) ? first : "Excluir";
}

export function confirmDialog(message: string, confirmLabel?: string): Promise<boolean> {
  // Sem host montado (testes, telas isoladas): cai no confirm nativo.
  if (!enqueue) return Promise.resolve(typeof window !== "undefined" ? window.confirm(message) : false);
  return new Promise((resolve) => enqueue?.({ message, confirmLabel: confirmLabel ?? labelFor(message), resolve }));
}

export function ConfirmHost() {
  const [current, setCurrent] = useState<Request | null>(null);

  useEffect(() => {
    enqueue = (req) => setCurrent((prev) => {
      prev?.resolve(false);
      return req;
    });
    return () => { enqueue = null; };
  }, []);

  const close = (ok: boolean) => {
    current?.resolve(ok);
    setCurrent(null);
  };

  // A pergunta vira título; o que vem depois do primeiro "?" ou "." vira descrição.
  const [title, ...rest] = (current?.message ?? "").split(/(?<=[?.])\s+/);
  const description = rest.join(" ");

  return (
    <AlertDialog open={!!current} onOpenChange={(open) => { if (!open) close(false); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => close(false)}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => close(true)}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {current?.confirmLabel ?? "Excluir"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
