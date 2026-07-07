# Dia a Dia ZForce — nova aba com checklists

## O que vai ser construído

Uma nova aba **"Dia a Dia ZForce"** na barra de visualizações, ao lado de Mês, Semana, Eventos etc. Dentro dela, um único fluxo para criar e gerenciar **três tipos de item**:

1. **Produção de Vídeo** — reproduz o checklist do papel à risca
2. **Roteiro** — para escrever roteiros e planejar a fala
3. **Dia de Gravação** — planejamento de tudo que será gravado num dia

Todos os itens ficam listados numa mesma tela, filtráveis por tipo, data ou responsável, com busca e ordenação.

## 1. Checklist de Produção de Vídeo (fiel ao papel)

Estrutura idêntica à foto enviada:

**Informações do projeto**
- Nome do vídeo · Utilização · Data · Responsável

**Equipamentos** (5 colunas)
- Câmeras: Câmera Principal · Câmera Secundária
- Áudio: Microfone
- Estabilização: Tripé · Cabeça · Joelho
- Iluminação: Luz LED · Softbox
- Energia: Baterias carregadas · Powerbank · Espaço disponível para gravação

Cada item = checkbox + campo pequeno de detalhe opcional (para anotar modelo/quantidade, ex.: "iPhone Pro Max", "2 extensores", "T4S"). Isso reproduz as anotações à mão da foto.

**Configuração de gravação**
- Bateria conferida · Cartão inserido · Resolução configurada · Áudio testado · Enquadramento conferido

**Finalização**
- Todas as cenas gravadas · Áudios conferidos · Arquivos salvos

**Observações** (texto livre, ex.: "Salvo na pasta Drive 'Bom Dia Minecraft' em vídeos brutos")

Barra de progresso mostrando % de itens marcados.

## 2. Checklist de Roteiro

- Título · Data · Responsável
- Editor de texto grande (multi-linha) para escrever o roteiro/fala
- Sub-checklist opcional: Introdução escrita · Corpo escrito · CTA · Revisado · Cronometrado
- Duração estimada (min)
- Observações

## 3. Checklist de Dia de Gravação

- Título (ex.: "Gravações 21/06") · Data · Responsável
- **Lista de vídeos a gravar** (repetidor: adicionar/remover linhas)
  - Cada linha: nome do vídeo · duração estimada · concluído (checkbox)
- Local
- Horário de início / fim
- Observações

## Estrutura visual da aba

```text
┌─────────────────────────────────────────────────────┐
│ Dia a Dia ZForce               [ + Novo checklist ▼]│
│                                                     │
│ [Buscar…]  [Tipo ▾] [Data ▾]  [Responsável ▾]      │
│                                                     │
│ ── PRODUÇÃO DE VÍDEO ──────────────────────────────  │
│  📹 Bom Dia Minecraft    20/06/26 · Aly  · 12/14 ✓ │
│  📹 Reels Novo Curso     18/06/26 · João · 8/14    │
│                                                     │
│ ── ROTEIRO ────────────────────────────────────────  │
│  📝 Roteiro Live Junho   22/06/26 · Aly  · 3/5     │
│                                                     │
│ ── DIA DE GRAVAÇÃO ────────────────────────────────  │
│  🎬 Bloco de sábado      21/06/26 · João · 2/4 vid │
└─────────────────────────────────────────────────────┘
```

Ao clicar num item, abre um diálogo lateral/modal com o formulário completo daquele tipo.

## Detalhes técnicos

### Banco de dados
Uma tabela única `daily_items` no Lovable Cloud:

- Campos comuns: `kind` ('production' | 'script' | 'recording_day'), `title`, `date`, `responsible`, `notes`, `owner_id`, `created_at`, `updated_at`
- Campo `data jsonb` guarda os campos específicos de cada tipo (checkboxes, detalhes, lista de vídeos, texto do roteiro). Isso mantém o schema simples e flexível para eu adicionar novos itens no futuro sem migration.
- Campo derivado `progress` (0–100) para mostrar % concluído na lista.
- RLS: usuários autenticados podem ler/criar/editar/excluir (mesmo padrão de `posts`).
- Realtime habilitado (para colaboração ao vivo, igual às postagens).

### Arquivos

**Novos:**
- `src/lib/daily.ts` — tipos, esquema dos 3 kinds, defaults, cálculo de progresso
- `src/hooks/use-daily-items.ts` — CRUD + realtime + assinatura
- `src/components/DailyView.tsx` — aba principal (lista agrupada por tipo + filtros)
- `src/components/DailyItemDialog.tsx` — diálogo com formulários dos 3 tipos
- `src/components/daily/ProductionForm.tsx` — formulário do checklist de produção
- `src/components/daily/ScriptForm.tsx` — formulário de roteiro
- `src/components/daily/RecordingDayForm.tsx` — formulário de dia de gravação

**Alterados:**
- `src/components/ViewSelector.tsx` — adiciona a tab "Dia a Dia ZForce" (ícone ClipboardList)
- `src/pages/Index.tsx` — renderiza `DailyView` quando `view === 'daily'`
- `src/components/CommandPalette.tsx` — adiciona atalho para pular pra aba
- `supabase/migrations/…sql` — cria tabela, RLS, grants, realtime

### O que fica de fora nesta primeira entrega
- Exportar checklist como PDF (dá pra adicionar depois, se pedir)
- Anexar arquivos/imagens ao checklist (nada na foto sugere isso)
- Assinaturas ou approval flow
- Integração com as postagens/eventos existentes (pode vir numa segunda fase se fizer sentido)

## Ordem de implementação

1. Migration da tabela `daily_items` (aguarda sua aprovação)
2. `lib/daily.ts` + hook `use-daily-items.ts`
3. `DailyView` com lista, filtros e agrupamento
4. Formulário do tipo **Produção de Vídeo** (o mais crítico — fiel ao papel)
5. Formulário de **Roteiro**
6. Formulário de **Dia de Gravação**
7. Integração no `ViewSelector`, `Index` e `CommandPalette`
