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

// Ícone (lucide) e cor semântica por categoria — usado nos agrupamentos visuais.
import {
  Camera, Aperture, Mic, Video, Lightbulb, Plane, MemoryStick,
  BatteryFull, Cable, Music, Laptop, Package as PackageIcon,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_META: Record<string, { icon: LucideIcon; color: string; hint: string }> = {
  "Câmera":            { icon: Camera,       color: "text-sky-600 dark:text-sky-400",       hint: "bg-sky-500/10" },
  "Lente":             { icon: Aperture,     color: "text-indigo-600 dark:text-indigo-400", hint: "bg-indigo-500/10" },
  "Microfone":         { icon: Mic,          color: "text-rose-600 dark:text-rose-400",     hint: "bg-rose-500/10" },
  "Tripé":             { icon: Video,        color: "text-amber-600 dark:text-amber-400",   hint: "bg-amber-500/10" },
  "Iluminação":        { icon: Lightbulb,    color: "text-yellow-600 dark:text-yellow-400", hint: "bg-yellow-500/10" },
  "Drone":             { icon: Plane,        color: "text-cyan-600 dark:text-cyan-400",     hint: "bg-cyan-500/10" },
  "Cartão de Memória": { icon: MemoryStick,  color: "text-fuchsia-600 dark:text-fuchsia-400", hint: "bg-fuchsia-500/10" },
  "Bateria":           { icon: BatteryFull,  color: "text-green-600 dark:text-green-400",   hint: "bg-green-500/10" },
  "Cabo":              { icon: Cable,        color: "text-slate-600 dark:text-slate-400",   hint: "bg-slate-500/10" },
  "Áudio":             { icon: Music,        color: "text-pink-600 dark:text-pink-400",     hint: "bg-pink-500/10" },
  "Computador":        { icon: Laptop,       color: "text-blue-600 dark:text-blue-400",     hint: "bg-blue-500/10" },
  "Outro":             { icon: PackageIcon,  color: "text-muted-foreground",                hint: "bg-muted" },
};

export function categoryMeta(type: string) {
  return CATEGORY_META[type] ?? CATEGORY_META["Outro"];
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
