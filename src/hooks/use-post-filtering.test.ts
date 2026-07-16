import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePostFiltering } from "./use-post-filtering";
import type { Post } from "@/lib/posts";

const makePost = (over: Partial<Post> = {}): Post => ({
  id: over.id ?? crypto.randomUUID(),
  title: over.title ?? "Untitled",
  date: over.date ?? "2026-07-15",
  time: over.time ?? null,
  type: over.type ?? "Reels",
  status: over.status ?? "para_comecar",
  owner: over.owner ?? null,
  campaign: over.campaign ?? null,
  caption: over.caption ?? null,
  notes: over.notes ?? null,
  updated_by: null,
  completed: over.completed ?? false,
  platforms: over.platforms ?? null,
  created_at: "2026-07-01T00:00:00Z",
  updated_at: "2026-07-01T00:00:00Z",
  ...over,
});

describe("usePostFiltering", () => {
  const july = new Date(2026, 6, 15);
  const weekStart = new Date(2026, 6, 12); // Sunday

  it("returns all posts when no filter set", () => {
    const posts = [makePost(), makePost()];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    expect(result.current.filtered).toHaveLength(2);
    expect(result.current.filtersActive).toBe(false);
  });

  it("filters by type", () => {
    const posts = [makePost({ type: "Reels" }), makePost({ type: "Stories" })];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    act(() => result.current.setFilterType("Reels"));
    expect(result.current.filtered).toHaveLength(1);
    expect(result.current.filtered[0].type).toBe("Reels");
    expect(result.current.filtersActive).toBe(true);
  });

  it("filters by status", () => {
    const posts = [makePost({ status: "programado" }), makePost({ status: "para_comecar" })];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    act(() => result.current.setFilterStatus("programado"));
    expect(result.current.filtered).toHaveLength(1);
  });

  it("filters by completed=done and =open", () => {
    const posts = [makePost({ completed: true }), makePost({ completed: false })];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    act(() => result.current.setFilterCompleted("done"));
    expect(result.current.filtered).toHaveLength(1);
    act(() => result.current.setFilterCompleted("open"));
    expect(result.current.filtered).toHaveLength(1);
    expect(result.current.filtered[0].completed).toBe(false);
  });

  it("searches across title, campaign, caption, owner", () => {
    const posts = [
      makePost({ title: "Lançamento verão" }),
      makePost({ title: "Outro", campaign: "Verão 2026" }),
      makePost({ title: "Inverno" }),
    ];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    act(() => result.current.setSearch("verão"));
    expect(result.current.filtered).toHaveLength(2);
  });

  it("clearFilters resets everything", () => {
    const posts = [makePost()];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    act(() => {
      result.current.setFilterType("Reels");
      result.current.setSearch("x");
    });
    expect(result.current.filtersActive).toBe(true);
    act(() => result.current.clearFilters());
    expect(result.current.filtersActive).toBe(false);
    expect(result.current.filterType).toBe("all");
    expect(result.current.search).toBe("");
  });

  it("monthPosts scopes to currentMonth prefix", () => {
    const posts = [
      makePost({ date: "2026-07-01" }),
      makePost({ date: "2026-07-31" }),
      makePost({ date: "2026-08-01" }),
      makePost({ date: "2026-06-30" }),
    ];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    expect(result.current.monthPosts).toHaveLength(2);
  });

  it("weekPosts scopes to the 7-day window", () => {
    const posts = [
      makePost({ date: "2026-07-12" }), // Sun (start)
      makePost({ date: "2026-07-18" }), // Sat (end)
      makePost({ date: "2026-07-19" }), // next Sun
      makePost({ date: "2026-07-11" }), // day before
    ];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    expect(result.current.weekPosts).toHaveLength(2);
  });

  it("gridPosts includes leading/trailing days shown in the month grid", () => {
    // July 2026: 1st is Wed → grid starts on Sun Jun 28
    const posts = [
      makePost({ date: "2026-06-28" }), // in grid
      makePost({ date: "2026-06-27" }), // out
    ];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    const dates = result.current.gridPosts.map((p) => p.date);
    expect(dates).toContain("2026-06-28");
    expect(dates).not.toContain("2026-06-27");
  });

  it("metrics counts and percentage", () => {
    const posts = [
      makePost({ date: "2026-07-01", status: "para_comecar" }),
      makePost({ date: "2026-07-02", status: "para_reparar" }),
      makePost({ date: "2026-07-03", status: "programado" }),
      makePost({ date: "2026-07-04", status: "finalizado", completed: true }),
    ];
    const { result } = renderHook(() => usePostFiltering(posts, july, weekStart));
    expect(result.current.metrics.total).toBe(4);
    expect(result.current.metrics.ideia).toBe(2);
    expect(result.current.metrics.agendado).toBe(1);
    expect(result.current.metrics.concluidos).toBe(1);
    expect(result.current.metrics.concluidosPct).toBe(25);
  });

  it("concluidosPct is 0 when there are no posts", () => {
    const { result } = renderHook(() => usePostFiltering([], july, weekStart));
    expect(result.current.metrics.concluidosPct).toBe(0);
  });
});
