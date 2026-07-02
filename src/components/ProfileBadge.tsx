import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/use-auth";

export function ProfileBadge() {
  const { profile } = useAuth();
  const [signed, setSigned] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!profile?.avatar_url) { setSigned(null); return; }
      const { data } = await supabase.storage.from("avatars").createSignedUrl(profile.avatar_url, 3600);
      if (alive) setSigned(data?.signedUrl ?? null);
    })();
    return () => { alive = false; };
  }, [profile?.avatar_url]);

  if (!profile) return null;

  const name = profile.display_name || profile.email || "";
  const initials = name.split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();

  return (
    <Link
      to="/perfil"
      className="flex items-center gap-2.5 rounded-md p-1.5 -m-1.5 hover:bg-accent/60 transition-colors group"
      aria-label="Abrir meu perfil"
    >
      <Avatar className="h-9 w-9 border border-primary/20">
        {signed && <AvatarImage src={signed} alt={name} />}
        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold truncate leading-tight">{name}</div>
        <div className="text-[10px] text-muted-foreground group-hover:text-primary transition-colors">Ver meu perfil</div>
      </div>
    </Link>
  );
}
