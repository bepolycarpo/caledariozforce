## O que muda

Hoje "roteiro" é um subtipo dentro de **Dia a Dia** (`daily_items` com `kind='script'`) e é escolhido no PostDialog via `ScriptPicker`. Vou substituir isso por uma **categoria própria "Roteiros"**, com página dedicada, cabeçalho igual às outras visões (Mês, Semana, Contatos, etc.) e um fluxo novo: **cole o link do Google Docs → o texto do documento é lido e salvo/exibido dentro do site**.

## 1. Backend (Lovable Cloud)

Nova tabela `public.scripts`:
- `id`, `title`, `drive_url` (link colado), `doc_id` (extraído da URL), `content` (texto importado), `content_html` (opcional), `imported_at`, `import_status` ('pending'|'ok'|'error'), `import_error`, `tags text[]`, `created_by`, `created_at`, `updated_at`.
- RLS: qualquer usuário aprovado pode ler; criador (ou admin) edita/apaga.
- GRANTs para `authenticated` e `service_role`.
- Trigger `update_updated_at_column`.

Edge Function `import-google-doc`:
- Recebe `{ url }`, extrai o ID do Docs, faz `GET https://docs.google.com/document/d/<id>/export?format=txt` (e `?format=html` para preview formatado).
- Só funciona com Docs **públicos ou com link "qualquer pessoa com link"** — o retorno explica isso ao usuário quando o Google responde 401/403.
- Retorna `{ title?, content, content_html }`. O front chama isso ao colar o link e ao clicar em "Re-importar".

Remoção do modelo antigo (feito em migração separada, sem perder dados):
- `posts.script_id` deixa de referenciar `daily_items`; mantenho a coluna renomeada como `script_id` apontando para `scripts.id` (FK nova, `ON DELETE SET NULL`).
- `daily_items` deixa de aceitar `kind='script'` na UI; registros existentes ficam intocados (não removo dados), mas o dropdown de "novo item" no Dia a Dia perde a opção "Roteiro".

## 2. Frontend

Nova rota **`/roteiros`** e nova opção no `ViewSelector` ("Roteiros", ícone `FileText`) já ordenada alfabeticamente com as demais. Também entra na sidebar/mobile nav no mesmo nível de Mês/Semana.

Novos arquivos:
- `src/lib/scripts.ts` — tipos, helpers `extractDocId(url)`, chamada da edge function.
- `src/hooks/use-scripts.ts` — CRUD + Realtime (mesma cara de `use-daily-items`).
- `src/pages/Scripts.tsx` — lista + busca + botão "Novo roteiro".
- `src/components/scripts/ScriptDialog.tsx` — formulário: título, campo de link do Docs (com botão "Importar"), preview do conteúdo importado, botão "Re-importar", tags.
- `src/components/scripts/ScriptCard.tsx` e `ScriptViewer.tsx` — visualização do texto importado (render do HTML sanitizado; fallback pro `content` em texto).

PostDialog:
- `ScriptPicker` passa a consultar `scripts` (não mais `daily_items`), mostra título + trecho, e "Copiar para legenda" usa `scripts.content`.

Dia a Dia:
- Remover `kind='script'` do menu de criação, do filtro e das telas de edição (`DailyItemDialog`, `daily-print`, `daily-calendar-sync`, `daily-view-utils`). Registros antigos com esse kind deixam de aparecer nas abas de Dia a Dia.

## 3. Fluxo do usuário

1. Vai na aba **Roteiros** → "Novo roteiro".
2. Cola o link do Docs → clica **Importar** → edge function baixa o texto → preview aparece na hora.
3. Salva. O roteiro fica disponível para todos e pode ser vinculado a uma postagem no PostDialog como antes.
4. Botão **Re-importar** atualiza o conteúdo caso o Docs seja editado.

## Limitações que vou avisar na UI

- O Docs precisa estar com **compartilhamento "qualquer pessoa com o link"** — senão o Google bloqueia a leitura pública e o import falha com mensagem clara.
- Imagens embutidas no Docs não são copiadas; só o texto (e formatação básica no HTML).

## Detalhes técnicos

- `extractDocId`: regex sobre `/document/d/<id>` cobrindo variações (`/edit`, `/view`, `?usp=…`).
- Sanitização do HTML importado com `DOMPurify` no cliente antes de renderizar.
- Migração feita via `supabase--migration` (aprovação do usuário) em duas etapas: criar `scripts` + FK nova; depois deploy da edge function.
- Testes: unit em `extractDocId` e integração leve no fluxo de importar/salvar mockando a edge function.
