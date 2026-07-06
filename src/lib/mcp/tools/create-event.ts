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
  name: "create_event",
  title: "Create event",
  description: "Create a new calendar event. Requires title and date (YYYY-MM-DD). Optional: time, location, notes, instagram handle or URL.",
  inputSchema: {
    title: z.string().trim().min(1).max(300),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().regex(/^\d{2}:\d{2}$/).nullable().optional(),
    location: z.string().nullable().optional(),
    notes: z.string().nullable().optional(),
    instagram: z.string().nullable().optional(),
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
      location: input.location ?? null,
      notes: input.notes ?? null,
      instagram: input.instagram ?? null,
      updated_by: ctx.getUserEmail() ?? ctx.getUserId(),
    };
    const { data, error } = await db(ctx).from("events").insert(row).select().single();
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };
    return {
      content: [{ type: "text", text: `Event created: ${data.id}` }],
      structuredContent: { event: data },
    };
  },
});
