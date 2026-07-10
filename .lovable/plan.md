## Objetivo
Configurar 10 tipos de "Alerta ZFORCE" (push em segundo plano), com preferências por usuário e sem duplicatas.

## 1. Nova tabela de preferências
`notification_preferences` (1 linha por usuário) com um booleano por tipo:
- `notify_chat_message` (padrão: on)
- `notify_task_assigned` (on)
- `notify_post_assigned` (on)
- `notify_post_upcoming` (on) — 30 min antes
- `notify_post_late` (on) — 15 min depois sem publicar
- `notify_event_upcoming` (on) — 1 h antes
- `notify_recording_upcoming` (on) — 1 h antes de gravação (podcast)
- `notify_daily_pending` (on) — item do dia pendente ao fim do dia
- `notify_review_submitted` (on) — só admins/revisores
- `notify_review_decided` (on) — aprovação/alteração

Criada automaticamente no primeiro acesso (upsert defensivo).

## 2. Nova UI em /Perfil
Bloco "Preferências de alerta" dentro da seção "Alerta ZFORCE" já existente, com um toggle por tipo, agrupados por tema (Chat • Conteúdo • Agenda • Revisão).

## 3. Gatilhos INSTANTÂNEOS (triggers do banco → pg_net → send-web-push)

| # | Evento | Condição | Destinatário |
|---|--------|----------|--------------|
| 1 | Chat: nova mensagem | `INSERT em messages` | todos os participantes da conversa exceto o remetente |
| 2 | Tarefa atribuída | `INSERT/UPDATE em rpg_missions` com `assigned_to` alterado | usuário atribuído |
| 3 | Post atribuído | `INSERT/UPDATE em posts` com `owner` mudando ou post criado com owner | usuário dono (por nome/email → resolver via profiles) |
| 9 | Enviado p/ revisão | `UPDATE posts` com `status → "Revisão"` | admins |
| 10 | Aprovado / alteração | `UPDATE posts` com `status → "Aprovado"` ou `"Alteração solicitada"` | dono do post |

Anti-duplicação: comparar OLD/NEW no trigger — só dispara se realmente mudou.

## 4. Gatilhos POR TEMPO (cron a cada 5 min → nova função `send-push-scheduled`)

| # | Evento | Janela | Destinatário |
|---|--------|--------|--------------|
| 4 | Post próximo do horário | 25–35 min antes do `date+time` | dono do post |
| 5 | Post atrasado | 10–20 min depois sem `status='Publicado'` | dono do post |
| 6 | Evento próximo | 55–65 min antes | todos os aprovados |
| 7 | Lembrete de gravação | 55–65 min antes de podcast com `recording_at` | responsável |
| 8 | Dia a Dia pendente | 20h–20h05 se `progress<100` | dono do item |

Anti-duplicação: novas colunas `push_upcoming_sent_at`, `push_late_sent_at`, etc. nas tabelas relevantes. A função só envia se coluna estiver NULL, depois marca timestamp.

## 5. Ajustes na função `send-web-push`
- Já aceita `onlyUserId` — reutilizar.
- Adicionar leitura de `notification_preferences` e filtrar por tipo (novo campo `prefKey` no body).
- Título fixo: **"Alerta ZFORCE"**. Body = mensagem do evento.

## 6. Cron
Um job `every 5 minutes` chamando `send-push-scheduled` (que processa todos os tipos temporais em uma varredura).

## Detalhes técnicos importantes

**Problema conhecido — `posts.owner` é texto, não user_id.** Para itens 3, 4, 5, 10 vou resolver o `owner` (nome/email) contra `profiles.display_name`/`profiles.email` na função de envio. Se não bater, o push é ignorado (sem erro).

**`rpg_missions` como "tarefa":** confirmar se é isso mesmo que o usuário considera "tarefa". Se houver outra entidade em mente, ajustar depois.

**Realtime não é usado** para push — usamos triggers do banco chamando `pg_net.http_post` diretamente para a edge function. É mais confiável (funciona offline no cliente).

**Volume:** com 10 tipos e preferências, cada envio faz 1 query em `notification_preferences` + 1 em `push_subscriptions`. Aceitável.

## Arquivos afetados
- migration: `notification_preferences` + colunas `push_*_sent_at` + triggers + cron
- edge function nova: `supabase/functions/send-push-scheduled/index.ts`
- edge function editada: `supabase/functions/send-web-push/index.ts` (respeitar preferências)
- UI: `src/pages/Profile.tsx` (bloco de preferências)
- hook novo: `src/hooks/use-notification-prefs.ts`

## Confirmações que preciso antes de codar
1. **"Tarefa" = `rpg_missions`?** (é a única tabela que tem "atribuição a usuário" — as outras opções seriam `daily_items` ou `posts`.)
2. **"Postagem próxima do horário" = 30 minutos antes?** (posso usar outro valor)
3. **"Postagem atrasada" = 15 minutos depois sem status "Publicado"?**
4. **"Evento próximo" e "gravação" = 1 hora antes?**
5. **"Item do Dia a Dia pendente" = alerta às 20h se não estiver 100%?**