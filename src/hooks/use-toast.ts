/**
 * Avisos na tela: o app usa só o Sonner.
 *
 * Este módulo mantém a assinatura antiga do shadcn (`toast({ title,
 * description, variant })`) para as poucas telas que ainda a usam, mas
 * entrega tudo pelo Sonner — um sistema de avisos só, com o mesmo visual.
 */
import { toast as sonner } from "sonner";
import type { ReactNode } from "react";

export interface ToastOptions {
  title?: ReactNode;
  description?: ReactNode;
  variant?: "default" | "destructive";
  duration?: number;
}

export function toast({ title, description, variant, duration }: ToastOptions) {
  const message = title ?? description ?? "";
  const opts = { description: title ? description : undefined, duration };
  const id = variant === "destructive" ? sonner.error(message, opts) : sonner(message, opts);
  return { id, dismiss: () => sonner.dismiss(id) };
}

export function useToast() {
  return { toast, dismiss: (id?: string | number) => sonner.dismiss(id) };
}
