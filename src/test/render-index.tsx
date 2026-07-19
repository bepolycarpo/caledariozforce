/**
 * Harness para testes de integração de <Index />.
 *
 * Responsabilidades:
 * - Prover MemoryRouter e TooltipProvider.
 * - Controlar viewport via matchMedia (desktop/mobile).
 * - Renderizar Index com providers mínimos.
 *
 * Mocks de módulos (hooks e componentes pesados) ficam nos próprios
 * arquivos de teste com vi.mock (factory hoisted).
 */
import { render, type RenderResult } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { vi } from "vitest";
import type { ReactElement } from "react";

type Viewport = "desktop" | "mobile";

type MediaListener = (e: { matches: boolean; media: string }) => void;

interface MockMql {
  matches: boolean;
  media: string;
  onchange: null;
  addListener: (cb: MediaListener) => void;
  removeListener: (cb: MediaListener) => void;
  addEventListener: (type: string, cb: MediaListener) => void;
  removeEventListener: (type: string, cb: MediaListener) => void;
  dispatchEvent: () => boolean;
  __listeners: Set<MediaListener>;
}

const mqlRegistry = new Map<string, MockMql>();

function evaluateQuery(query: string, viewport: Viewport): boolean {
  // Suporta somente o formato usado no Index: "(min-width: 768px)"
  const match = /\(min-width:\s*(\d+)px\)/.exec(query);
  if (!match) return false;
  const width = viewport === "desktop" ? 1280 : 375;
  return width >= Number(match[1]);
}

let currentViewport: Viewport = "desktop";

export function setViewport(v: Viewport): void {
  currentViewport = v;
  for (const [query, mql] of mqlRegistry) {
    const next = evaluateQuery(query, v);
    if (mql.matches !== next) {
      mql.matches = next;
      mql.__listeners.forEach((cb) => cb({ matches: next, media: query }));
    }
  }
}

export function installMatchMediaMock(): void {
  mqlRegistry.clear();
  const factory = vi.fn().mockImplementation((query: string): MockMql => {
    const existing = mqlRegistry.get(query);
    if (existing) return existing;
    const listeners = new Set<MediaListener>();
    const mql: MockMql = {
      matches: evaluateQuery(query, currentViewport),
      media: query,
      onchange: null,
      addListener: (cb) => listeners.add(cb),
      removeListener: (cb) => listeners.delete(cb),
      addEventListener: (_type, cb) => listeners.add(cb),
      removeEventListener: (_type, cb) => listeners.delete(cb),
      dispatchEvent: () => true,
      __listeners: listeners,
    };
    mqlRegistry.set(query, mql);
    return mql;
  });
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: factory,
  });
}

export function resetHarness(): void {
  currentViewport = "desktop";
  mqlRegistry.clear();
}

export interface RenderIndexOptions {
  viewport?: Viewport;
  route?: string;
}

export function renderWithProviders(
  ui: ReactElement,
  options: RenderIndexOptions = {},
): RenderResult {
  const { viewport = "desktop", route = "/" } = options;
  currentViewport = viewport;
  installMatchMediaMock();
  return render(
    <MemoryRouter initialEntries={[route]}>
      <TooltipProvider>{ui}</TooltipProvider>
    </MemoryRouter>,
  );
}
