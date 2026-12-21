import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { describe, expect, it, vi } from "vitest";

// Execute the deployed handler with fake Google/Cloud responses, never live data.
const source = readFileSync("supabase/functions/import-google-calendar/index.ts", "utf8")
  .replace(/^import .*;\n/gm, "");
const compiled = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

async function invoke(responses: Response[]) {
  const saveState = vi.fn().mockResolvedValue({ error: null });
  const insertPost = vi.fn().mockResolvedValue({ error: null });
  const fetchGoogle = vi.fn();
  for (const response of responses) fetchGoogle.mockResolvedValueOnce(response);
  let handler!: (request: Request) => Promise<Response>;
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: vi.fn()
      .mockResolvedValueOnce({ data: { sync_token: "expired-token" } })
      .mockResolvedValue({ data: null }),
    upsert: saveState,
    insert: insertPost,
  };
  runInNewContext(compiled, {
    Deno: { env: { get: () => "test-only" }, serve: (fn: typeof handler) => { handler = fn; } },
    createClient: () => ({ from: () => chain }),
    requireApprovedUser: async () => ({ kind: "service" }),
    corsHeaders: {},
    fetch: fetchGoogle,
    Response, URLSearchParams, Date, Intl,
    console: { error: vi.fn() },
  });
  const response = await handler(new Request("https://example.test", { method: "POST" }));
  return { response, body: await response.json(), fetchGoogle, saveState, insertPost };
}

const json = (body: unknown) => new Response(JSON.stringify(body), {
  headers: { "Content-Type": "application/json" },
});

describe("Google Calendar expired sync recovery", () => {
  it("restarts after 410, imports the full-sync events and saves the replacement token", async () => {
    const result = await invoke([
      new Response("expired", { status: 410 }),
      json({ items: [{ id: "event-1", summary: "Reunião", start: { date: "2026-12-22" } }], nextSyncToken: "fresh-token" }),
    ]);
    expect(result.response.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, total: 1, imported: 1 });
    expect(result.fetchGoogle).toHaveBeenCalledTimes(2);
    const resetUrl = new URL(result.fetchGoogle.mock.calls[1][0]);
    expect(resetUrl.searchParams.has("syncToken")).toBe(false);
    expect(resetUrl.searchParams.has("timeMin")).toBe(true);
    expect(result.insertPost).toHaveBeenCalledOnce();
    expect(result.saveState).toHaveBeenCalledWith(expect.objectContaining({ sync_token: "fresh-token" }));
  });

  it("keeps the sync token on subsequent incremental pages", async () => {
    const result = await invoke([
      json({ items: [], nextPageToken: "page-2" }),
      json({ items: [], nextSyncToken: "fresh-token" }),
    ]);
    const pageUrl = new URL(result.fetchGoogle.mock.calls[1][0]);
    expect(pageUrl.searchParams.get("syncToken")).toBe("expired-token");
    expect(pageUrl.searchParams.get("pageToken")).toBe("page-2");
    expect(result.saveState).toHaveBeenCalledWith(expect.objectContaining({ sync_token: "fresh-token" }));
  });

  it("finishes all full-sync pages after recovery", async () => {
    const result = await invoke([
      new Response("expired", { status: 410 }),
      json({ items: [], nextPageToken: "page-2" }),
      json({ items: [], nextSyncToken: "fresh-token" }),
    ]);
    expect(result.response.status).toBe(200);
    expect(result.fetchGoogle).toHaveBeenCalledTimes(3);
    expect(new URL(result.fetchGoogle.mock.calls[2][0]).searchParams.get("pageToken")).toBe("page-2");
    expect(result.saveState).toHaveBeenCalledOnce();
  });

  it("reports a failed full sync instead of looping or returning false success", async () => {
    const result = await invoke([
      new Response("expired", { status: 410 }),
      new Response("still rejected", { status: 410 }),
    ]);
    expect(result.response.status).toBe(500);
    expect(result.body.error).toContain("Google Calendar list failed (410)");
    expect(result.fetchGoogle).toHaveBeenCalledTimes(2);
    expect(result.saveState).not.toHaveBeenCalled();
  });
});