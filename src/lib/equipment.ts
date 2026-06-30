export interface Equipment {
  id: string;
  number: string;
  name: string;
  type: string;
  status: string; // 'disponivel' | 'em_uso' | 'manutencao' | 'baixado'
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventTeam {
  id: string;
  event_id: string | null;
  event_name: string | null;
  team_name: string;
  members: string[];
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventTeamEquipment {
  id: string;
  team_id: string;
  equipment_id: string;
  returned: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const EQUIPMENT_TYPES = [
  "Câmera",
  "Lente",
  "Microfone",
  "Tripé",
  "Iluminação",
  "Drone",
  "Cartão de Memória",
  "Bateria",
  "Cabo",
  "Notebook",
  "Outro",
];

export const EQUIPMENT_STATUSES: { value: string; label: string }[] = [
  { value: "disponivel", label: "Disponível" },
  { value: "em_uso", label: "Em uso" },
  { value: "manutencao", label: "Manutenção" },
  { value: "baixado", label: "Baixado" },
];

export function statusLabel(v: string) {
  return EQUIPMENT_STATUSES.find((s) => s.value === v)?.label ?? v;
}
