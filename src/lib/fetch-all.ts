/**
 * Busca todas as linhas de uma consulta em páginas.
 *
 * O Supabase devolve no máximo 1.000 linhas por requisição (limite `max_rows`
 * da API). Sem paginar, tabelas maiores que isso perdem linhas em silêncio —
 * e, com ordenação crescente por data, as que somem são justamente as mais
 * recentes. Este helper repete a consulta com `.range()` até esgotar.
 *
 * `build` precisa devolver uma consulta NOVA a cada chamada (com select,
 * filtros e ordenação), sem `.range()`/`.limit()`. Inclua uma ordenação
 * única no fim (ex.: `id`) para a paginação ser estável.
 */

export const PAGE_SIZE = 1000;
/** Trava de segurança: 50 páginas = 50 mil linhas. */
const MAX_PAGES = 50;

interface RangeableQuery {
  range: (
    from: number,
    to: number,
  ) => PromiseLike<{ data: unknown[] | null; error: unknown }>;
}

export async function fetchAllRows<T>(
  build: () => unknown,
): Promise<{ data: T[]; error: unknown }> {
  const all: T[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * PAGE_SIZE;
    const query = build() as RangeableQuery;
    const { data, error } = await query.range(from, from + PAGE_SIZE - 1);
    if (error) return { data: all, error };
    const rows = (data ?? []) as T[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return { data: all, error: null };
}
