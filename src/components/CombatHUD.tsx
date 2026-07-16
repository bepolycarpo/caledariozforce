import { useEffect, useState } from "react";
import { Heart, Zap, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

interface Stats {
  hp_current: number;
  hp_max: number;
  energy: number;
  energy_max: number;
  xp: number;
  xp_to_next_level: number;
  level: number;
  character_name: string;
}

const DEFAULTS: Stats = {
  hp_current: 100, hp_max: 100, energy: 100, energy_max: 100,
  xp: 0, xp_to_next_level: 100, level: 1, character_name: "Agente",
};

function xpForNextLevel(level: number) { return Math.pow(level, 2) * 100; }

export function CombatHUD() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats>(DEFAULTS);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function load() {
      const { data } = await supabase
        .from("rpg_character_sheets")
        .select("hp_current,hp_max,energy,energy_max,xp,xp_to_next_level,level,character_name")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (cancelled || !data) return;
      setStats({
        hp_current: data.hp_current ?? 100,
        hp_max: Math.max(1, data.hp_max ?? 100),
        energy: data.energy ?? 100,
        energy_max: Math.max(1, data.energy_max ?? 100),
        xp: data.xp ?? 0,
        xp_to_next_level: data.xp_to_next_level ?? xpForNextLevel(data.level ?? 1),
        level: data.level ?? 1,
        character_name: data.character_name ?? "Agente",
      });
    }
    load();
    const ch = supabase
      .channel(`hud_${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rpg_character_sheets", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(ch); };
  }, [user]);

  const hpPct = Math.min(100, Math.round((stats.hp_current / stats.hp_max) * 100));
  const energyPct = Math.min(100, Math.round((stats.energy / stats.energy_max) * 100));
  const xpNextThreshold = xpForNextLevel(stats.level);
  const xpPrevThreshold = xpForNextLevel(stats.level - 1);
  const xpInLevel = Math.max(0, stats.xp - xpPrevThreshold);
  const xpNeeded = Math.max(1, xpNextThreshold - xpPrevThreshold);
  const xpPct = Math.min(100, Math.round((xpInLevel / xpNeeded) * 100));

  if (!user) return null;

  return (
    <div className="hud-frame no-print rounded-xl border border-primary/25 bg-card/70 backdrop-blur-md px-3 py-2 shadow-premium-sm animate-fade-in">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative h-9 w-9 rounded-full grid place-items-center border-2 border-primary/70 bg-primary/10 shadow-glow">
            <span className="font-mono font-bold text-sm text-primary">{stats.level}</span>
            <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] font-bold bg-primary text-primary-foreground rounded-full px-1.5 leading-none py-0.5">LVL</span>
          </div>
          <div className="hidden sm:block leading-tight">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Agente</div>
            <div className="text-xs font-semibold truncate max-w-[120px]">{stats.character_name}</div>
          </div>
        </div>

        <HudBar icon={Heart} label="HP" value={stats.hp_current} max={stats.hp_max} pct={hpPct} colorVar="--hud-hp" />
        <HudBar icon={Zap} label="Energia" value={stats.energy} max={stats.energy_max} pct={energyPct} colorVar="--hud-energy" />
        <HudBar icon={Sparkles} label="XP" value={xpInLevel} max={xpNeeded} pct={xpPct} colorVar="--hud-xp" mono />

        <div className="hidden lg:flex items-center gap-3 ml-auto text-[10px] uppercase tracking-wider text-muted-foreground">
          <span className="font-mono text-primary font-bold">{stats.xp} XP</span>
        </div>
      </div>
    </div>
  );
}

function HudBar({ icon: Icon, label, value, max, pct, colorVar, mono }: {
  icon: typeof Heart; label: string; value: number; max: number; pct: number; colorVar: string; mono?: boolean;
}) {
  return (
    <div className="flex-1 min-w-[130px] max-w-[220px]">
      <div className="flex items-center justify-between text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">
        <span className="inline-flex items-center gap-1"><Icon className="h-2.5 w-2.5" style={{ color: `hsl(var(${colorVar}))` }} /> {label}</span>
        <span className={mono ? "font-mono" : "tabular-nums"}>{value}/{max}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden ring-1 ring-inset ring-border/60">
        <div
          className="h-full transition-all duration-500 ease-out"
          style={{
            width: `${pct}%`,
            background: `linear-gradient(90deg, hsl(var(${colorVar}) / 0.9), hsl(var(${colorVar})))`,
            boxShadow: `0 0 8px hsl(var(${colorVar}) / 0.6)`,
          }}
        />
      </div>
    </div>
  );
}
