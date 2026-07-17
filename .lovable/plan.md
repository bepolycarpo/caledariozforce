# Onda 6.2 — Pendências, Prioridades e Bloqueios

## Auditoria (concluída)

Verifiquei as colunas de `posts`, `daily_items`, `events` e `operations_missions`:

- **posts**: nenhum campo de prioridade/bloqueio. Tem `notes` (livre), `owner` (texto), `status`, `completed`.
- **daily_items**: mesmo cenário. Tem `notes`, `responsible` (texto), `completed`, `progress`, `data` (jsonb).
- **events**: são compromissos (data/local/status planejado/realizado/cancelado). **Fora do escopo** desta onda.
- **operations_missions**: já possui workflow próprio (horizon/status/collaborators). **Não alterar**.

Conclusão: precisa migration; não há campos equivalentes a `priority`/`is_blocked`.

## Escopo

Aplicar prioridade + bloqueio a **posts** e **daily_items** apenas.

## Migration

Para cada uma das duas tabelas:

```sql
ALTER TABLE public.<t>
  ADD COLUMN priority text NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low','normal','high','urgent')),
  ADD COLUMN is_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN blocked_reason text NULL,
  ADD COLUMN next_action text NULL,
  ADD COLUMN unblock_expected_at date NULL,
  ADD CONSTRAINT <t>_blocked_reason_when_blocked
    CHECK (NOT is_blocked OR (blocked_reason IS NOT NULL AND length(btrim(blocked_reason)) > 0));
```

Sem trigger, sem mudanças de RLS, sem tocar em dados antigos.

## Código

### Novo módulo `src/lib/operational-priority.ts`
Utilitários puros: `normalizePriority`, `priorityLabel`, `priorityWeight`, `comparePriority`, `isUrgentPriority`, `isOperationallyBlocked`, `validateBlockedState`, `clearBlockedFields`, `comparePending` (combina atraso + prioridade + prazo).

### Novo módulo `src/components/operational/`
- `types.ts`
- `PrioritySelect.tsx` (Select shadcn com Baixa/Normal/Alta/Urgente + descrição)
- `PriorityBadge.tsx` (texto + ícone; oculto se `normal` salvo prop `showNormal`)
- `BlockedToggle.tsx` (Switch)
- `BlockedFields.tsx` (motivo obrigatório com `aria-describedby`; próxima ação; previsão)
- `BlockedBadge.tsx`
- `OperationalStatusSummary.tsx` (linha usada em cards)
- `index.ts`

### PostDialog
Novo `src/components/post-dialog/PostOperationalSection.tsx` posicionado após `PostResponsibilitiesSection`. Estado adicionado ao form existente (sem reducer). Validação de motivo local antes de salvar.

### DailyItemDialog
Adicionar mesma seção reutilizando componentes. Passar campos ao `createItem`/`updateItem` no `use-daily-items` (`data`? não — colunas próprias). Atualizar tipo `DailyItem` em `src/lib/daily.ts`.

### Cards / linhas
- `DailyItemCard`, `DailyListRow`: exibir `PriorityBadge` para high/urgent, `BlockedBadge` sempre que `is_blocked`. Atualizar comparadores memo.
- `ListRow` de posts: idem.

### Painel de Operações
- `OperationItem` (types): adicionar `priority`, `isBlocked`, `blockedReason`, `nextAction`, `unblockExpectedAt`.
- `postToItem` / `dailyToItem`: mapear.
- Nova função `comparePending` substitui `sortOperationItems` no bloco Pendências (urgente > atraso combinado).
- `OperationsItemRow`: exibir badges + motivo truncado + próxima ação.
- Novos filtros locais no bloco Pendências: Todas / Urgentes / Bloqueadas / Atrasadas.
- Contadores "X urgentes · X bloqueadas" no header do bloco. **Não** adicionar novo KPI principal.

### Tipos Supabase
Após aprovação da migration, `src/integrations/supabase/types.ts` é regenerado automaticamente; adaptar `Post` em `src/lib/posts.ts` e `DailyItem` em `src/lib/daily.ts`.

### Ajuda contextual
Novo tópico `operations-pending` em `help-content.ts` com quick start, FAQ e tutorial de 4 passos usando `data-help-id`: `operational-priority`, `operational-blocked-toggle`, `operational-blocked-fields`, `pending-filters`.

### SELECT explícitos
`use-posts` e `use-daily-items` usam `select("*")` hoje → novos campos vêm de graça. Não alterar.

## Fora do escopo (adiado)

- Rota `/pendencias` (o bloco do Painel + filtros locais atende por ora).
- Eventos e operations_missions.
- Histórico de bloqueio, `next_action_owner` relacional.
- Exportação CSV (não altera nesta onda).

## Regras confirmadas

- **Concluir** item bloqueado: limpa `is_blocked`, `blocked_reason`, `next_action`, `unblock_expected_at`. Implementado no cliente antes do update (evita trigger).
- **Reabrir**: não restaura bloqueio.
- **Desbloquear**: limpa campos sem modal.
- **Prioridade normal** não exibe badge nos cards.

## Testes

Novos em `src/lib/operational-priority.test.ts` (~15 casos) + atualizações em `operations-panel/utils.test.ts` cobrindo `comparePending`. Meta: manter 100% verde.

## Entregáveis

Migration + ~10 arquivos novos + ~10 edições. Sem regressão em Agenda, Eventos, RPG, Alertas.

## Próxima onda (recomendação a confirmar no relatório final)

Provável **D — Visão completa de Pendências (/pendencias)**, pois a base de dados fica pronta e a demanda natural será consolidar filtros pesados fora do dashboard.

---

Aprove para eu rodar a migration e implementar.
