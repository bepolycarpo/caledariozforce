import { describe, expect, it } from "vitest";
import {
  TASK_PRIORITY_ORDER,
  completionPercent,
  countBy,
  daysOverdueFrom,
  isDeadlineOverdue,
  isSameLocalDay,
  localDateISO,
  normalizeSearchText,
  normalizeTaskPriority,
  resolveDeadline,
  taskPriorityLabel,
  truncateText,
} from "@/lib/task-core";

describe("prioridade", () => {
  it("normaliza valores inválidos para normal", () => {
    expect(normalizeTaskPriority("urgent")).toBe("urgent");
    expect(normalizeTaskPriority("qualquer")).toBe("normal");
    expect(normalizeTaskPriority(null)).toBe("normal");
  });

  it("avisa o chamador quando o valor é inválido", () => {
    const seen: unknown[] = [];
    normalizeTaskPriority("xyz", (v) => seen.push(v));
    normalizeTaskPriority(null, (v) => seen.push(v));
    expect(seen).toEqual(["xyz"]);
  });

  it("mantém rótulos e ordem de exibição", () => {
    expect(taskPriorityLabel("high")).toBe("Alta");
    expect(TASK_PRIORITY_ORDER.urgent).toBeLessThan(TASK_PRIORITY_ORDER.low);
  });
});

describe("prazo e atraso", () => {
  it("sem hora, o limite é o fim do dia", () => {
    const deadline = resolveDeadline("2026-09-17");
    expect(deadline?.getHours()).toBe(23);
    expect(deadline?.getMinutes()).toBe(59);
  });

  it("concluído nunca está atrasado", () => {
    const deadline = resolveDeadline("2020-01-01", "10:00");
    expect(isDeadlineOverdue(deadline, false, new Date("2026-01-01T00:00:00"))).toBe(true);
    expect(isDeadlineOverdue(deadline, true, new Date("2026-01-01T00:00:00"))).toBe(false);
  });

  it("sem data não há atraso", () => {
    expect(isDeadlineOverdue(resolveDeadline(null), false)).toBe(false);
  });

  it("conta dias de atraso", () => {
    expect(daysOverdueFrom("2026-09-15", "2026-09-17")).toBe(2);
    expect(daysOverdueFrom("2026-09-18", "2026-09-17")).toBe(0);
    expect(daysOverdueFrom(null, "2026-09-17")).toBe(0);
  });
});

describe("datas locais", () => {
  it("formata sem virar o dia por fuso", () => {
    expect(localDateISO(new Date(2026, 8, 17, 23, 30))).toBe("2026-09-17");
  });

  it("compara o mesmo dia local", () => {
    expect(isSameLocalDay("2026-09-17", new Date(2026, 8, 17, 5))).toBe(true);
    expect(isSameLocalDay("2026-09-18", new Date(2026, 8, 17, 5))).toBe(false);
    expect(isSameLocalDay(null, new Date())).toBe(false);
  });
});

describe("progresso e texto", () => {
  it("percentual seguro com lista vazia", () => {
    expect(completionPercent(0, 0)).toBe(0);
    expect(completionPercent(1, 3)).toBe(33);
  });

  it("conta por predicado", () => {
    expect(countBy([1, 2, 3, 4], (n) => n % 2 === 0)).toBe(2);
  });

  it("normaliza busca sem acento", () => {
    expect(normalizeSearchText("Gravação")).toBe("gravacao");
  });

  it("trunca mantendo o limite", () => {
    expect(truncateText("abcdef", 4)).toBe("abc…");
    expect(truncateText("ab", 4)).toBe("ab");
    expect(truncateText(null)).toBe("");
  });
});
