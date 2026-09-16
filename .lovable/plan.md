# Módulo Checklists

## Objetivo
Adicionar ao Agendas Force um módulo independente e integrado para organizar o trabalho em **Área > Categoria > Checklist > Tarefa**, preservando integralmente os módulos existentes.

## Experiência principal
- Nova entrada **Checklists** no menu, na busca rápida e em rota protegida.
- Página **Hoje** como visão inicial, com progresso geral, progresso por área, filtros rápidos e tarefas agrupadas por área e categoria.
- Página **Meu Checklist**, limitada às tarefas sob responsabilidade do usuário atual.
- Página de cada área com progresso, categorias recolhíveis, responsáveis, pendências, bloqueios e atrasos.
- Resumo diário com totais por status, atrasadas, delegadas e lista do que precisa de atenção.
- Layout adaptado a desktop, notebook, celular e, principalmente, tablet; mesma identidade visual, cores semânticas, cards compactos, badges e barras de progresso do app atual.

## Estrutura e gestão
- Criar as quatro áreas iniciais e todas as categorias fornecidas, preservando a ordem indicada.
- Toda a equipe aprovada poderá criar, editar, reordenar e arquivar áreas, categorias e checklists.
- **Arquivar** sempre preservará vínculos e histórico.
- **Excluir** ficará disponível para itens vazios; quando houver conteúdo vinculado, o fluxo exigirá mover esse conteúdo para outro destino ou arquivar, preservando ambas as opções sem perda acidental.
- Checklists funcionarão como agrupadores nomeados dentro das categorias; tarefas poderão ser adicionadas, editadas, ordenadas e arquivadas.

## Tarefas e fluxos
- Formulário completo com título, descrição opcional, área, categoria, checklist, responsável, apoios opcionais, data, múltiplos horários, prazo, prioridade, recorrência, status e observação opcional.
- Prioridades: Baixa, Normal, Alta e Urgente.
- Status: Não iniciado, Em andamento, Aguardando resposta, Delegado, Bloqueado e Concluído.
- Uma tarefa em **Aguardando resposta** só será atrasada depois do prazo.
- Conclusão será permitida sem observação e sem depender de qualquer ação externa.
- Bloqueio abrirá motivo, pergunta **“Precisa de ajuda?”** e seleção opcional de outro membro.
- **Transferir responsabilidade** exigirá novo responsável e motivo, com observação opcional e preservação do responsável anterior no histórico.
- Cada responsável poderá concluir ou atualizar suas próprias tarefas; toda a equipe poderá consultar o panorama compartilhado.

## Recorrência
- Suportar: Não repetir, Diariamente, Dias úteis, Semanalmente, Mensalmente e Personalizado.
- Cada repetição gerará uma ocorrência independente por data e horário, permitindo múltiplos horários no mesmo dia e histórico próprio.
- Gerar ocorrências de forma idempotente ao abrir/sincronizar o módulo, evitando duplicatas e sem depender de conferência manual.

## Histórico e integridade
- Registrar automaticamente criação, mudanças de responsável, prazo e status, pedido de ajuda, delegação, conclusão e reabertura.
- Guardar quem fez cada alteração, quando ocorreu e os valores anterior/novo necessários para auditoria.
- Usar regras de acesso no banco para limitar o módulo a membros aprovados e impedir falsificação de autoria/histórico.
- Manter as tabelas e checklists operacionais atuais intactos; o novo módulo será aditivo.

## Implementação técnica
- Criar tabelas próprias para áreas, categorias, checklists, tarefas, apoios, horários/recorrência e histórico, com índices, timestamps, validações, permissões explícitas e regras de acesso.
- Criar funções seguras para transferir responsabilidade, alterar status/bloqueio/ajuda, registrar histórico e materializar ocorrências recorrentes.
- Implementar tipos e utilitários puros para atraso, progresso, agrupamento, filtros, recorrência e resumos; cobrir as regras críticas com testes.
- Criar hooks com carregamento, ações e atualização em tempo real.
- Dividir a interface em componentes focados: cabeçalho/navegação, filtros, progresso, grupos de área/categoria, cartão de tarefa, editor de tarefa, gestão da estrutura, bloqueio/ajuda, transferência e histórico.
- Adicionar rotas `/checklists`, `/checklists/meu` e `/checklists/area/:areaId`, todas protegidas.

## Validação
- Validar criação e edição de estrutura e tarefas; conclusão sem observação; bloqueio e ajuda; transferência; reabertura; histórico; filtros; atraso; recorrência com múltiplos horários; e proteção contra exclusão destrutiva.
- Verificar visualmente em desktop, tablet e celular, incluindo expansão de categorias, formulários, textos longos e estados vazios.
- Confirmar testes e versão de revisão sem erros, sem publicar.
