import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ProfileLite {
  id: string;
  display_name: string | null;
  email: string;
  avatar_url: string | null;
}

export function useApprovedProfiles() {
  const [profiles, setProfiles] = useState<ProfileLite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, display_name, email, avatar_url")
        .eq("approved", true)
        .order("display_name", { ascending: true });
      if (cancelled) return;
      if (!error && data) setProfiles(data as ProfileLite[]);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { profiles, loading };
}
