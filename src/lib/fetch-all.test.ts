import { describe, expect, it } from "vitest";
import { fetchAllRows, PAGE_SIZE } from "./fetch-all";

function fakeTable(total: number) {
  const rows = Array.from({ length: total }, (_, i) => ({ id: i }));
  const calls: Array<[number, number]> = [];
  const build = () => ({
    range: async (from: number, to: number) => {
      calls.push([from, to]);
      return { data: rows.slice(from, to + 1), error: null };
    },
  });
  return { build, calls };
}

describe("fetchAllRows", () => {
  it("passa do teto de 1.000 linhas sem perder nenhuma", async () => {
    const { build, calls } = fakeTable(2350);
    const { data, error } = await fetchAllRows<{ id: number }>(build);
    expect(error).toBeNull();
    expect(data).toHaveLength(2350);
    expect(data[2349].id).toBe(2349);
    expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("faz uma requisição só quando cabe numa página", async () => {
    const { build, calls } = fakeTable(10);
    const { data } = await fetchAllRows(build);
    expect(data).toHaveLength(10);
    expect(calls).toHaveLength(1);
  });

  it("busca a página seguinte quando a primeira vem exatamente cheia", async () => {
    const { build, calls } = fakeTable(PAGE_SIZE);
    const { data } = await fetchAllRows(build);
    expect(data).toHaveLength(PAGE_SIZE);
    expect(calls).toHaveLength(2);
  });

  it("devolve o erro e o que já veio", async () => {
    let n = 0;
    const build = () => ({
      range: async () => (n++ === 0
        ? { data: Array.from({ length: PAGE_SIZE }, (_, i) => ({ id: i })), error: null }
        : { data: null, error: new Error("falhou") }),
    });
    const { data, error } = await fetchAllRows(build);
    expect(error).toBeInstanceOf(Error);
    expect(data).toHaveLength(PAGE_SIZE);
  });
});
