export interface Equipment {
  id: string;
  number: string;
  name: string;
  type: string;
  subtype: string | null;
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

// Hierarquia: cada tipo pode ter subcategorias.
// Tipos sem subcategorias têm array vazio.
export const EQUIPMENT_TAXONOMY: Record<string, string[]> = {
  "Câmera": ["DSLR", "Mirrorless", "Celular", "Analógica", "Action Cam", "Filmadora", "Webcam"],
  "Lente": ["Prime", "Zoom", "Grande Angular", "Telefoto", "Macro", "Fisheye"],
  "Microfone": ["Lapela", "Shotgun", "Dinâmico", "Condensador", "Sem fio", "Headset"],
  "Tripé": ["Tripé", "Monopé", "Slider", "Gimbal", "Cabeça fluida", "Acessório de tripé"],
  "Iluminação": ["LED", "Softbox", "Refletor", "Ring Light", "Rebatedor", "Difusor"],
  "Drone": ["Drone", "Bateria de drone", "Hélice", "Controle"],
  "Cartão de Memória": ["SD", "MicroSD", "CFexpress", "CompactFlash"],
  "Bateria": ["Câmera", "Drone", "Iluminação", "Carregador", "Power Bank"],
  "Cabo": ["HDMI", "USB-C", "XLR", "P2", "Energia", "Adaptador"],
  "Áudio": ["Gravador", "Interface", "Mixer", "Fone de ouvido", "Caixa de som"],
  "Computador": ["Notebook", "Desktop", "Tablet", "HD Externo", "SSD"],
  "Outro": [],
};

export const EQUIPMENT_TYPES = Object.keys(EQUIPMENT_TAXONOMY);

export function subtypesFor(type: string): string[] {
  return EQUIPMENT_TAXONOMY[type] ?? [];
}

export const EQUIPMENT_STATUSES: { value: string; label: string }[] = [
  { value: "disponivel", label: "Disponível" },
  { value: "em_uso", label: "Em uso" },
  { value: "manutencao", label: "Manutenção" },
  { value: "baixado", label: "Baixado" },
];

export function statusLabel(v: string) {
  return EQUIPMENT_STATUSES.find((s) => s.value === v)?.label ?? v;
}
