import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import zforceWordmark from "@/assets/zforce-wordmark.png.asset.json";
import zforceBrasao from "@/assets/zforce-brasao.jpg.asset.json";
import loginBg from "@/assets/login-bg.png.asset.json";

const PHONE_REGEX = /^[+()\d\s.-]{8,20}$/;

function safeNext(raw: string | null): string {
  if (!raw) return "/";
  // Only allow same-origin relative paths.
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  return raw;
}

export default function Auth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = useMemo(() => safeNext(searchParams.get("next")), [searchParams]);
  const { session, loading } = useAuth();
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [gcalEmail, setGcalEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);

  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = forgotEmail.trim() || email.trim();
    if (!target) { toast.error("Informe o e-mail cadastrado."); return; }
    setForgotBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(target, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setForgotBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Enviamos um link de recuperação para o seu e-mail.");
    setForgotOpen(false);
  };

  // Avatar (opcional, escolhido antes do cadastro)
  const fileRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  useEffect(() => {
    document.title = "Entrar — Calendários e ZForces";
  }, []);

  useEffect(() => {
    if (!avatarFile) { setAvatarPreview(null); return; }
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  if (!loading && session) return <Navigate to={nextPath} replace />;

  const pickAvatar = (file: File) => {
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) { toast.error("Envie uma imagem (PNG, JPG, WEBP)"); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Imagem muito grande (máx. 10MB)"); return; }
    setAvatarFile(file);
  };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) toast.error(error.message);
    else navigate(nextPath, { replace: true });
  };

  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = displayName.trim();
    const tel = phone.trim();
    if (!name) { toast.error("Informe seu nome de exibição."); return; }
    if (!tel || !PHONE_REGEX.test(tel)) { toast.error("Informe um telefone válido (ex.: (11) 99999-9999)."); return; }
    const trimmedGcal = gcalEmail.trim();
    if (trimmedGcal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedGcal)) {
      toast.error("E-mail do Google Agenda inválido."); return;
    }

    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${nextPath}`,
        data: {
          display_name: name,
          phone: tel,
          google_calendar_email: trimmedGcal || null,
        },
      },
    });
    if (error) { setBusy(false); toast.error(error.message); return; }

    // Sessão pode já vir preenchida (auto-confirm). Se não, faz sign-in para conseguir enviar o avatar.
    if (!data.session) {
      await supabase.auth.signInWithPassword({ email, password });
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;

    // Upload opcional do avatar
    if (userId && avatarFile) {
      try {
        const ext = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${userId}/avatar-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("avatars").upload(path, avatarFile, {
          upsert: true, contentType: avatarFile.type,
        });
        if (!upErr) {
          await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId);
        }
      } catch { /* silencioso — usuário pode adicionar depois no perfil */ }
    }

    // E-mail de boas-vindas (não bloqueia o fluxo se falhar)
    try {
      await supabase.functions.invoke("send-transactional-email", {
        body: {
          templateName: "welcome",
          recipientEmail: email,
          idempotencyKey: `welcome-${userId ?? email}`,
          templateData: { displayName: name, siteUrl: window.location.origin },
        },
      });
    } catch { /* silencioso */ }

    setBusy(false);
    toast.success("Conta criada! Bem-vindo(a).");
    navigate(nextPath, { replace: true });
  };

  const initials = (displayName || email || "?")
    .split(/\s+/).map((s) => s[0]).join("").slice(0, 2).toUpperCase();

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
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => { setForgotEmail(email); setForgotOpen(true); }}
                  className="text-xs text-primary hover:underline"
                >
                  Esqueceu sua senha?
                </button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={signUp} className="space-y-3 mt-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative group"
                  aria-label="Escolher foto de perfil"
                >
                  <Avatar className="h-16 w-16 border-2 border-primary/30">
                    {avatarPreview && <AvatarImage src={avatarPreview} alt="Foto escolhida" />}
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">{initials}</AvatarFallback>
                  </Avatar>
                  <span className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-primary text-primary-foreground grid place-items-center shadow ring-2 ring-card">
                    <Camera className="h-3 w-3" />
                  </span>
                </button>
                <div className="flex-1 text-xs text-muted-foreground">
                  Foto de perfil (opcional). PNG, JPG ou WEBP, até 3&nbsp;MB.
                  {avatarFile && (
                    <button type="button" onClick={() => setAvatarFile(null)} className="ml-2 text-destructive hover:underline">
                      remover
                    </button>
                  )}
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) pickAvatar(f); e.target.value = ""; }}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="su-name">Nome de exibição *</Label>
                <Input id="su-name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Como você aparecerá no calendário" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-email">E-mail *</Label>
                <Input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-phone">Telefone / WhatsApp *</Label>
                <Input id="su-phone" type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-pass">Senha *</Label>
                <Input id="su-pass" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="su-gcal">E-mail do Google Agenda (opcional)</Label>
                <Input id="su-gcal" type="email" value={gcalEmail} onChange={(e) => setGcalEmail(e.target.value)} placeholder="seu-email@gmail.com" />
                <p className="text-xs text-muted-foreground">Se informado, você será convidado automaticamente nos eventos.</p>
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Criando...</>) : "Criar conta"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Sua conta é ativada automaticamente após o cadastro.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Recuperar senha</DialogTitle>
            <DialogDescription>
              Digite o e-mail cadastrado e enviaremos um link para você criar uma nova senha.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={sendReset} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="fp-email">E-mail</Label>
              <Input
                id="fp-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="voce@exemplo.com"
              />
            </div>
            <Button type="submit" className="w-full" disabled={forgotBusy}>
              {forgotBusy ? (<><Loader2 className="h-4 w-4 mr-2 animate-spin" />Enviando...</>) : "Enviar link de recuperação"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
