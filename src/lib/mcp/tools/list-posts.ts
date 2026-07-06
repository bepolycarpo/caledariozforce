import { createClient } from "@supabase/supabase-js";
import { defineTool, type ToolContext } from "@lovable.dev/mcp-js";
import { z } from "zod";

function db(ctx: ToolContext) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    global: { headers: { Authorization: `Bearer ${ctx.getToken()}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default defineTool({
  name: "list_posts",
  title: "List posts",
  description:
    "List editorial calendar posts. Optionally filter by ISO date range (from_date/to_date, YYYY-MM-DD), status, owner name, or completion. Returns up to `limit` rows ordered by date.",
  inputSchema: {
    from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Inclusive start date, YYYY-MM-DD."),
    to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().describe("Inclusive end date, YYYY-MM-DD."),
    status: z.string().optional().describe("Post status (e.g. Ideia, Roteiro, Produção, Editando, Agendado, Publicado)."),
    owner: z.string().optional().describe("Filter by owner display name (case-insensitive contains)."),
    completed: z.boolean().optional().describe("If set, only completed or only pending posts."),
    limit: z.number().int().min(1).max(200).optional().default(50),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ from_date, to_date, status, owner, completed, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    let q = db(ctx).from("posts").select("*").order("date", { ascending: true }).limit(limit ?? 50);
    if (from_date) q = q.gte("date", from_date);
    if (to_date) q = q.lte("date", to_date);
    if (status) q = q.eq("status", status);
    if (owner) q = q.ilike("owner", `%${owner}%`);
    if (typeof completed === "boolean") q = q.eq("completed", completed);
    const { data, error } = await q;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Found ${data?.length ?? 0} post(s).\n${JSON.stringify(data, null, 2)}` }],
      structuredContent: { posts: data ?? [] },
    };
  },
});
