/**
 * Modelos prontos de checklist de evento: "o que a gente precisa levar/fazer".
 * Um clique adiciona tudo; depois dá para editar, tirar ou acrescentar itens.
 */
export interface ChecklistTemplate {
  id: string;
  label: string;
  items: string[];
}

export const EVENT_CHECKLIST_TEMPLATES: ChecklistTemplate[] = [
  {
    id: "cobertura",
    label: "Cobertura presencial",
    items: [
      "Confirmar credenciamento da equipe",
      "Definir quem vai e horário de chegada",
      "Câmera e lentes",
      "Baterias carregadas e reservas",
      "Cartões de memória vazios",
      "Microfone de lapela",
      "Tripé ou estabilizador",
      "Powerbank",
      "Roteiro de pautas e entrevistas",
      "Stories durante o evento",
      "Backup do material no Drive no mesmo dia",
    ],
  },
  {
    id: "entrevista",
    label: "Entrevista",
    items: [
      "Confirmar entrevistado, local e horário",
      "Perguntas aprovadas",
      "Microfones testados",
      "Iluminação",
      "Autorização de uso de imagem",
      "Backup do áudio e do vídeo",
    ],
  },
  {
    id: "live",
    label: "Live ou podcast",
    items: [
      "Testar internet e transmissão",
      "Cenário e iluminação",
      "Pauta e convidados confirmados",
      "Arte de divulgação publicada",
      "Lembrete nos stories no dia",
      "Gravação salva no Drive",
    ],
  },
  {
    id: "depois",
    label: "Pós-evento",
    items: [
      "Separar melhores momentos",
      "Editar vídeo principal",
      "Fotos tratadas",
      "Legenda escrita",
      "Postagem programada no calendário",
    ],
  },
];
