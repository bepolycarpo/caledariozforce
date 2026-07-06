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
  name: "create_post",
  title: "Create post",
  description:
    "Create a new editorial calendar post. Requires title and date (YYYY-MM-DD). Optional: time (HH:MM), type, status, owner, caption, notes, campaign, drive_url, platforms (array of platform ids).",
  inputSchema: {
    title: z.string().trim().min(1).max(300),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    type: z.string().optional().default("Post feed"),
    status: z.string().optional().default("Ideia"),
    owner: z.string().nullable().optional(),
    caption: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    campaign: z.string().nullable().optional(),
    drive_url: z.string().url().nullable().optional(),
    platforms: z.array(z.string()).optional(),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const row = {
      title: input.title,
      date: input.date,
      time: input.time ?? null,
      type: input.type ?? "Post feed",
      status: input.status ?? "Ideia",
      owner: input.owner ?? ctx.getUserEmail() ?? null,
      caption: input.caption ?? null,
      notes: input.notes ?? null,
      campaign: input.campaign ?? null,
      drive_url: input.drive_url ?? null,
      platforms: input.platforms ?? null,
      updated_by: ctx.getUserEmail() ?? ctx.getUserId(),
      completed: false,
    };
    const { data, error } = await db(ctx).from("posts").insert(row).select().single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Post created: ${data.id}` }],
      structuredContent: { post: data },
    };
  },
});
