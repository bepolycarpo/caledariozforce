
# Ecossistema Operacional ZFORCE — Plano

Escopo grande com risco alto de quebra. Antes de implementar preciso do seu OK explícito, especialmente no ponto 1 (migração destrutiva de dados) e no ponto 3 (parte da infraestrutura já existe e não deve ser duplicada).

## 1. Workflow de conteúdo — 10 novos status

Migração dos 7 status atuais (`Ideia`, `Roteiro`, `Produção`, `Editando`, `Edição finalizada`, `Agendado`, `Publicado`) para os 10 novos.

Mapeamento proposto (irreversível sem backup):

```text
Ideia               → para_comecar
Roteiro             → para_comecar
Produção            → para_gravar
Editando            → para_editar
Edição finalizada   → para_revisar
Agendado            → programado
Publicado           → finalizado
```

Sem correspondentes atuais: `para_reparar`, `criando_arte`, `editado`, `separado` — ficam disponíveis só para novos posts.

Impactos (todos precisam ser atualizados no mesmo PR):
- `src/lib/posts.ts` (POST_STATUSES, tokens de cor)
- `src/index.css` (10 tokens `--status-*` neon)
- `StatusChip`, `FilterChips`, `WeekView`, `ListView`, `CalendarView`
- Filtros em `use-post-filtering.ts` e testes
- Edge functions que citam status literal: `send-post-reminders`, `send-daily-summary`, `sync-google-calendar`, `trg_push_post_events` (trigger cita `Revisão`, `Aprovado`, `Alteração solicitada` — já são inconsistentes com o schema atual, vou manter)
- Templates de e-mail que exibem status
- Automações em `automations.ts`

**Confirme antes que posso reescrever o campo `status` de todos os posts existentes.**

## 2. Central de Operações — 3 colunas por horizonte

A tabela `operations_missions` já existe com `horizon` (`curto`/`medio`/`longo`) e `complexity`. A página `Operations.tsx` já usa essa estrutura.

Ação: reformular o layout de `src/pages/Operations.tsx` para grid 3 colunas no desktop e Tabs no mobile (usando `use-mobile`), com cards mostrando título, responsável (join com `profiles`), complexidade e status. Nada de nova tabela.

## 3. RPG + HUD de combate + XP automático

Já existem: `rpg_character_sheets` (41 colunas, inclui XP/nível), `rpg_missions`, `rpg_dice_rolls`, `MissionsPanel`, `CharacterSheetDialog`, `DiceRoller`.

Ações:
- Novo componente `CombatHUD` fixo no topo do layout autenticado, lendo da ficha do usuário logado (HP, Energia, Nível, XP). Se colunas faltarem na ficha, adiciono via migration mínima.
- Regra de XP automática:
  - Trigger `AFTER UPDATE` em `posts`: quando `status` muda para `finalizado`, +10 XP na ficha do `updated_by`.
  - Trigger `AFTER UPDATE` em `operations_missions`: quando `status` vira `done`, mapear `complexity` → XP (pequena 10 / média 50 / grande 100 / estratégica 250) e somar na ficha do `completed_by`.
  - Recalcular `level` a partir do XP total (fórmula simples: `floor(sqrt(xp/100)) + 1`).
- Aba RPG dentro da `DailyView` já existente — não substituir, adicionar Tabs "Workflow" / "RPG".

## 4. UI / estética

- Tokens neon adicionados ao `index.css` (roxo `#8B5CF6` já é próximo do `--primary` atual — vou verificar antes de sobrescrever).
- Animações usando as classes já disponíveis (`animate-fade-in`, `hover-scale`).
- **Não** vou trocar a fonte global nem o layout do app — só aplico nos componentes novos, para não afetar Calendário/Eventos/Chat.

## O que NÃO vou fazer

- Não substituo `Index.tsx` inteiro pelo snippet que você mandou antes.
- Não removo `Sidebar`, `MobileBottomNav`, `AppHeader`, Calendário, Eventos, Chat, e-mails.
- Não duplico `operations_missions` nem `rpg_character_sheets`.

## Ordem de execução (após aprovação)

1. Migration única: novos valores de status + UPDATE dos posts + colunas HP/Energia na ficha (se faltarem) + triggers de XP + GRANTs.
2. Refactor de `posts.ts` + tokens CSS + componentes que citam status.
3. `CombatHUD` + integração no layout.
4. Refactor de `Operations.tsx` para 3 colunas / Tabs mobile.
5. Tabs Workflow/RPG na `DailyView`.
6. Verificar build e rodar testes de `use-post-filtering`.

## Perguntas bloqueantes

1. Posso rodar o UPDATE destrutivo nos posts existentes com o mapeamento acima? Se não, quer que eu faça backup em uma tabela `posts_status_backup` antes?
2. A ficha RPG do usuário logado já tem HP e Energia definidos? Se não, tudo bem eu adicionar `hp int default 100` e `energy int default 100`?
3. Confirma a fórmula de nível `floor(sqrt(xp/100)) + 1`, ou prefere tabelas fixas de threshold?
