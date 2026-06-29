import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

type State = "loading" | "valid" | "invalid" | "already" | "done" | "error";

export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [state, setState] = useState<State>("loading");
  const [email, setEmail] = useState<string>("");

  useEffect(() => {
    (async () => {
      if (!token) { setState("invalid"); return; }
      try {
        const r = await fetch(
          `${SUPABASE_URL}/functions/v1/handle-email-unsubscribe?token=${encodeURIComponent(token)}`,
          { headers: { apikey: SUPABASE_ANON } }
        );
        const data = await r.json().catch(() => ({}));
        if (r.ok && data?.valid) { setEmail(data.email || ""); setState("valid"); }
        else if (data?.reason === "already_used") setState("already");
        else setState("invalid");
      } catch { setState("error"); }
    })();
  }, [token]);

  const confirm = async () => {
    setState("loading");
    const { error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
    setState(error ? "error" : "done");
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="max-w-md w-full rounded-lg border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-semibold mb-2">Cancelar inscrição</h1>
        {state === "loading" && <p className="text-muted-foreground">Validando…</p>}
        {state === "valid" && (
          <>
            <p className="text-sm text-muted-foreground mb-4">
              Confirme para parar de receber e-mails {email && <>em <strong>{email}</strong></>}.
            </p>
            <Button onClick={confirm}>Confirmar cancelamento</Button>
          </>
        )}
        {state === "already" && <p>Este endereço já foi descadastrado.</p>}
        {state === "done" && <p>Pronto! Você não receberá mais e-mails.</p>}
        {state === "invalid" && <p>Link inválido ou expirado.</p>}
        {state === "error" && <p>Ocorreu um erro. Tente novamente.</p>}
      </div>
    </main>
  );
}
