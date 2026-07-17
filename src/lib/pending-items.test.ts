import { describe, expect, it } from "vitest";
import type { OperationItem } from "@/components/operations-panel/types";
import {
  collectPendingItems,
  collectPendingResponsibles,
  computePendingSummary,
  countActiveFilters,
  EMPTY_PENDING_FILTERS,
  filterPendingItems,
  isPendingItem,
  parsePendingQueryParams,
  searchPendingItems,
  sortPendingItems,
} from "./pending-items";

const TODAY = "2026-07-17";

function make(overrides: Partial<OperationItem>): OperationItem {
  return {
    id: "post-1",
    source: "post",
    sourceLabel: "Post",
    title: "Item",
    date: TODAY,
    time: null,
    responsible: "Ana",
    status: null,
    completed: false,
    overdue: false,
    href: "/",
    priority: "normal",
    isBlocked: false,
    blockedReason: null,
    nextAction: null,
    unblockExpectedAt: null,
    ...overrides,
  };
}

describe("pending-items — universo", () => {
  it("urgente entra", () => {
    expect(isPendingItem(make({ priority: "urgent" }))).toBe(true);
  });
  it("bloqueado entra", () => {
    expect(isPendingItem(make({ isBlocked: true, blockedReason: "x" }))).toBe(true);
  });
  it("atrasado entra", () => {
    expect(isPendingItem(make({ overdue: true, date: "2026-01-01" }))).toBe(true);
  });
  it("sem responsável entra", () => {
    expect(isPendingItem(make({ responsible: null }))).toBe(true);
  });
  it("sem data entra", () => {
    expect(isPendingItem(make({ date: null }))).toBe(true);
  });
  it("concluído não entra", () => {
    expect(isPendingItem(make({ completed: true, priority: "urgent" }))).toBe(false);
  });
  it("prioridade alta sozinha não entra", () => {
    expect(isPendingItem(make({ priority: "high" }))).toBe(false);
  });
  it("normal com responsável e data não entra", () => {
    expect(isPendingItem(make({}))).toBe(false);
  });
  it("evento não entra", () => {
    expect(isPendingItem(make({ source: "event", overdue: true }))).toBe(false);
  });
  it("collectPendingItems não muta e filtra", () => {
    const src = [make({ id: "a", priority: "urgent" }), make({ id: "b" })];
    const out = collectPendingItems(src);
    expect(out).toHaveLength(1);
    expect(src).toHaveLength(2);
  });
});

describe("pending-items — filtros", () => {
  const items = [
    make({ id: "u", priority: "urgent" }),
    make({ id: "b", isBlocked: true, blockedReason: "aguarda cliente" }),
    make({ id: "o", overdue: true, date: "2026-01-01" }),
    make({ id: "n", responsible: null }),
    make({ id: "d", date: null }),
    make({ id: "daily", source: "daily", priority: "urgent" }),
  ];
  it("filtro urgente", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, situation: "urgent" });
    expect(out.map((i) => i.id).sort()).toEqual(["daily", "u"]);
  });
  it("filtro bloqueado", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, situation: "blocked" });
    expect(out).toHaveLength(1);
  });
  it("filtro sem responsável", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, situation: "unassigned" });
    expect(out).toHaveLength(1);
  });
  it("filtro sem data", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, situation: "undated" });
    expect(out).toHaveLength(1);
  });
  it("filtro origem daily", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, source: "daily" });
    expect(out.every((i) => i.source === "daily")).toBe(true);
  });
  it("filtro por prioridade", () => {
    const out = filterPendingItems(items, { ...EMPTY_PENDING_FILTERS, priority: "urgent" });
    expect(out).toHaveLength(2);
  });
  it("combinação AND", () => {
    const out = filterPendingItems(items, {
      ...EMPTY_PENDING_FILTERS,
      priority: "urgent",
      source: "post",
    });
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("u");
  });
  it("filtro responsável case-insensitive e sem acento", () => {
    const withAccent = [make({ id: "x", responsible: "João" })];
    const out = filterPendingItems(withAccent, { ...EMPTY_PENDING_FILTERS, responsible: "joao" });
    expect(out).toHaveLength(1);
  });
});

describe("pending-items — busca", () => {
  const items = [
    make({ id: "1", title: "Publicar Vídeo Novo" }),
    make({ id: "2", title: "Outro", responsible: "Maria" }),
    make({ id: "3", title: "Outro", isBlocked: true, blockedReason: "Aguardando aprovação" }),
    make({ id: "4", title: "Outro", nextAction: "Ligar para João" }),
  ];
  it("busca vazia retorna todos", () => {
    expect(searchPendingItems(items, "").length).toBe(4);
    expect(searchPendingItems(items, "   ").length).toBe(4);
  });
  it("busca por título normalizada", () => {
    expect(searchPendingItems(items, "VIDEO").map((i) => i.id)).toEqual(["1"]);
    expect(searchPendingItems(items, "vídeo").map((i) => i.id)).toEqual(["1"]);
  });
  it("busca por responsável", () => {
    expect(searchPendingItems(items, "maria").map((i) => i.id)).toEqual(["2"]);
  });
  it("busca por motivo do bloqueio", () => {
    expect(searchPendingItems(items, "aprovacao").map((i) => i.id)).toEqual(["3"]);
  });
  it("busca por próxima ação", () => {
    expect(searchPendingItems(items, "joao").map((i) => i.id)).toEqual(["4"]);
  });
  it("não muta array de entrada", () => {
    const src = items.slice();
    searchPendingItems(src, "video");
    expect(src).toEqual(items);
  });
});

describe("pending-items — ordenação", () => {
  const items = [
    make({ id: "a", title: "Zebra", date: TODAY }),
    make({ id: "b", title: "Alpha", date: "2026-01-01", overdue: true }),
    make({ id: "c", title: "Meio", priority: "urgent" }),
  ];
  it("importance usa comparePending", () => {
    const out = sortPendingItems(items, "importance", TODAY);
    // urgente ou atrasado antigo lidera
    expect(out[0].id === "b" || out[0].id === "c").toBe(true);
  });
  it("due-asc coloca datas menores primeiro", () => {
    const out = sortPendingItems(items, "due-asc", TODAY);
    expect(out[0].id).toBe("b");
  });
  it("title ordena por título", () => {
    const out = sortPendingItems(items, "title", TODAY);
    expect(out.map((i) => i.id)).toEqual(["b", "c", "a"]);
  });
  it("overdue-desc destaca mais atrasado", () => {
    const out = sortPendingItems(items, "overdue-desc", TODAY);
    expect(out[0].id).toBe("b");
  });
  it("não muta entrada", () => {
    const src = items.slice();
    sortPendingItems(src, "importance", TODAY);
    expect(src.map((i) => i.id)).toEqual(["a", "b", "c"]);
  });
});

describe("pending-items — resumo e responsáveis", () => {
  const items = [
    make({ id: "1", priority: "urgent" }),
    make({ id: "2", isBlocked: true, blockedReason: "x" }),
    make({ id: "3", overdue: true, date: "2026-01-01" }),
    make({ id: "4", responsible: null }),
    make({ id: "5", date: null }),
    make({ id: "6", responsible: "Bruno" }),
    make({ id: "7", responsible: "ana" }),
  ];
  it("computePendingSummary conta corretamente", () => {
    const s = computePendingSummary(items);
    expect(s.total).toBe(7);
    expect(s.urgent).toBe(1);
    expect(s.blocked).toBe(1);
    expect(s.overdue).toBe(1);
    expect(s.unassigned).toBe(1);
    expect(s.undated).toBe(1);
  });
  it("collectPendingResponsibles dedupica case-insensitive", () => {
    const out = collectPendingResponsibles(items);
    // Ana e ana viram uma entrada (Ana, primeira ocorrência)
    expect(out.length).toBe(2);
    expect(out).toContain("Bruno");
  });
});

describe("pending-items — query params e contagem", () => {
  it("parsePendingQueryParams aceita valores válidos", () => {
    const p = new URLSearchParams("filter=urgent&source=daily");
    expect(parsePendingQueryParams(p)).toEqual({ situation: "urgent", source: "daily" });
  });
  it("parsePendingQueryParams ignora valores inválidos", () => {
    const p = new URLSearchParams("filter=xyz&source=abc");
    expect(parsePendingQueryParams(p)).toEqual({});
  });
  it("countActiveFilters conta apenas o que não é padrão", () => {
    expect(countActiveFilters(EMPTY_PENDING_FILTERS)).toBe(0);
    expect(countActiveFilters({ ...EMPTY_PENDING_FILTERS, situation: "urgent" })).toBe(1);
    expect(countActiveFilters({ ...EMPTY_PENDING_FILTERS, search: "x", priority: "high" })).toBe(2);
  });
});
