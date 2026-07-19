import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useMediaQuery } from "./use-media-query";

type Listener = (e: { matches: boolean }) => void;

interface MockMql {
  matches: boolean;
  media: string;
  onchange: null;
  addListener: (cb: Listener) => void;
  removeListener: (cb: Listener) => void;
  addEventListener: (type: string, cb: Listener) => void;
  removeEventListener: (type: string, cb: Listener) => void;
  dispatchEvent: () => boolean;
  __listeners: Set<Listener>;
}

function installMatchMedia(initialMatches: boolean) {
  const registry = new Map<string, MockMql>();
  const factory = vi.fn().mockImplementation((query: string): MockMql => {
    const existing = registry.get(query);
    if (existing) return existing;
    const listeners = new Set<Listener>();
    const mql: MockMql = {
      matches: initialMatches,
      media: query,
      onchange: null,
      addListener: (cb) => listeners.add(cb),
      removeListener: (cb) => listeners.delete(cb),
      addEventListener: (_t, cb) => listeners.add(cb),
      removeEventListener: (_t, cb) => listeners.delete(cb),
      dispatchEvent: () => true,
      __listeners: listeners,
    };
    registry.set(query, mql);
    return mql;
  });
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: factory,
  });
  return {
    factory,
    setMatches(query: string, v: boolean) {
      const mql = registry.get(query);
      if (!mql) return;
      mql.matches = v;
      mql.__listeners.forEach((cb) => cb({ matches: v }));
    },
    listenerCount(query: string) {
      return registry.get(query)?.__listeners.size ?? 0;
    },
  };
}

describe("useMediaQuery", () => {
  beforeEach(() => {
    installMatchMedia(false);
  });

  it("retorna valor inicial da media query (true)", () => {
    installMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(true);
  });

  it("retorna valor inicial da media query (false)", () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);
  });

  it("reage a mudanças da media query", () => {
    const mm = installMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(result.current).toBe(false);
    act(() => mm.setMatches("(min-width: 768px)", true));
    expect(result.current).toBe(true);
    act(() => mm.setMatches("(min-width: 768px)", false));
    expect(result.current).toBe(false);
  });

  it("faz cleanup do listener no unmount", () => {
    const mm = installMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(mm.listenerCount("(min-width: 768px)")).toBe(1);
    unmount();
    expect(mm.listenerCount("(min-width: 768px)")).toBe(0);
  });

  it("reassina quando a query muda", () => {
    const mm = installMatchMedia(false);
    const { result, rerender } = renderHook(({ q }) => useMediaQuery(q), {
      initialProps: { q: "(min-width: 500px)" },
    });
    expect(mm.listenerCount("(min-width: 500px)")).toBe(1);
    rerender({ q: "(min-width: 1024px)" });
    expect(mm.listenerCount("(min-width: 500px)")).toBe(0);
    expect(mm.listenerCount("(min-width: 1024px)")).toBe(1);
    act(() => mm.setMatches("(min-width: 1024px)", true));
    expect(result.current).toBe(true);
  });

  it("múltiplas instâncias independentes recebem o mesmo update", () => {
    const mm = installMatchMedia(false);
    const a = renderHook(() => useMediaQuery("(min-width: 768px)"));
    const b = renderHook(() => useMediaQuery("(min-width: 768px)"));
    expect(a.result.current).toBe(false);
    expect(b.result.current).toBe(false);
    act(() => mm.setMatches("(min-width: 768px)", true));
    expect(a.result.current).toBe(true);
    expect(b.result.current).toBe(true);
  });
});
