
# Onda 2 — Refatoração cirúrgica e redução de re-renders

Objetivo: quebrar monólitos, reduzir renders, organizar a home e limpar wrappers redundantes — sem tocar em regras de negócio, schema, status, permissões, paginação de `use-posts`, Kanban ou Edge Functions.

## Escopo confirmado (ordem de execução)

### 1. Baseline de medição
- Registrar tamanho dos chunks (`bun run build`) antes.
- Instrumentação temporária com `console.count("render:<comp>")` no PostDialog raiz e DailyItemCard para contagem de renders (removida antes do commit final).
- Registrar tempos com `performance.now()` na montagem do PostDialog e DailyView.

### 2. PostDialog (1.166 → alvo ~250 linhas no shell)
Extrair para `src/components/post-dialog/`:
- `PostDialogHeader.tsx`
- `PostBasicInfoSection.tsx` (título, tipo, campanha)
- `PostSchedulingSection.tsx` (data, hora, atalhos)
- `PostStatusSection.tsx` (StatusSelector + concluído)
- `PostContentSection.tsx` (caption, notes, cover)
- `PostPlatformsSection.tsx`
- `PostResponsibilitiesSection.tsx` (owner, aniversariantes)
- `PostDriveLinksSection.tsx`
- `PostPodcastSection.tsx`
- `PostNotificationsSection.tsx`
- `PostDialogFooter.tsx` (salvar, excluir, histórico)
- `use-post-form.ts` — hook único que consolida estado do formulário (tipos estritos, sem `any`), com `onChange` estável e reducer opcional.

Regras:
- Um único `handleSave` no shell (`PostDialog.tsx`).
- Sem inserts parciais.
- Sem alterar shape enviado ao backend.
- `React.memo` em cada section; handlers com `useCallback`; derivados com `useMemo`.
- Acessibilidade preservada (labels, aria, foco).

### 3. DailyView (794 → alvo ~200 no shell)
Extrair para `src/components/daily/`:
- `DailyHeader.tsx`, `DailyToolbar.tsx`, `DailyFilters.tsx`
- `DailySummary.tsx`, `DailySection.tsx`
- `DailyPendingList.tsx`, `DailyCompletedList.tsx`
- `DailyItemCard.tsx` (memo com comparador raso por `id`, `updated_at`, `completed`, `status`, `date`, `responsible`, `progress`)
- `DailyEmptyState.tsx`, `DailyMobileActions.tsx`

Preservar: filtros, conclusão/reabertura, histórico, integração com DailyItemDialog, blocos RPG.

### 4. Memoização CalendarView / WeekView / ListView
- Extrair `PostChip`/`PostRow` como componentes memoizados.
- Comparador raso restrito a campos visuais.
- `useCallback` para `onSelectPost`, `onCreateForDate`.
- Listas ordenadas via `useMemo` estável.

### 5. TodayPanel
- `TodayCommandCenter` continua base.
- Novo `src/components/home/TodayPanel.tsx` orquestra:
  - `TodayCommandCenter` (principal)
  - `OverdueCheckIn` (condicional)
  - `MissionsHomeBanner` (colapsável, secundário)
  - `OnboardingTip` (condicional)
- Migrar conteúdo exclusivo do `TodaySummary` para o command center e remover `TodaySummary` apenas se não houver mais consumidores. Se houver, manter como fallback.

### 6. CSS — preparação segura
- Mapear `src/index.css` em blocos (tokens, animações, utilities, overrides, globais, print).
- Extrair só o que é isolado:
  - `src/styles/animations.css`
  - `src/styles/print.css`
- Manter tokens em `index.css`. Ordem de import preservada em `main.tsx`/`index.css`.

### 7. Sidebar wrapper
- `src/components/Sidebar.tsx` é re-export puro, único consumidor é `src/pages/Index.tsx`.
- Substituir import por `LayoutSidebar` e remover wrapper.

### 8. Verificação
- `bun run test` (18/18 devem passar).
- Build + typecheck.
- Playwright smoke: abrir PostDialog, editar campo, salvar; abrir DailyView, concluir/reabrir item; alternar Calendário/Semana/Lista.
- Reexecutar medição de bundle e comparar.

## Fora de escopo (adiado)
- Kanban, consolidação de Edge Functions, paginação de `use-posts`, migração completa do `index.css`, mudanças em status editoriais/schema/permissões.

## Riscos e mitigação
- **PostDialog** é o componente mais crítico; refatoração incremental section por section, rodando build após cada extração.
- **DailyView** idem.
- Se algum comparador de memo causar bug visual, revertê-lo isoladamente sem desfazer a extração.

## Entregável final
Relatório com: arquivos alterados, componentes extraídos, redução de linhas, delta de bundle, delta de renders medido, regressões encontradas, pontos adiados.
