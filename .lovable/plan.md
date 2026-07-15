
# Central de Operações ZFORCE + Dia a Dia com conclusão segura

O pedido tem 23 seções. Fazer tudo em uma tacada só gera uma entrega instável e difícil de revisar. Proponho dividir em **3 entregas encadeadas**, cada uma testável e reversível. Aqui detalho a **Entrega 1** por completo e resumo as próximas.

---

## Entrega 1 — Central de Operações + conclusão segura (foco desta rodada)

### 1. Nova página `/operacoes`
Rota protegida (usuário aprovado). Layout:
- Topo: contador (Ativas · Atrasadas · Minhas · Concluídas) + filtros + botão "Nova missão".
- Ajuda curta: *"Prazo indica quando a missão deve acontecer. Status indica como o trabalho está avançando."*
- 3 colunas de **prazo**: Curto / Médio / Longo (drag-and-drop no desktop + menu "Mover para" no mobile).
- Cada card mostra chips separados: `Prazo`, `Status`, `Prioridade` (cores distintas, texto junto).
- Aba/filtro "Concluídas" sempre visível, nunca escondida.

### 2. Nova tabela `operations_missions` (separada de `rpg_missions`)
Campos:
- Identificação: `title`, `description`, `category`
- Pessoas: `owner_id` (respons.), `collaborator_ids uuid[]`, `created_by`
- Organização: `horizon` (`short|medium|long`), `status` (`todo|in_progress|waiting|blocked|done|canceled`), `priority` (`low|normal|high|urgent`), `complexity` (`small|medium|large|strategic`), `estimated_effort_min`
- Prazo: `due_date`, `due_time`
- Checklist: `topics jsonb` (mesmo formato do RPG p/ reaproveitar componentes)
- Conclusão: `completed_at`, `completed_by`, `completion_note`, `previous_status`, `previous_horizon`
- Reabertura: `reopened_at`, `reopened_by`
- Auditoria: `created_at`, `updated_at`, `archived_at`

Tabela auxiliar `operations_mission_history` (id, mission_id, user_id, action, diff jsonb, at) alimentada por trigger.

RLS:
- SELECT: owner, colaboradores, criador, admin
- INSERT: qualquer aprovado (criador = auth.uid())
- UPDATE: owner, criador, admin. Colaborador só marca tópicos do checklist e comenta (via RPC dedicada).
- DELETE: apenas admin (o fluxo padrão é "concluir/cancelar", não deletar)

RPCs SECURITY DEFINER com `search_path`:
- `complete_operations_mission(id, note)` — valida permissão, salva `previous_status/horizon`, seta status=`done`, cancela lembretes, registra histórico.
- `reopen_operations_mission(id, new_status)` — restaura status e horizon anteriores.
- `move_operations_mission(id, new_horizon)` — atualiza horizon com histórico.

### 3. Conclusão segura
Ao clicar "Marcar como concluída":
1. Modal de confirmação com título/responsável/prazo/progresso.
2. Campo opcional de observação.
3. Se houver tópicos pendentes → alerta "Ainda há etapas pendentes" (permite concluir mesmo assim).
4. Após confirmar → RPC `complete_operations_mission`, toast **"Missão concluída. Disponível em Missões Concluídas."** com botão **Desfazer** (10s).
5. Ação "Reabrir missão" continua acessível nos detalhes.

Nunca exibir "removida/excluída". Sempre "arquivada como concluída".

### 4. Conclusão no Dia a Dia (`daily_items`)
Migration adiciona: `completed boolean default false`, `completed_at`, `completed_by`, `completion_note`.

UI na `DailyView`:
- Botão ✓ em cada card → RPC `complete_daily_item(id, note)`.
- Card concluído: chip "Concluído · <quem> · <quando>", opacidade reduzida, ainda legível, continua na data original.
- Filtros no topo: Todos / Pendentes / Concluídos / Atrasados / Hoje / Esta semana.
- Seção recolhível "Concluídos — N itens" (estado salvo em `localStorage`).
- Ordenação: atrasados → pendentes de hoje → outros pendentes → concluídos.
- Ação "Desfazer conclusão" no menu do card.
- Ao concluir, os lembretes/push agendados são invalidados (checagem no envio).

### 5. Cancelamento confiável de lembretes
Adiciona à `send-push-scheduled` uma checagem: antes de enviar qualquer push relacionado a `daily_items` ou `operations_missions`, verifica `completed = true` ou `status in ('done','canceled')` → pula e loga.

Não mexe no schema de notificações agora (Entrega 2).

### 6. Home
O `MissionsHomeBanner` atual (RPG) continua igual. Adiciona um novo banner leve **"Central de Operações"** mostrando: missões atrasadas + próximas 3 do usuário. Link "Ver todas" → `/operacoes`.

### 7. Menu / Nav
- Item "Central de Operações" na `Sidebar` e `MobileBottomNav`.
- `CommandPalette`: comando "Nova missão de operação".

### 8. Testes desta entrega
Build + typecheck + security scan. Casos manuais:
1. Criar/mover/editar missão.
2. Concluir como owner → aparece em Concluídas, Desfazer restaura.
3. Concluir sem permissão → RPC rejeita.
4. Concluir com checklist pendente → alerta + confirmação.
5. Reabrir → volta ao horizonte anterior.
6. Concluir item do Dia a Dia → não some, chip aparece, filtro esconde.
7. Push agendado de item concluído não é enviado.

### O que **fica de fora** desta entrega (vai para 2 e 3)
- Anexos com bucket privado.
- Refatoração de preferências de notificação (dedup, agrupamento, modos instantâneo/resumo/silencioso).
- Comentários em missão (thread).
- Métricas / relatórios de complexidade.
- Menções e recipient granular por evento.

---

## Entrega 2 — Notificações e comentários
- Comentários em missão (`operations_mission_comments`) + menções `@`.
- Preferências finas por evento (atribuição, prazo, menção, conclusão, reabertura).
- Deduplicação por `deduplication_key` + modos instantâneo/resumo/silencioso.
- Agrupamento "Missão atualizada com N alterações".

## Entrega 3 — Anexos e métricas
- Bucket privado `mission-attachments` com URLs assinadas, validação MIME/tamanho, limite por missão, aviso de proximidade do limite. Recomenda link do Drive para vídeos grandes.
- Métricas separadas (concluídas, no prazo, reabertas, canceladas, por complexidade). Só admin gera relatório de equipe.
- Sinalização de duplicatas na criação (mesmo título + owner + 60s).

---

## Detalhes técnicos (para revisão)

**Por que tabela nova e não estender `rpg_missions`:** o banner da home e o painel RPG dependem do formato atual (`status: open|done`, `topics jsonb`). Uma tabela separada evita regressão no RPG e mantém RLS simples. Nome `operations_missions` deixa claro o escopo.

**Reaproveitamento:** o componente de checklist do RPG pode ser extraído para `src/components/missions/ChecklistEditor.tsx` e usado por ambas.

**Migrations desta entrega:**
1. `create type operations_horizon`, `operations_status`, `operations_priority`, `operations_complexity`.
2. `create table public.operations_missions` + GRANTs (`authenticated`, `service_role`) + RLS + policies + trigger `updated_at` + trigger de histórico.
3. `create table public.operations_mission_history` + GRANTs + RLS (leitura pelos mesmos que veem a missão).
4. `alter table public.daily_items add column completed / completed_at / completed_by / completion_note`.
5. RPCs `complete_operations_mission`, `reopen_operations_mission`, `move_operations_mission`, `complete_daily_item`, `uncomplete_daily_item` — todas `SECURITY DEFINER`, `search_path=public`, validando `has_role`/ownership.

**Arquivos novos:**
- `src/pages/Operations.tsx`
- `src/components/operations/MissionCard.tsx`, `MissionDialog.tsx`, `MissionCompleteDialog.tsx`, `MissionColumn.tsx`, `MissionFilters.tsx`, `OperationsHomeBanner.tsx`
- `src/hooks/use-operations.ts`
- `src/components/missions/ChecklistEditor.tsx` (extraído)
- migration única com tudo acima

**Arquivos editados:**
- `src/App.tsx` (rota `/operacoes`)
- `src/components/Sidebar.tsx`, `MobileBottomNav.tsx`, `CommandPalette.tsx`
- `src/components/DailyView.tsx` + `src/hooks/use-daily-items.ts` (filtros, ordenação, seção recolhível, ação concluir/desfazer)
- `supabase/functions/send-push-scheduled/index.ts` (checar concluído antes de enviar)

**Nada é excluído do que existe hoje** (RPG, chat, alertas, automações, calendário, eventos, links, contatos, RPG, mobile).

---

Confirma essa divisão para eu começar pela Entrega 1?
