import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import zforceBrasao from "@/assets/zforce-brasao.jpg.asset.json";
import loginBg from "@/assets/login-bg.png.asset.json";

export default function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [validSession, setValidSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Redefinir senha — ZForce";
    // Supabase recovery links deliver the session via URL hash / auth event.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setValidSession(true);
        setReady(true);
      }
    });
    // Check if session already exists (link click already processed).
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setValidSession(true);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("A senha deve ter pelo menos 6 caracteres."); return; }
    if (password !== confirm) { toast.error("As senhas não coincidem."); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Senha atualizada! Você já está logado.");
    navigate("/", { replace: true });
  };

  return (
    <main className="min-h-dvh flex items-center justify-center p-6 relative overflow-hidden bg-background">
      <div
        aria-hidden
        className="absolute inset-0 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${loginBg.url})` }}
      />
      <div aria-hidden className="absolute inset-0 pointer-events-none bg-background/60 backdrop-blur-sm" />
      <div className="w-full max-w-md bg-card border rounded-lg p-6 space-y-5 shadow-xl relative">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <img src={zforceBrasao.url} alt="" aria-hidden className="h-16 w-16 rounded-full object-cover ring-2 ring-primary/30 shadow-lg" />
          </div>
          <img src={zforceWordmark.url} alt="ZForce" className="h-10 w-auto mx-auto" />
          <h1 className="text-lg font-semibold">Redefinir senha</h1>
        </div>

        {!ready ? (
          <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
        ) : !validSession ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">
              Link inválido ou expirado. Solicite um novo link de recuperação.
            </p>
            <Button variant="outline" className="w-full" onClick={() => navigate("/auth")}>
              Voltar para o login
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="rp-pass">Nova senha</Label>
              <Input id="rp-pass" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rp-confirm">Confirmar nova senha</Label>
              <Input id="rp-confirm" type="password" minLength={6} required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Atualizando...</>) : "Salvar nova senha"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
