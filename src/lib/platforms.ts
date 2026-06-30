import { Instagram, Music2, Youtube, Facebook, Linkedin, Twitter, MessageCircle, Globe, type LucideIcon } from "lucide-react";

export interface Platform {
  value: string;
  label: string;
  color: string; // hsl or hex
  icon: LucideIcon;
}

export const PLATFORMS: Platform[] = [
  { value: "Instagram", label: "Instagram", color: "#E1306C", icon: Instagram },
  { value: "TikTok", label: "TikTok", color: "#010101", icon: Music2 },
  { value: "YouTube", label: "YouTube", color: "#FF0000", icon: Youtube },
  { value: "Facebook", label: "Facebook", color: "#1877F2", icon: Facebook },
  { value: "LinkedIn", label: "LinkedIn", color: "#0A66C2", icon: Linkedin },
  { value: "X / Twitter", label: "X / Twitter", color: "#000000", icon: Twitter },
  { value: "Threads", label: "Threads", color: "#6E3FF3", icon: MessageCircle },
  { value: "Kwai", label: "Kwai", color: "#FF6F00", icon: Globe },
  { value: "Outros", label: "Outros", color: "#6B7280", icon: Globe },
];

export function getPlatform(value: string): Platform | undefined {
  return PLATFORMS.find((p) => p.value === value);
}
