## Onda 7.0 — Guilda, Quests, XP e Agenda Particular

Escopo grande, dividido em fases seguras. Cada fase é validável isoladamente.

### Auditoria (já feita no contexto)

Reutilizar (sem duplicar):
- `guild_tasks` + RPC `set_my_guild_task_status` + `xpForCompletion` (Onda 6.6 — já existe).
- `user_xp`, `user_xp_events`, `claim_daily_xp` (já existem).
- `rpg_missions` como base de quests (evoluir, não duplicar tabela).
- `has_role` + role `master` (já existe) — servirá de `is_guild_master`.
- `createLogger`, sistema de help, sidebar, MobileBottomNav.

Faltando (a criar):
- Tabela `personal_tasks` + RLS estrita por `auth.uid()`.
- Campo `xp_reward` em `guild_tasks` + RPC `claim_guild_task_xp` idempotente (parte já existe via trigger, mas sem coluna configurável).
- Sistema de quests como camada sobre `rpg_missions` OU tabela nova `quests` + `user_quest_progress` (decisão: criar `quests`/`user_quest_progress` novas — `rpg_missions` tem semântica narrativa diferente, misturar quebraria RPG existente).
- Página `/meu-espaco` + `/minhas-tarefas`.
- Widget XP no header (já existe `XpBadge` — reutilizar).

### Fase 1 — Backend: Tarefas Pessoais (migration 1)

```sql
create table public.personal_tasks (
  id uuid pk, user_id uuid default auth.uid() not null,
  title text not null check (length(btrim(title)) between 1 and 200),
  description text check (length(description) <= 2000),
  status text default 'pending' check (status in ('pending','completed','cancelled')),
  priority text default 'normal' check (priority in ('low','normal','high','urgent')),
  due_date date, due_time time, location text, contact_name text, contact_phone text,
  reminder_at timestamptz, completed_at timestamptz,
  created_at, updated_at
);
```

- GRANT `SELECT,INSERT,UPDATE,DELETE` ao `authenticated`; `ALL` ao `service_role`. Sem `anon`.
- RLS: 4 policies com `user_id = auth.uid()` (SELECT/INSERT/UPDATE/DELETE). WITH CHECK bloqueia troca de `user_id`.
- Índices: `(user_id)`, `(user_id,status)`, `(user_id,due_date)`, `(user_id,priority)`, `(reminder_at) where reminder_at is not null`.
- Trigger `updated_at`.

### Fase 2 — Backend: Quests (migration 2)

- Tabela `quests` (title, description, quest_type, scope, status, xp_reward, starts_at, ends_at, target_type, target_value, created_by).
- Tabela `user_quest_progress` (quest_id, user_id, current_value, target_value, status, started_at, completed_at, claimed_at).
- RLS quests: `SELECT` para authenticated se `status='active'`; INSERT/UPDATE/DELETE só master.
- RLS progress: usuário vê o próprio; master vê tudo apenas para quests `scope='guild'`.
- RPC `claim_quest_reward(_quest_id)` — SECURITY DEFINER, idempotente via `claimed_at`, credita em `user_xp_events` com `event_type='quest_completed'`.
- Constraint única `user_xp_events(user_id, event_type, reference_id)` para bloquear XP duplicado.

### Fase 3 — Backend: XP em guild_tasks

- Adicionar coluna `xp_reward integer default 0 check (>=0)` em `guild_tasks`.
- Atualizar trigger `trg_xp_on_guild_task_completed` para usar `xp_reward` quando > 0 (fallback à tabela de prioridade atual se 0). Idempotência já existe via ON CONFLICT.

### Fase 4 — Frontend: Tarefas Pessoais

- `src/lib/personal-tasks.ts` — tipos, filtros, sort, summary, validações, labels.
- `src/lib/personal-tasks.test.ts` — testes puros (sort, filter, overdue, summary).
- `src/hooks/use-personal-tasks.ts` — CRUD + realtime filtrado por `user_id=eq.{uid}`.
- `src/components/personal-tasks/` — Panel, Header, List, Card, Dialog, Filters, QuickAdd, Badges, Empty, Skeleton, index.
- Logger `personal-tasks` (sem logar título/descrição/telefone/contato/local).

### Fase 5 — Frontend: Meu Espaço

- `src/pages/MySpace.tsx` — abas Visão geral | Minhas tarefas | Quests | XP (usando shadcn Tabs).
- Rotas `/meu-espaco` e `/minhas-tarefas` (ambas lazy) em `App.tsx`, ambas apontam para MySpace com aba inicial diferente.
- Clique no avatar (AppHeader) → `/meu-espaco`.

### Fase 6 — Frontend: Quests

- `src/lib/quests.ts` + tipos + fórmulas de progresso.
- `src/hooks/use-quests.ts` — lista quests ativas + progresso do usuário + `claimReward`.
- Componentes `QuestCard`, `QuestList` dentro da aba Quests do MySpace.

### Fase 7 — Sidebar, Help, Mobile

- LayoutSidebar: grupos "Operações", "Pessoal" (Meu espaço, Minhas tarefas), "RPG" (Missões estratégicas, Quests).
- MobileBottomNav: adicionar atalho para /meu-espaco.
- `help-content.ts`: 5 tópicos novos.

### Fase 8 — Testes

- Puros (vitest): personal-tasks (sort/filter/summary/validation), quests (progress calc), user-xp (já existe). ~20 novos.
- RLS: validação via read_query com diferentes JWTs não é trivial no ambiente — documentar limitação e validar manualmente as policies via inspeção.

### Fora de escopo (explícito)

Ranking, loja, moedas, chat em tarefa, XP por tarefa pessoal, IA, geolocalização, refactor Index, React Query.

### Ordem de execução

1. Migration 1 (personal_tasks) → aprovar.
2. Migration 2 (quests + xp_reward em guild_tasks + índice único user_xp_events) → aprovar.
3. Frontend em paralelo por camada (lib → hook → componentes → páginas → rota → sidebar).
4. Testes + typecheck + build.

Volume estimado: ~25 arquivos novos, ~5 alterados, ~2 migrations. Vou executar após sua aprovação.
