import { useCallback, useMemo, useRef, useState } from "react";
import type { Post } from "@/lib/posts";
import type { EventItem } from "@/lib/events";
import type { DailyItem, DailyKind } from "@/lib/daily";

/**
 * Unified modal state for the Index page.
 * Somente um modal por vez fica ativo (troca ao abrir outro).
 */
export type ActiveModal =
  | { type: "post"; post: Post | null; defaultDate?: string }
  | { type: "podcast"; podcastId: string | null; defaultDate?: string }
  | { type: "event"; event: EventItem | null }
  | { type: "daily"; item: DailyItem | null; defaultKind: DailyKind }
  | { type: "contact" }
  | { type: "instagram" }
  | { type: "install" }
  | { type: "link" }
  | { type: "chat"; initialName: string | null }
  | { type: "cmd" }
  | { type: "preview"; post: Post }
  | null;

export type ActiveModalType = NonNullable<ActiveModal>["type"];

export interface UseActiveModalReturn {
  modal: ActiveModal;
  isOpen: boolean;
  isOpenRef: React.MutableRefObject<boolean>;
  open: (m: NonNullable<ActiveModal>) => void;
  close: () => void;
  /** Fecha somente se o modal ativo for do tipo esperado. */
  closeIf: (type: ActiveModalType) => void;
  /** Handler pronto pra <Dialog onOpenChange>. */
  onOpenChangeFor: (type: ActiveModalType) => (open: boolean) => void;
}

export function useActiveModal(): UseActiveModalReturn {
  const [modal, setModal] = useState<ActiveModal>(null);
  const isOpen = modal !== null;

  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const open = useCallback((m: NonNullable<ActiveModal>) => setModal(m), []);
  const close = useCallback(() => setModal(null), []);
  const closeIf = useCallback((type: ActiveModalType) => {
    setModal((cur) => (cur?.type === type ? null : cur));
  }, []);
  const onOpenChangeFor = useCallback(
    (type: ActiveModalType) => (o: boolean) => {
      if (!o) setModal((cur) => (cur?.type === type ? null : cur));
    },
    [],
  );

  return useMemo(
    () => ({ modal, isOpen, isOpenRef, open, close, closeIf, onOpenChangeFor }),
    [modal, isOpen, open, close, closeIf, onOpenChangeFor],
  );
}
