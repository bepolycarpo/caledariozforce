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
  name: "update_post",
  title: "Update post",
  description:
    "Update fields on an existing post by id. Only provided fields are changed. Use `completed: true` to mark done.",
  inputSchema: {
    id: z.string().uuid(),
    title: z.string().min(1).max(300).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    type: z.string().optional(),
    status: z.string().optional(),
    owner: z.string().nullable().optional(),
    caption: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    campaign: z.string().nullable().optional(),
    drive_url: z.string().url().nullable().optional(),
    platforms: z.array(z.string()).optional(),
    completed: z.boolean().optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const { id, completed, ...rest } = input;
    const patch: Record<string, unknown> = { ...rest, updated_by: ctx.getUserEmail() ?? ctx.getUserId() };
    if (typeof completed === "boolean") {
      patch.completed = completed;
      patch.completed_at = completed ? new Date().toISOString() : null;
      patch.completed_by = completed ? (ctx.getUserEmail() ?? ctx.getUserId()) : null;
    }
    const { data, error } = await db(ctx).from("posts").update(patch).eq("id", id).select().single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Post updated: ${data.id}` }],
      structuredContent: { post: data },
    };
  },
});
