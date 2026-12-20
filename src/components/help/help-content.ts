/**
 * Conteúdo centralizado da ajuda contextual (Onda 6.0).
 *
 * Cada tópico é versionado. Aumente `version` apenas quando o tutorial
 * mudar de forma significativa — pequenos ajustes de texto não contam.
 */

import type { HelpTopic } from "./types";

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "agenda",
    title: "Ajuda — Agenda",
    description: "Organize e acompanhe conteúdos, compromissos e atividades por data.",
    quickStart: [
      "Escolha a visualização desejada (calendário, semana ou lista).",
      "Use os filtros da lateral para encontrar itens.",
      "Clique em um item para abrir os detalhes.",
      "Use Novo para criar um registro.",
    ],
    tutorialSteps: [
      {
        id: "welcome",
        title: "Bem-vindo à Agenda",
        description: "Aqui você acompanha todas as postagens, eventos e produções em um só lugar.",
      },
      {
        id: "view-selector",
        title: "Alterne a visualização",
        description: "Use os botões para trocar entre calendário, semana, lista, eventos e outros modos.",
        target: "agenda-view-selector",
        placement: "bottom",
        optional: true,
      },
      {
        id: "today",
        title: "Central do dia",
        description: "Aqui aparecem as pendências de hoje, atrasados e itens aguardando revisão.",
        target: "agenda-today-center",
        placement: "top",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Como filtrar por tipo ou status?",
        answer: "Use os filtros na lateral (desktop) ou abra o menu no mobile para ajustar tipo, status e conclusão.",
      },
      {
        question: "Posso buscar rapidamente por uma postagem?",
        answer: "Sim. Use Ctrl+K (ou o ícone de busca) para abrir a busca global.",
      },
    ],
    version: 1,
  },
  {
    id: "daily-view",
    title: "Ajuda — Dia a Dia",
    description: "Acompanhe e conclua as atividades operacionais de cada dia.",
    quickStart: [
      "Escolha entre Produções ou RPG ZFORCE.",
      "Use os filtros para encontrar uma atividade.",
      "Clique em uma atividade para abrir os detalhes.",
      "Marque como concluída ao finalizar.",
    ],
    tutorialSteps: [
      {
        id: "welcome",
        title: "Bem-vindo ao Dia a Dia",
        description: "Este é o centro operacional do dia — produções, roteiros e planejamento de gravação.",
      },
      {
        id: "new-item",
        title: "Criar nova atividade",
        description: "Use o botão Novo para adicionar uma produção, roteiro ou dia de gravação.",
        target: "daily-new-button",
        placement: "left",
        optional: true,
      },
      {
        id: "filters",
        title: "Filtros e busca",
        description: "Use os filtros para reduzir a lista por tipo, status, responsável ou data.",
        target: "daily-filters",
        placement: "bottom",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Concluir remove o item da lista?",
        answer: "Não. O item permanece como registro. Você pode ocultar concluídos pelo filtro ou reabrir com Desfazer.",
      },
      {
        question: "Posso duplicar uma atividade?",
        answer: "Sim, pelo menu de cada card você encontra a opção Duplicar.",
      },
    ],
    version: 1,
  },
  {
    id: "alerts",
    title: "Ajuda — Central de Alertas",
    description: "Acompanhe avisos automáticos e manuais que precisam de atenção.",
    quickStart: [
      "Confira os alertas ativos.",
      "Abra um alerta para entender sua origem.",
      "Execute a ação recomendada.",
      "Consulte o histórico quando necessário.",
    ],
    faq: [
      {
        question: "Quem recebe os alertas automáticos?",
        answer: "Depende de cada automação. Verifique a aba Automações para ver os destinatários configurados.",
      },
    ],
    version: 1,
  },
  {
    id: "events",
    title: "Ajuda — Eventos",
    description: "Planeje e acompanhe eventos, coberturas e suas informações operacionais.",
    quickStart: [
      "Veja os KPIs para localizar próximos eventos ou os de hoje.",
      "Filtre por período usando os cartões superiores.",
      "Clique em um evento para abrir os detalhes.",
      "Use Nova cobertura para criar um evento.",
    ],
    tutorialSteps: [
      {
        id: "welcome",
        title: "Modo Cobertura",
        description: "Aqui você vê tudo que a ZFORCE está cobrindo — presencial ou remoto.",
      },
      {
        id: "new-event",
        title: "Criar cobertura",
        description: "Use este botão para registrar um novo evento com data, local e responsáveis.",
        target: "events-new-button",
        placement: "left",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Posso exportar eventos para meu calendário?",
        answer: "Sim, use o botão .ics para exportar e importar no Google, Outlook ou Apple.",
      },
    ],
    version: 1,
  },
  {
    id: "equipment",
    title: "Ajuda — Equipamentos",
    description: "Cadastre equipamentos e acompanhe disponibilidade, utilização e reservas.",
    quickStart: [
      "Filtre por status ou categoria.",
      "Abra um equipamento para ver detalhes e histórico.",
      "Use Novo equipamento para cadastrar.",
      "Exporte para CSV quando precisar de um relatório.",
    ],
    faq: [
      {
        question: "Como marcar um equipamento como indisponível?",
        answer: "Abra o equipamento e altere o status. As mudanças ficam registradas no histórico.",
      },
    ],
    version: 1,
  },
  {
    id: "contacts",
    title: "Ajuda — Contatos",
    description: "Consulte e organize pessoas, responsáveis e informações de contato.",
    quickStart: [
      "Busque um contato pelo nome ou grupo.",
      "Abra um contato para ver detalhes.",
      "Use Novo contato para adicionar alguém.",
    ],
    version: 1,
  },
  {
    id: "chat",
    title: "Ajuda — Chat",
    description: "Troque mensagens rápidas com a equipe dentro do sistema.",
    quickStart: [
      "Selecione uma pessoa para abrir a conversa.",
      "Digite sua mensagem e envie.",
      "Presença online aparece ao lado do nome.",
    ],
    version: 1,
  },
  {
    id: "links",
    title: "Ajuda — Links",
    description: "Guarde e consulte links importantes da operação.",
    quickStart: [
      "Busque pelo título ou descrição do link.",
      "Clique para abrir o link em nova aba.",
      "Use Novo link para adicionar.",
    ],
    version: 1,
  },
  {
    id: "help-center",
    title: "Como usar a ajuda",
    description: "Aprenda a navegar pela central de ajuda do Agenda ZFORCE.",
    quickStart: [
      "Abra uma tela do Agenda ZFORCE.",
      "Clique no botão Ajuda no cabeçalho.",
      "Leia o guia rápido e as perguntas frequentes.",
      "Inicie o tutorial para conhecer os principais controles.",
      "Use Pular caso não queira continuar — você pode reiniciar depois.",
    ],
    faq: [
      {
        question: "O tutorial vai reaparecer sozinho?",
        answer: "Não. Após concluir ou pular, ele só volta se você clicar em Reiniciar tutorial.",
      },
      {
        question: "Onde encontro toda a ajuda?",
        answer: "Na Central de Ajuda, acessível pelo endereço /ajuda ou pelo menu.",
      },
    ],
    version: 1,
  },
  {
    id: "operations-panel",
    title: "Ajuda — Painel de Operações",
    description:
      "Acompanhe o que exige atenção hoje, as pendências da equipe, os próximos eventos, os alertas e os indicadores da semana.",
    quickStart: [
      "Comece pelo bloco Meu Dia.",
      "Revise as Pendências.",
      "Consulte Aprovações, quando disponíveis.",
      "Observe a distribuição da Equipe.",
      "Confira Eventos e Alertas.",
      "Use os Indicadores para acompanhar a semana.",
    ],
    tutorialSteps: [
      {
        id: "today",
        title: "Meu Dia",
        description:
          "Aqui aparecem as atividades, compromissos e itens que precisam da sua atenção hoje. Atrasados aparecem primeiro.",
        target: "operations-today",
        placement: "bottom",
      },
      {
        id: "pending",
        title: "Pendências",
        description:
          "Itens atrasados ou incompletos. Comece pelos mais antigos e defina responsável ou data quando estiverem ausentes.",
        target: "operations-pending",
        placement: "bottom",
      },
      {
        id: "approvals",
        title: "Aprovações",
        description:
          "Área para trabalhos aguardando revisão. Estará disponível quando o workflow de aprovação for ativado.",
        target: "operations-approvals",
        placement: "top",
        optional: true,
      },
      {
        id: "team",
        title: "Equipe",
        description:
          "Distribuição de itens em aberto por pessoa. Use como apoio operacional — não é uma avaliação de produtividade.",
        target: "operations-team",
        placement: "top",
        optional: true,
      },
      {
        id: "indicators",
        title: "Indicadores da semana",
        description:
          "Compare planejados, concluídos e atrasados na semana atual. Ajuda a identificar gargalos rapidamente.",
        target: "operations-indicators",
        placement: "top",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Os dados do painel são diferentes dos outros módulos?",
        answer:
          "Não. O painel apresenta resumos das informações já existentes no Agenda ZFORCE.",
      },
      {
        question: "Como abro todos os itens de um bloco?",
        answer: "Use o botão Ver todos ou clique no indicador correspondente.",
      },
      {
        question: "Por que o bloco de Aprovações não aparece com itens?",
        answer:
          "Porque ainda não existe um workflow de aprovação dedicado. Quando estiver ativo, os itens aguardando decisão aparecerão aqui.",
      },
      {
        question: "Os indicadores avaliam a produtividade das pessoas?",
        answer:
          "Não. Eles ajudam a entender a carga de trabalho e o andamento da operação.",
      },
      {
        question: "Como assistir ao tutorial novamente?",
        answer: "Clique em Ajuda no cabeçalho do painel e depois em Reiniciar tutorial.",
      },
    ],
    version: 1,
  },
  {
    id: "pending-priorities",
    title: "Ajuda — Pendências e prioridades",
    description:
      "Organize o que precisa de atenção, identifique bloqueios e escolha o que deve ser resolvido primeiro.",
    quickStart: [
      "Comece pelos itens urgentes.",
      "Verifique os itens bloqueados.",
      "Leia o motivo do bloqueio.",
      "Defina a próxima ação.",
      "Atualize o item quando a dependência for resolvida.",
    ],
    tutorialSteps: [
      {
        id: "priority",
        title: "Prioridade",
        description:
          "Defina a prioridade do item — Baixa, Normal, Alta ou Urgente. Use Urgente apenas quando exigir ação imediata.",
        target: "operational-priority",
        placement: "top",
        optional: true,
      },
      {
        id: "blocked-toggle",
        title: "Bloqueio",
        description:
          "Marque como bloqueado quando o item não consegue avançar por depender de pessoa, decisão, informação ou recurso.",
        target: "operational-blocked-toggle",
        placement: "top",
        optional: true,
      },
      {
        id: "blocked-fields",
        title: "Motivo e próxima ação",
        description:
          "Descreva o que impede o avanço e qual é o próximo passo. Uma previsão de desbloqueio ajuda a acompanhar.",
        target: "operational-blocked-fields",
        placement: "top",
        optional: true,
      },
      {
        id: "filters",
        title: "Filtre as pendências",
        description:
          "No Painel de Operações, alterne entre Todas, Urgentes, Bloqueadas e Atrasadas para focar no que importa.",
        target: "pending-filters",
        placement: "bottom",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Qual é a diferença entre atrasado e bloqueado?",
        answer:
          "Atrasado significa que o prazo passou. Bloqueado significa que o item não consegue avançar por depender de uma pessoa, decisão, informação ou recurso.",
      },
      {
        question: "Quando usar prioridade urgente?",
        answer:
          "Use apenas quando o item exigir ação imediata ou puder causar impacto importante na operação.",
      },
      {
        question: "O que colocar em próxima ação?",
        answer: "Descreva a ação concreta necessária para o item voltar a avançar.",
      },
      {
        question: "Um item pode ser bloqueado sem estar atrasado?",
        answer: "Sim. O bloqueio pode acontecer antes do prazo.",
      },
      {
        question: "O que acontece quando o item é concluído?",
        answer: "O bloqueio é removido, porque o item não precisa mais avançar.",
      },
    ],
    version: 1,
  },
  {
    id: "pending-items",
    title: "Ajuda — Pendências",
    description:
      "Consulte itens urgentes, bloqueados ou atrasados e encontre a próxima ação necessária.",
    quickStart: [
      "Comece pelos itens mais importantes.",
      "Use os filtros para reduzir a lista.",
      "Leia o motivo dos itens bloqueados.",
      "Confira a próxima ação.",
      "Abra o item para editar ou concluir.",
    ],
    tutorialSteps: [
      {
        id: "summary",
        title: "Resumo",
        description:
          "Cada card mostra a quantidade de itens em uma situação (urgente, bloqueado, atrasado). Clique para ativar o filtro correspondente.",
        target: "pending-summary",
        placement: "bottom",
      },
      {
        id: "filters",
        title: "Filtros",
        description:
          "Combine situação, prioridade, origem e responsável. Os filtros se somam entre si (AND).",
        target: "pending-filters",
        placement: "bottom",
      },
      {
        id: "search",
        title: "Busca",
        description:
          "Busque por título, responsável, motivo do bloqueio ou próxima ação. Acentos e maiúsculas são ignorados.",
        target: "pending-search",
        placement: "bottom",
        optional: true,
      },
      {
        id: "list",
        title: "Lista de pendências",
        description:
          "Cada linha mostra prioridade, bloqueio, responsável, prazo e dias em atraso. A ordem padrão prioriza o que exige atenção primeiro.",
        target: "pending-list",
        placement: "top",
      },
      {
        id: "actions",
        title: "Abrir um item",
        description:
          "Clique em uma pendência para abrir o módulo de origem, onde é possível editar, alterar prioridade, bloquear, desbloquear ou concluir.",
        target: "pending-item-actions",
        placement: "top",
        optional: true,
      },
    ],
    faq: [
      {
        question: "O que aparece nesta página?",
        answer:
          "Posts e itens do Dia a Dia que estejam urgentes, bloqueados, atrasados, sem responsável ou sem data.",
      },
      {
        question: "Por que um item de prioridade Alta não aparece?",
        answer:
          "Prioridade Alta ajuda na ordenação, mas o item só entra como pendência quando também estiver urgente, bloqueado, atrasado ou em outra situação operacional prevista.",
      },
      {
        question: "Como resolver um item bloqueado?",
        answer:
          "Abra o item, confira o motivo e execute a próxima ação indicada. Depois, remova o bloqueio.",
      },
      {
        question: "Posso alterar a prioridade nesta tela?",
        answer:
          "A alteração é feita ao abrir o item — o dialog de edição preserva permissões e histórico.",
      },
      {
        question: "Os itens concluídos aparecem?",
        answer: "Não. A página é voltada ao que ainda exige ação.",
      },
    ],
    version: 1,
  },
  {
    id: "operational-checklists",
    title: "Checklists operacionais",
    description: "Divida um trabalho em etapas menores e acompanhe o que já foi realizado.",
    quickStart: [
      "Abra um post ou item do Dia a Dia.",
      "Vá até a seção Checklist.",
      "Digite uma etapa e clique em Adicionar.",
      "Marque a etapa quando terminar.",
      "Use os controles para editar, remover ou reorganizar.",
    ],
    tutorialSteps: [
      {
        id: "checklist-progress",
        title: "Progresso do checklist",
        description: "Aqui você vê quantas etapas já foram concluídas e o percentual do trabalho.",
        target: "checklist-progress",
        placement: "top",
        optional: true,
      },
      {
        id: "checklist-list",
        title: "Lista de etapas",
        description: "Cada linha é uma etapa do trabalho. Marque a caixinha quando terminar.",
        target: "checklist-list",
        placement: "top",
        optional: true,
      },
      {
        id: "checklist-add",
        title: "Adicionar etapa",
        description: "Digite o texto e pressione Enter ou clique em Adicionar. Use o switch para marcar como obrigatória.",
        target: "checklist-add",
        placement: "top",
        optional: true,
      },
      {
        id: "checklist-toggle",
        title: "Marcar como concluída",
        description: "Clique na caixinha para concluir. Clique novamente para reabrir.",
        target: "checklist-toggle",
        placement: "right",
        optional: true,
      },
      {
        id: "checklist-actions",
        title: "Reorganizar ou editar",
        description: "Use as setas para mover, o lápis para editar o texto e a lixeira para remover.",
        target: "checklist-actions",
        placement: "left",
        optional: true,
      },
    ],
    faq: [
      {
        question: "O checklist conclui o item automaticamente?",
        answer:
          "Não. O checklist mostra o progresso das etapas, mas a conclusão do item continua sendo uma ação separada.",
      },
      {
        question: "Posso criar checklist antes de salvar o item?",
        answer: "Não. Primeiro salve o item e depois adicione as etapas.",
      },
      {
        question: "Qual é a diferença entre checklist e bloqueio?",
        answer:
          "O checklist descreve os passos do trabalho. O bloqueio informa que o item não consegue avançar por depender de algo externo.",
      },
      {
        question: "Posso reorganizar as etapas?",
        answer: "Sim. Use as ações Mover para cima e Mover para baixo.",
      },
      {
        question: "Quem pode alterar o checklist?",
        answer: "As mesmas pessoas que possuem permissão para editar o item principal.",
      },
    ],
    version: 1,
  },
  {
    id: "operational-timeline",
    title: "Comentários e histórico",
    description: "Converse com a equipe e acompanhe cada alteração feita no item.",
    quickStart: [
      "Abra um post ou item do Dia a Dia salvo.",
      "Role até a seção Comentários e histórico.",
      "Escreva um comentário e clique em Comentar.",
      "Use os ícones para editar ou remover seus próprios comentários.",
      "As alterações do item aparecem automaticamente ao lado dos comentários.",
    ],
    tutorialSteps: [
      {
        id: "timeline-new",
        title: "Novo comentário",
        description: "Compartilhe atualizações, dúvidas ou combinados com a equipe. Máximo de 4000 caracteres.",
        target: "timeline-new",
        placement: "top",
        optional: true,
      },
      {
        id: "timeline-list",
        title: "Linha do tempo",
        description: "Comentários e alterações aparecem juntos, do mais recente para o mais antigo.",
        target: "timeline-list",
        placement: "top",
        optional: true,
      },
    ],
    faq: [
      {
        question: "Quem pode editar ou remover um comentário?",
        answer: "Apenas o autor do comentário ou um administrador.",
      },
      {
        question: "As alterações do item são registradas automaticamente?",
        answer:
          "Sim. Mudanças de título, data, responsável, status, prioridade, bloqueio e etapas do checklist entram sozinhas no histórico.",
      },
      {
        question: "Posso comentar antes de salvar o item?",
        answer: "Não. Salve o item primeiro — comentários e histórico ficam vinculados ao registro salvo.",
      },
    ],
    version: 1,
  },
  {
    id: "tarefas-da-guilda",
    title: "Ajuda — Tarefas da Guilda",
    description: "Delegue missões da equipe e ganhe XP ao concluir.",
    quickStart: [
      "Membros veem apenas as tarefas atribuídas a eles.",
      "Use os botões Iniciar / Concluir para atualizar o status.",
      "Cada conclusão gera XP; acesse o app todo dia para ganhar +10 XP e manter sequência.",
      "Mestres da Guilda podem criar, editar, cancelar e excluir tarefas.",
    ],
    faq: [
      {
        question: "Quem pode criar tarefas?",
        answer: "Apenas quem tem o papel Mestre da Guilda ou Administrador.",
      },
      {
        question: "Como funciona o XP diário?",
        answer:
          "Ao abrir o app pela primeira vez no dia, você recebe +10 XP automaticamente e sua sequência aumenta em 1. Faltar um dia reinicia a sequência.",
      },
      {
        question: "Perco XP se cancelar uma tarefa?",
        answer: "Não. Apenas conclusões geram XP — cancelamentos são neutros.",
      },
    ],
    version: 1,
  },
];

export function getHelpTopic(id: string): HelpTopic | undefined {
  return HELP_TOPICS.find((t) => t.id === id);
}
