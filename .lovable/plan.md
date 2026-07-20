# Onda — Central de Ideias Editoriais

A spec é grande (38 seções). Para não travar tudo num único PR gigante nem quebrar Index/Realtime/PostDialog, proponho **4 fases entregáveis** — cada uma passa build e testes antes da próxima.

Antes de começar preciso de 3 confirmações rápidas — os defaults abaixo são o que vou assumir se você só responder "pode ir".

## Decisões (defaults propostos)

1. **Escopo do MVP (Fase 1+2)** entrega o essencial: captura rápida, Caixa de entrada, Biblioteca, filtros/busca, preview, edição, conversão em postagem, vínculo bidirecional, realtime, help. **Fase 3+4** entregam pipeline, admin de taxonomia, sync automático de status, detecção de duplicidade e cobertura completa de testes.
2. **Tags v1**: `text[]` na própria tabela `content_ideas` (spec seção 4). Sem tabela de tags reutilizável.
3. **Ideias privadas**: `visibility='private'` só o autor lê/edita. `visibility='team'` todos os aprovados leem; edita autor + atribuído + admin.

## Arquitetura (resumo técnico)

**Nova view**: `IdeasView` em `src/components/ideas/`, lazy-loaded no `Index.tsx`, adicionada ao `ViewSelector` como `"ideas"`. Não mexe em Mês/Semana/Lista/Agenda, só entra no switch de `renderMainView`.

**3 tabelas novas** (`public`):
- `content_lines` — linhas editoriais (Bom Dia, ZNEWS, CDD, ZFace, EXP N, Podcast, Institucional, Outros).
- `idea_subcategories` — recortes por linha (unique `content_line_id + slug`).
- `content_ideas` — ideia livre (título, body, linha, subcategoria, status, priority, visibility, tags[], hook, approach, audience, suggested_format, suggested_platforms[], suggested_date, source_url, reference_notes, is_pinned, converted_post_id, converted_at, archived_at, discarded_at).

Todas com trigger `updated_at`, índices nos campos de filtro, RLS + GRANTs conforme regras do projeto.

**RPCs SECURITY DEFINER**:
- `create_content_idea(...)` — força `created_by = auth.uid()`, valida aprovado, opcionalmente linha/subcategoria.
- `convert_idea_to_post(idea_id, post_payload jsonb)` — transacional: cria post, vincula, seta status `planned`, registra atividade. Bloqueia reconversão.
- `sync_idea_from_post()` — trigger em `posts`: quando post vinculado finaliza → ideia vira `produced`; quando deletado → volta a `ready` e limpa vínculo.
- Validações de status (planned/produced só com `converted_post_id`) via CHECK/trigger.

**Hooks**:
- `useContentIdeas` — lista com filtros/busca, realtime filtrado por visibility, CRUD.
- `useIdeaTaxonomy` — linhas e subcategorias ativas, com hooks admin condicionais.

**Componentes**:
- `IdeasView` (shell + 3 modos: Inbox, Biblioteca, Pipeline).
- `IdeaCard`, `IdeaQuickCapture`, `IdeaFilters`, `IdeaPreviewDialog`, `IdeaDialog`, `IdeaConvertHandler` (integra com `PostDialog`).
- Card no estilo Notion (fundo neutro, borda discreta, sem gradiente).

**Integração PostDialog**: passo pelo Index um novo estado `convertingIdea` que abre o `PostDialog` já pré-preenchido; ao salvar, chama a RPC de conversão em vez do insert normal. Sem refactor grande do dialog.

**Help**: novo tópico `central-de-ideias` em `help-content.ts`, tutorial curto, empty states.

## Fases

### Fase 1 — Backend (uma migration)
Tabelas + índices + RLS + GRANTs + seeds das 8 linhas + RPC `create_content_idea` + RPC `convert_idea_to_post` + trigger de sync + trigger `updated_at`. Após aprovação da migration, os types são regenerados.

### Fase 2 — MVP frontend
`useContentIdeas`, `useIdeaTaxonomy`, `IdeasView` com modos **Caixa de entrada** e **Biblioteca**, `IdeaQuickCapture`, `IdeaCard`, `IdeaPreviewDialog`, `IdeaDialog`, filtros por linha/status/prioridade, busca deferida, ideias fixadas, realtime, adicionar `"ideas"` ao `ViewSelector`/`Index`, help básico.

### Fase 3 — Conversão + calendário + pipeline
Fluxo "Converter em postagem" (abre PostDialog pré-preenchido → RPC transacional → vincula), badge "Planejada para X" no preview, ações "Ver postagem" / "Ver no calendário" (navega e abre preview do post), modo **Pipeline** por status, admin da taxonomia (CRUD de linhas/subcategorias visível só a admins).

### Fase 4 — Polimento
Detecção de duplicidade textual simples, contadores reais clicáveis, agrupamento/ordenação avançados, mobile (Sheet para filtros, Drawer para preview), testes unitários (validação de status, normalização de tags, filtros puros) + testes de integração (captura rápida, clique abre preview não edita, cancelar conversão não altera ideia), tutorial completo.

## Fora de escopo (spec seção 35)
Sem IA, sem XP/quests por ideia, sem votação/ranking, sem rich text, sem drag-and-drop novo, sem refactor do Index, sem calendário próprio de ideias, sem comentários (fica como evolução se `operational_comments` não puder ser reusado com segurança).

## Riscos
- `posts.created_by` já existe (Onda 7.1), mas o vínculo reverso `converted_post_id → posts` obriga cuidado com DELETE de post: uso `ON DELETE SET NULL` + trigger que devolve ideia a `ready`.
- Realtime de ideias privadas: filtro por `user_id=eq.{uid}` no canal `private` + canal separado `team` só pra `visibility=team`. RLS garante que mesmo se vazar payload, o SELECT falha.

---

**Confirma para eu começar pela Fase 1 (migration)?** Se quiser mudar algo (ex.: já entregar Pipeline no MVP, ou pular admin de taxonomia agora), me diz antes.
