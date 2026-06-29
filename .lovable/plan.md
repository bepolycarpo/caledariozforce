# Plano de melhorias — Calendários e ZForces

Vou implementar todos os 12 itens. Como é bastante coisa, segue como vou agrupar e o que cada um envolve. Se quiser cortar algum, me diga antes de aprovar.

## 1. Banco de dados (1 migração)
- Nova coluna `posts.cover_url` (texto) para imagem/referência anexada.
- Nova tabela `post_history` (`post_id`, `action` insert/update/delete, `changed_by`, `diff` jsonb, `created_at`) com RLS público (mesmo padrão da `posts`).
- Triggers em `posts` que gravam automaticamente em `post_history` a cada INSERT/UPDATE/DELETE.
- Habilitar Realtime em `post_history`.
- Bucket público de Storage `post-covers` para upload de imagens.

## 2. Backend / Edge function
- `sync-google-calendar`: quando houver `time`, criar evento com **duração padrão de 30 min** (`dateTime` início + fim), em vez de evento pontual.

## 3. Frontend — funcionalidades

**Drag & drop no calendário**
- Arrastar uma postagem para outra célula do dia muda a `date` (atualiza no banco → realtime → Google Calendar).

**Visualização semanal**
- Toggle Calendário / **Semana** / Lista. Grade de 7 colunas × horas, mostrando hora real da postagem.

**Cores por status / tipo**
- Toggle "Colorir por: Tipo | Status" na sidebar, afetando calendário mensal e semanal.

**Lembretes locais**
- A cada minuto checa postagens agendadas; X horas antes (config padrão = 1h, ajustável na sidebar) toca som + toast "Lembrete: <título> em Xh". Marca lembrete como já disparado no `localStorage` para não repetir.

**Histórico por postagem**
- Aba "Histórico" dentro do `PostDialog`, listando timeline (`changed_by`, ação, data, principais campos alterados).

**Upload de imagem/referência**
- Campo no `PostDialog` para enviar imagem para o bucket `post-covers`, exibida como capa na lista e como miniatura no card do calendário.

**Exportar mês CSV/PDF**
- Botões "Exportar CSV" e "Exportar PDF" no header. CSV gerado client-side; PDF via `window.print()` com folha de estilo dedicada.

**Presence "X pessoas online agora"**
- `supabase.channel('presence-planner', { presence })`; cada cliente envia um nickname (usa o último "Finalizado por" salvo em localStorage; fallback "Visitante"). Mostra contagem + avatares de iniciais na sidebar.

**Modo escuro**
- Paleta `.dark` em `index.css` (roxo escuro/profundo), botão sol/lua no header, preferência salva em localStorage.

**Acessibilidade**
- `aria-label` em todos os botões só de ícone (calendário, nav, fechar, exportar, tema).
- `focus-visible:ring-2 ring-primary` consistente.
- `<main>` único.

**PWA**
- `public/manifest.webmanifest` com nome "Calendários e ZForces", `display: standalone`, theme color roxo escuro.
- Ícone 512×512 gerado (roxo + ícone calendário).
- Tags no `index.html` (manifest, theme-color, apple-touch-icon). Sem service worker (não foi pedido offline) — fica instalável "Adicionar à tela inicial".

## 4. Itens fora do escopo (para sua ciência)
- Não vou adicionar service worker / offline (só instalabilidade).
- Lembretes funcionam apenas com o app aberto (sem push nativo).
- Histórico de alterações criadas **antes** desta atualização não existirá — começa a partir de agora.

## Detalhes técnicos
- Arrastar: HTML5 drag/drop nativo (sem libs novas).
- PDF: print stylesheet — sem dependência nova.
- CSV: gerado em JS puro.
- Sem novas libs npm.

Posso seguir?
