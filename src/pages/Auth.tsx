import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import zforceBrasao from "@/assets/zforce-brasao.jpg.asset.json";

export default function Auth() {
  const navigate = useNavigate();
  const { session, loading } = useAuth();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [gcalEmail, setGcalEmail] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Entrar — Calendários e ZForces";
  }, []);

  if (!loading && session) return <Navigate to="/" replace />;

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message);
    else navigate("/", { replace: true });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) { toast.error("Informe seu nome de exibição."); return; }
    const trimmedGcal = gcalEmail.trim();
    if (trimmedGcal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedGcal)) {
      toast.error("E-mail do Google Agenda inválido."); return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        data: { display_name: displayName.trim(), google_calendar_email: trimmedGcal || null },
      },
    });
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Conta criada! Aguarde aprovação do administrador.");
      setTab("signin");
    }
  };

  return (
    <main className="min-h-dvh flex items-center justify-center bg-background p-6 relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] pointer-events-none"
        style={{ backgroundImage: `url(${zforceBrasao.url})`, backgroundSize: "320px", backgroundRepeat: "repeat" }}
      />
      <div className="w-full max-w-md bg-card border rounded-lg p-6 space-y-5 shadow-xl relative">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <img src={zforceBrasao.url} alt="" aria-hidden className="h-16 w-16 rounded-full object-cover ring-2 ring-primary/30 shadow-lg" />
          </div>
          <img src={zforceWordmark.url} alt="ZForce" className="h-10 w-auto mx-auto" />
          <h1 className="sr-only">Calendários e ZForces</h1>
          <p className="text-sm text-muted-foreground">Acesse o calendário editorial</p>
        </div>

        <Tabs value={tab} onValueChange={(v) => setTab(v as "signin" | "signup")}>
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="signin">Entrar</TabsTrigger>
            <TabsTrigger value="signup">Cadastrar</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={signIn} className="space-y-3 mt-3">
              <div className="space-y-1.5">
                <Label htmlFor="si-email">E-mail</Label>
                <Input id="si-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="si-pass">Senha</Label>
                <Input id="si-pass" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={signUp} className="space-y-3 mt-3">
              <div className="space-y-1.5">
                <Label htmlFor="su-name">Nome de exibição</Label>
                <Input id="su-name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Como você aparecerá no calendário" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-email">E-mail</Label>
                <Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-pass">Senha</Label>
                <Input id="su-pass" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-gcal">E-mail do Google Agenda (opcional)</Label>
                <Input id="su-gcal" type="email" value={gcalEmail} onChange={(e) => setGcalEmail(e.target.value)} placeholder="seu-email@gmail.com" />
                <p className="text-xs text-muted-foreground">Se informado, você será convidado automaticamente nos eventos do Google Agenda.</p>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? "Criando..." : "Criar conta"}</Button>
              <p className="text-xs text-muted-foreground text-center">
                Sua conta será ativada automaticamente após o cadastro.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
