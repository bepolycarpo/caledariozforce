# Onda 7.1 — Sistema completo de gamificação

Esta é uma onda grande. Vou dividir em **fases entregáveis** para evitar um único PR gigantesco e para você conseguir validar cada camada. Antes de começar, quero alinhar escopo/decisões-chave para não retrabalhar depois.

## Auditoria prévia (o que já existe no projeto)

- `user_xp` (total_xp, level, streak, last_daily_reward_date) — **reutilizável como `user_progress`**, só faltam contadores.
- `user_xp_events` — **reutilizável como ledger** `gamification_events`, precisa de `guild_xp`, `idempotency_key` único global, `recipient_user_id`.
- `claim_daily_xp()` RPC — já existe, já é idempotente por dia (SP timezone). Só precisa passar de +10 → **+5 XP** e devolver `level_progress`.
- `quests` + `user_quest_progress` + `claim_quest_reward()` — **reutilizável**, precisa de `scope` (individual/guild), `personal_xp_reward`/`guild_xp_reward`, e progresso coletivo.
- `guild_tasks` + trigger `trg_xp_on_guild_task_completed` — já concede XP idempotente. Ajustar valor para **+15 pessoal** e somar **+10 coletivo**.
- `posts` — **não** tem `created_by`/`completed_by`/`is_system_generated`. Precisa migration.
- `rpg_character_sheets` tem outro XP paralelo — **não vou mexer** (é do RPG, sistema separado).
- Não existe `guild_progress` — criar (single-guild, sem tabela `guilds`).

## Decisões que preciso confirmar antes de codar

1. **Timezone oficial**: uso `America/Sao_Paulo` (já é o que `claim_daily_xp` usa). OK?
2. **XP legado**: `user_xp` hoje tem valores acumulados (login +10, guild tasks +10/20/30/50). Mantenho o histórico atual e mudo só daqui pra frente, ou zero tudo e recomeço? **Recomendo manter** (respeita o que os usuários já ganharam).
3. **Guilda única**: crio `guild_progress` com uma única linha (`id='singleton'`), sem tabela `guilds`. OK?
4. **XP do RPG (`rpg_character_sheets`)**: fica intocado, é sistema paralelo. OK?

## Fases de entrega

### Fase 1 — Backend (migration única)
- Migration idempotente que:
  - Adiciona a `user_xp`: `posts_created_count`, `posts_completed_count`, `guild_tasks_completed_count`, `quests_completed_count`.
  - Adiciona a `user_xp_events`: `guild_xp int default 0`, `recipient_user_id uuid`, `idempotency_key text` (backfill + unique).
  - Cria `guild_progress` (singleton) com XP, level, contadores + RLS (SELECT approved, sem INSERT/UPDATE/DELETE do cliente).
  - Adiciona a `posts`: `created_by`, `completed_by`, `completed_at`, `is_system_generated`, `xp_creation_awarded_at`, `xp_completion_awarded_at`. Backfill `created_by` via `updated_by` quando possível.
  - Adiciona a `quests`: `scope` (individual/guild), `personal_xp_reward`, `guild_xp_reward`, mantendo `xp_reward` como legado.
  - Função central `award_gamification_event(event_type, recipient, personal_xp, guild_xp, ref_type, ref_id, idem_key, metadata)` — SECURITY DEFINER, NÃO exposta a `authenticated` (só a outras funções). Faz insert idempotente no ledger e agrega em `user_xp`/`guild_progress`.
  - Ajusta `claim_daily_xp`: valor **5** (era 10), adiciona `level_progress` no retorno, mantém streak.
  - Nova RPC `award_post_creation_xp(post_id)` — chamada pelo cliente após criar post, valida ownership, respeita cap diário 100 XP, marca `xp_creation_awarded_at`.
  - Nova RPC `complete_post(post_id)` — muda status + concede +20 pessoal / +10 guilda idempotente.
  - Trigger `trg_xp_on_guild_task_completed` atualizado: +15 pessoal, +10 guilda.
  - `claim_quest_reward` atualizado: usa `personal_xp_reward`/`guild_xp_reward` conforme `scope`.
  - REVOKE EXECUTE de `award_gamification_event` para authenticated/anon.
  - GRANTs corretos, RLS revisada.

### Fase 2 — Tipos + libs puras + testes
- `src/lib/gamification.ts`: tipos, `xpRequiredForUserLevel` (100·N·(N-1)/2), `calculateUserLevel`, `calculateUserLevelProgress`, `xpRequiredForGuildLevel` (500·N·(N-1)/2), `calculateGuildLevel`, `calculateGuildLevelProgress`, normalizers, labels.
- Testes unitários (Vitest): níveis, progresso, edge cases (0 XP, limite exato, XP acima do teto), labels.

### Fase 3 — Hooks
- `src/hooks/use-user-progress.ts` — carrega + realtime + `claimDailyXp`.
- `src/hooks/use-guild-progress.ts` — carrega + realtime da singleton.
- `src/hooks/use-recent-xp-events.ts` — últimos 20 eventos do usuário.
- Todos com nome de canal único (padrão já adotado).

### Fase 4 — Concessão de XP no fluxo
- Integrar `award_post_creation_xp` no `usePosts.createPost` (após persistência).
- Integrar `complete_post` RPC quando status muda para `finalizado` (substitui o trigger textual atual, que é frágil por `display_name`).
- Toast de feedback com o valor real retornado pela RPC.

### Fase 5 — UI (widgets, páginas, sidebar)
- `UserXpWidget` (compacto, header/sidebar) — evolui do `XpBadge` existente.
- `GuildProgressWidget`.
- `RecentXpHistory` (agrupado por data).
- Nova aba **"XP e Níveis"** em `/meu-espaco` + aba **"Quests"**.
- Nova página `/guilda` com progresso coletivo.
- Link "Progresso da Guilda" na sidebar.
- Claim diário automático no layout (uma vez por sessão, idempotência real está no banco).

### Fase 6 — Acessibilidade, logger, testes finais
- `aria-live` no toast de XP, `aria-label` nas barras de progresso, respeitar `prefers-reduced-motion`.
- Loggers `gamification` / `user-progress` / `guild-progress` / `quests`.
- Rodar `tsgo` + `vitest` e reportar total.

## Escopo explicitamente fora
Ranking público, leaderboard, loja, moedas, XP negativo, XP por tarefa pessoal, refactor do `Index.tsx`, React Query, mexer no XP do RPG (`rpg_character_sheets`).

## Riscos conhecidos
- Backfill de `posts.created_by` fica **NULL** para posts antigos onde `updated_by` não bate com nenhum profile — esses posts simplesmente não geram XP retroativo (correto).
- Mudar o valor do login diário de 10→5 é uma mudança de regra visível.
- A RPC `complete_post` substitui a lógica atual baseada em texto — vou manter o trigger antigo desativado (não removido) para não perder dado histórico.

---

**Confirma:**
1. Timezone `America/Sao_Paulo`? ✅/❌
2. Manter XP legado dos usuários (não zerar)? ✅/❌
3. Guilda única singleton (sem tabela `guilds`)? ✅/❌
4. Reduzir login diário de 10 para 5 XP conforme especificação? ✅/❌
5. Posso começar pela **Fase 1 (migration)** já nesta próxima mensagem, ou prefere que eu entregue as 6 fases em mensagens separadas para você validar uma a uma?
