import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listPostsTool from "./tools/list-posts";
import createPostTool from "./tools/create-post";
import updatePostTool from "./tools/update-post";
import listEventsTool from "./tools/list-events";
import createEventTool from "./tools/create-event";

// Build the Supabase issuer from the project ref (import.meta.env is inlined by Vite at
// build time, keeping this entry import-safe). Never derive from SUPABASE_URL — on
// Lovable Cloud that host is the .lovable.cloud proxy and won't match the issuer
// published by the discovery document.
const projectRef = import.meta.env.VITE_SUPABASE_PROJECT_ID ?? "project-ref-unset";

export default defineMcp({
  name: "zforces-calendar-mcp",
  title: "ZForces Calendário Editorial",
  version: "0.1.0",
  instructions:
    "Ferramentas para o calendário editorial ZForces. Use `list_posts` e `list_events` para ler o planejamento, `create_post`/`update_post` para gerenciar postagens e `create_event` para novos eventos. Todas as ações rodam como o usuário autenticado e respeitam as permissões do app.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [listPostsTool, createPostTool, updatePostTool, listEventsTool, createEventTool],
});
