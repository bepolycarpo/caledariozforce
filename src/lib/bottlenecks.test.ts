import { describe, expect, it } from "vitest";
import { computeBottlenecks, type StatusTransition } from "./bottlenecks";
import type { Post } from "./posts";

const NOW = new Date("2026-12-20T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

function post(id: string, status: string, extra: Partial<Post> = {}): Post {
  return { id, title: id, date: "2026-12-30", status, owner: "Markim", created_at: daysAgo(100), completed: false, ...extra } as Post;
}

describe("computeBottlenecks", () => {
  it("conta há quantos dias cada postagem está no status atual", () => {
    const posts = [post("a", "para_editar")];
    const tr: StatusTransition[] = [
      { post_id: "a", at: daysAgo(20), status: "para_gravar" },
      { post_id: "a", at: daysAgo(10), status: "para_editar" },
    ];
    const r = computeBottlenecks(posts, tr, NOW);
    const editar = r.stages.find((s) => s.status === "para_editar")!;
    expect(editar.stuckCount).toBe(1);
    expect(editar.stuck[0].days).toBe(10);
    expect(editar.overLimitCount).toBe(1); // limite 3 dias
    expect(r.worst?.status).toBe("para_editar");
  });

  it("calcula o tempo médio de passagem por etapa", () => {
    const tr: StatusTransition[] = [
      { post_id: "a", at: daysAgo(30), status: "para_editar" },
      { post_id: "a", at: daysAgo(26), status: "editado" },
      { post_id: "b", at: daysAgo(20), status: "para_editar" },
      { post_id: "b", at: daysAgo(18), status: "editado" },
    ];
    const r = computeBottlenecks([], tr, NOW);
    expect(r.stages.find((s) => s.status === "para_editar")!.avgStayDays).toBe(3);
  });

  it("ignora programado, finalizado e concluídos", () => {
    const posts = [post("p", "programado"), post("f", "finalizado"), post("c", "para_editar", { completed: true })];
    const r = computeBottlenecks(posts, [], NOW);
    expect(r.totalStuck).toBe(0);
    expect(r.stages.some((s) => s.status === "programado")).toBe(false);
    expect(r.worst).toBeNull();
  });

  it("sem histórico, usa a data de criação", () => {
    const r = computeBottlenecks([post("x", "para_gravar", { created_at: daysAgo(7) })], [], NOW);
    expect(r.stages.find((s) => s.status === "para_gravar")!.stuck[0].days).toBe(7);
  });

  it("mede o tempo até finalizar", () => {
    const tr: StatusTransition[] = [
      { post_id: "a", at: daysAgo(12), status: "para_comecar" },
      { post_id: "a", at: daysAgo(8), status: "para_editar" },
      { post_id: "a", at: daysAgo(2), status: "finalizado" },
    ];
    const r = computeBottlenecks([], tr, NOW);
    expect(r.avgLeadDays).toBe(10);
    expect(r.leadSamples).toBe(1);
  });
});
