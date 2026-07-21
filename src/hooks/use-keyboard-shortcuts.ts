import { useEffect } from "react";

export interface KeyboardShortcutsOptions {
  /** Ref indicando se algum modal/overlay está aberto (bloqueia N). */
  anyDialogOpenRef: React.MutableRefObject<boolean>;
  /** Ref indicando se o viewport está em desktop. */
  isDesktopRef: React.MutableRefObject<boolean>;
  /** Abre o Command Palette (Ctrl/Cmd+K). */
  onTogglePalette: () => void;
  /** Cria nova postagem (tecla N). */
  onNewPost: () => void;
  /** Foca busca no desktop (tecla /). */
  onFocusDesktopSearch: () => void;
  /** Abre menu lateral no mobile (tecla /). */
  onOpenMobileSidebar: () => void;
}

/**
 * Atalhos globais da agenda:
 * - Ctrl/Cmd + K → alterna Command Palette (ignora foco em input).
 * - N           → nova postagem (respeita guards de foco e modais abertos).
 * - /           → foca busca (desktop) ou abre sidebar mobile.
 *
 * Nota: mantém um fallback via DOM (`[role=dialog][data-state=open]`) para
 * cobrir overlays de terceiros que não passem pelo `anyDialogOpenRef`.
 */
export function useKeyboardShortcuts(opts: KeyboardShortcutsOptions): void {
  const {
    anyDialogOpenRef,
    isDesktopRef,
    onTogglePalette,
    onNewPost,
    onFocusDesktopSearch,
    onOpenMobileSidebar,
  } = opts;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onTogglePalette();
        return;
      }

      const rawTarget = e.target;
      const target = rawTarget instanceof HTMLElement ? rawTarget : null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      if (e.key === "n" || e.key === "N") {
        if (anyDialogOpenRef.current) return;
        if (target?.closest('[role="dialog"]')) return;
        // Safety-net: overlays de terceiros/Radix soltos no DOM.
        if (
          typeof document !== "undefined" &&
          document.querySelector('[role="dialog"][data-state="open"]')
        ) {
          return;
        }
        e.preventDefault();
        onNewPost();
      } else if (e.key === "/") {
        e.preventDefault();
        if (isDesktopRef.current) {
          onFocusDesktopSearch();
        } else {
          onOpenMobileSidebar();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    anyDialogOpenRef,
    isDesktopRef,
    onTogglePalette,
    onNewPost,
    onFocusDesktopSearch,
    onOpenMobileSidebar,
  ]);
}
