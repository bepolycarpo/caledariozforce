/**
 * Transforma um hook de dados em um hook compartilhado.
 *
 * Antes, cada componente que chamava `useEvents()`, `useDailyItems()` ou
 * `useChat()` abria a própria busca e o próprio canal ao vivo — com 3 ou 4
 * componentes na tela, eram 3 ou 4 cópias dos mesmos dados chegando juntas.
 *
 * Com o Provider montado no topo do app, a fonte roda UMA vez e todos os
 * componentes leem do mesmo lugar. Sem Provider (testes, telas isoladas), o
 * hook continua funcionando sozinho, como antes.
 */

import { createContext, createElement, useContext, type ReactNode } from "react";

export function createSharedHook<T>(useSource: (enabled: boolean) => T, name: string) {
  const Ctx = createContext<T | null>(null);
  Ctx.displayName = name;

  function Provider({ children }: { children: ReactNode }) {
    const value = useSource(true);
    return createElement(Ctx.Provider, { value }, children);
  }

  function useShared(): T {
    const shared = useContext(Ctx);
    // Sempre chama a fonte (regra dos hooks), mas desligada quando há Provider.
    const local = useSource(shared === null);
    return shared ?? local;
  }

  return { Provider, useShared };
}
