import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

type Candidate = { user_id: string; display_name: string; granted: boolean };

/** Permissão "Autorizar Publicações": admin/master concede a aprovados da equipe Social Media. */
export function PublishAuthorizers() {
  const [people, setPeople] = useState<Candidate[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data, error } = await supabase.rpc("tobias_publish_candidates");
    setFailed(!!error);
    if (!error) setPeople(data ?? []);
  };
  useEffect(() => { void load(); }, []);

  const change = async (person: Candidate, allowed: boolean) => {
    setBusy(true);
    const { error } = await supabase.rpc("tobias_set_publish_permission", { _user_id: person.user_id, _allowed: allowed });
    if (error) toast.error("Não foi possível alterar a permissão.");
    else toast.success(allowed ? "Permissão concedida" : "Permissão removida");
    await load();
    setBusy(false);
  };

  return (
    <section className="rounded-lg border bg-card p-4 space-y-3">
      <div>
        <h2 className="font-semibold">Autorizar Publicações</h2>
        <p className="text-xs text-muted-foreground">
          Quem da equipe Social Media pode agendar a publicação de Reels. Administradores já podem. Retirar a permissão cancela os agendamentos pendentes da pessoa.
        </p>
      </div>
      {failed && <p role="alert" className="text-sm text-destructive">Não foi possível carregar as permissões.</p>}
      {!failed && !people && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {!failed && people?.length === 0 && (
        <p className="text-sm text-muted-foreground">Ninguém aprovado tem uma função "Social media" do dia a dia em Responsabilidades.</p>
      )}
      {!failed && people?.map((person) => (
        <label key={person.user_id} className="flex items-center justify-between gap-3 text-sm">
          <span>{person.display_name}</span>
          <Switch checked={person.granted} disabled={busy} onCheckedChange={(v) => void change(person, v)} aria-label={`Autorizar Publicações: ${person.display_name}`} />
        </label>
      ))}
    </section>
  );
}
