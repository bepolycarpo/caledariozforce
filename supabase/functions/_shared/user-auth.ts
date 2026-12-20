// Guarda para funções chamadas pelo app: só aceita quem está logado e aprovado.
// Também aceita a chave de serviço (chamadas internas entre funções/agendamentos).
import { createClient } from "npm:@supabase/supabase-js@2";
import { isAuthorizedCronCall } from "./cron-auth.ts";

export type Caller = { kind: "service" } | { kind: "user"; userId: string };

export async function requireApprovedUser(
  req: Request,
  corsHeaders: Record<string, string>,
  opts: { allowService?: boolean } = {},
): Promise<Caller | Response> {
  const deny = (status: number, error: string) =>
    new Response(JSON.stringify({ error }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  if (opts.allowService && isAuthorizedCronCall(req)) return { kind: "service" };

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) return deny(401, "unauthorized");
  const token = authHeader.slice(7).trim();

  const url = Deno.env.get("SUPABASE_URL")!;
  const authClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data, error } = await authClient.auth.getClaims(token);
  const sub = data?.claims?.sub;
  if (error || !sub) return deny(401, "unauthorized");

  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: approved } = await admin.rpc("is_approved", { _user_id: sub });
  if (!approved) return deny(403, "forbidden");

  return { kind: "user", userId: sub };
}
