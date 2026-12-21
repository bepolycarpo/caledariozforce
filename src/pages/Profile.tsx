import { useEffect, useRef, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, BellOff, Camera, CheckCircle2, KeyRound, Loader2, LogOut, MessageCircle, Save, Send, Smartphone, Sparkles, Trash2, User as UserIcon } from "lucide-react";
import { isPushSupported, subscribeToPush, unsubscribeFromPush, isCurrentlySubscribed, getPushPermission } from "@/lib/push";
import { z } from "zod";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AlertPreferences } from "@/components/AlertPreferences";
import { RegistrationFormCard } from "@/components/member/RegistrationFormCard";
import { ResponsibilitiesPanel } from "@/components/member/ResponsibilitiesPanel";
import { useMemberRegistration, useResponsibilities } from "@/hooks/use-member-area";

const profileSchema = z.object({
  display_name: z.string().trim().min(2, "Nome muito curto").max(80, "Máx. 80 caracteres"),
  phone: z.string().trim().max(30, "Máx. 30 caracteres").optional().or(z.literal("")),
  bio: z.string().trim().max(280, "Máx. 280 caracteres").optional().or(z.literal("")),
  google_calendar_email: z
    .string()
    .trim()
    .max(255)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "E-mail inválido")
    .optional()
    .or(z.literal("")),
});

const passwordSchema = z
  .object({
    password: z.string().min(6, "Mínimo 6 caracteres").max(72, "Máx. 72 caracteres"),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "As senhas não conferem", path: ["confirm"] });

export default function Profile() {
  const { profile, user, refreshProfile, signOut, loading, isAdmin } = useAuth();
  const memberReg = useMemberRegistration(user?.id);
  const responsibilities = useResponsibilities(user?.id);

  // Vindo do aviso "Atualize seu cadastro": desce direto até a ficha.
  useEffect(() => {
    if (memberReg.loading || window.location.hash !== "#ficha") return;
    const t = window.setTimeout(() => document.getElementById("ficha")?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    return () => window.clearTimeout(t);
  }, [memberReg.loading]);
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [gcalEmail, setGcalEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarSigned, setAvatarSigned] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushOn, setPushOn] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [pushPerm, setPushPerm] = useState<NotificationPermission>("default");

  useEffect(() => {
    setPushSupported(isPushSupported());
    if (!isPushSupported()) return;
    (async () => {
      setPushPerm(await getPushPermission());
      setPushOn(await isCurrentlySubscribed());
    })();
  }, []);

  const togglePush = async () => {
    if (!user) return;
    setPushBusy(true);
    try {
      if (pushOn) {
        await unsubscribeFromPush();
        setPushOn(false);
        toast.success("Alerta ZFORCE desativado neste dispositivo");
      } else {
        const sub = await subscribeToPush(user.id);
        if (sub) {
          setPushOn(true);
          setPushPerm("granted");
          toast.success("Alerta ZFORCE ativado neste dispositivo");
        } else {
          setPushPerm(await getPushPermission());
          toast.error("Permissão negada pelo navegador");
        }
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao alterar notificações");
    } finally {
      setPushBusy(false);
    }
  };

  const sendTestNotification = async () => {
    if (!user) return;
    setTestBusy(true);
    try {
      const { error } = await supabase.functions.invoke("send-web-push", {
        body: {
          onlyUserId: user.id,
          title: "Alerta ZFORCE",
          body: "Tudo certo! Suas notificações estão funcionando. 🎯",
          url: "/",
          tag: "zforce-test",
        },
      });
      if (error) throw error;
      toast.success("Notificação de teste enviada");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Falha ao enviar teste");
    } finally {
      setTestBusy(false);
    }
  };

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setPhone(profile.phone ?? "");
    setBio(profile.bio ?? "");
    setGcalEmail(profile.google_calendar_email ?? "");
    setAvatarUrl(profile.avatar_url ?? null);
  }, [profile]);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!avatarUrl) { setAvatarSigned(null); return; }
      const { data } = await supabase.storage.from("avatars").createSignedUrl(avatarUrl, 3600);
      if (alive) setAvatarSigned(data?.signedUrl ?? null);
    })();
    return () => { alive = false; };
  }, [avatarUrl]);

  const initials = (displayName || profile?.email || "?")
    .split(/\s+/)
    .map((s) => s[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleAvatar = async (file: File) => {
    if (!user) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) { toast.error("Envie uma imagem (PNG, JPG, WEBP)"); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error("Imagem muito grande (máx. 10MB)"); return; }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      const { error: dbErr } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", user.id);
      if (dbErr) throw dbErr;
      // Remove old avatar
      if (avatarUrl && avatarUrl !== path) {
        await supabase.storage.from("avatars").remove([avatarUrl]);
      }
      setAvatarUrl(path);
      await refreshProfile();
      toast.success("Foto atualizada");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao enviar imagem";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    if (!user || !avatarUrl) return;
    setUploading(true);
    try {
      await supabase.storage.from("avatars").remove([avatarUrl]);
      const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", user.id);
      if (error) throw error;
      setAvatarUrl(null);
      await refreshProfile();
      toast.success("Foto removida");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Falha ao remover";
      toast.error(msg);
    } finally {
      setUploading(false);
    }
  };

  const saveProfile = async () => {
    if (!user) return;
    const parsed = profileSchema.safeParse({ display_name: displayName, phone, bio, google_calendar_email: gcalEmail });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      display_name: parsed.data.display_name,
      phone: parsed.data.phone || null,
      bio: parsed.data.bio || null,
      google_calendar_email: parsed.data.google_calendar_email ? parsed.data.google_calendar_email.toLowerCase() : null,
    }).eq("id", user.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await refreshProfile();
    toast.success("Perfil atualizado");
  };

  const changePassword = async () => {
    const parsed = passwordSchema.safeParse({ password: pwd, confirm: pwd2 });
    if (!parsed.success) { toast.error(parsed.error.issues[0].message); return; }
    setPwdSaving(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setPwdSaving(false);
    if (error) { toast.error(error.message); return; }
    setPwd(""); setPwd2("");
    toast.success("Senha alterada com sucesso");
  };

  if (loading || !profile) {
    return (
      <main className="min-h-dvh grid place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-background">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BackHomeButtons />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={async () => { await signOut(); navigate("/auth"); }}>
              <LogOut className="h-4 w-4 mr-1.5" /> Sair
            </Button>
          </div>
        </header>

        <section className="bg-card border rounded-lg p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
            <div className="relative">
              <Avatar className="h-24 w-24 border-2 border-primary/20">
                {avatarSigned && <AvatarImage src={avatarSigned} alt={displayName} />}
                <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">{initials}</AvatarFallback>
              </Avatar>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full bg-primary text-primary-foreground grid place-items-center shadow ring-2 ring-background disabled:opacity-60"
                aria-label="Alterar foto"
              >
                {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleAvatar(f); e.target.value = ""; }}
              />
            </div>
            <div className="flex-1 min-w-0 text-center sm:text-left space-y-1">
              <h1 className="text-2xl font-bold text-primary flex items-center gap-2 justify-center sm:justify-start">
                <UserIcon className="h-5 w-5" /> Minha área
              </h1>
              <p className="text-sm text-muted-foreground truncate">{profile.email}</p>
              {avatarUrl && (
                <Button variant="ghost" size="sm" onClick={removeAvatar} disabled={uploading} className="text-destructive hover:text-destructive">
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Remover foto
                </Button>
              )}
            </div>
          </div>
        </section>

        <ResponsibilitiesPanel
          heading="Painel de responsabilidades"
          items={responsibilities.items}
          loading={responsibilities.loading}
          canEdit={isAdmin}
          onAdd={(t, d, sc) => responsibilities.add(t, d, user?.id, sc)}
          onUpdate={responsibilities.update}
          onRemove={responsibilities.remove}
          onToggle={responsibilities.toggle}
        />

        <RegistrationFormCard
          registration={memberReg.registration}
          loading={memberReg.loading}
          defaults={{
            email: user?.email ?? profile.email ?? "",
            preferred_name: profile.display_name ?? "",
            phone: profile.phone ?? "",
          }}
          onSave={memberReg.save}
        />

        <section className="bg-card border rounded-lg p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-semibold">Dados pessoais</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="display_name">Nome de exibição *</Label>
              <Input id="display_name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={80} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Telefone / WhatsApp</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 99999-9999" maxLength={30} />
              {phone.trim() && (
                <a
                  href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-success hover:underline"
                >
                  <MessageCircle className="h-3 w-3" /> Abrir no WhatsApp
                </a>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="gcal">E-mail do Google Agenda</Label>
              <Input id="gcal" type="email" value={gcalEmail} onChange={(e) => setGcalEmail(e.target.value)} placeholder="voce@gmail.com" maxLength={255} />
              <p className="text-xs text-muted-foreground">Você será convidado nos eventos do calendário compartilhado.</p>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bio">Sobre você</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={280} rows={3} placeholder="Uma breve descrição (opcional)" />
              <p className="text-xs text-muted-foreground text-right">{bio.length}/280</p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={saveProfile} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Salvar alterações
            </Button>
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex items-center gap-2 px-1">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Alerta ZFORCE
            </h2>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-surface shadow-lg">
            {/* Glow decorativo */}
            <div
              aria-hidden
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary/20 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-32 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl"
            />

            <div className="relative p-6 sm:p-8 space-y-6">
              {/* Header do card */}
              <div className="flex items-start gap-4">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-smooth ${
                  pushOn
                    ? "bg-primary text-primary-foreground border-primary/40 shadow-glow"
                    : "bg-background/80 text-primary border-primary/20"
                }`}>
                  {pushOn ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    Ativar Alerta ZFORCE
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                    Receba avisos sobre tarefas, mensagens, posts atrasados, eventos próximos e lembretes importantes da equipe.
                  </p>
                </div>
              </div>

              {/* Estados */}
              {!pushSupported ? (
                <div className="rounded-xl border border-border/60 bg-background/60 p-4 text-sm text-muted-foreground">
                  Este navegador não suporta notificações push. Use Chrome, Edge, Firefox ou Safari (iOS 16.4+).
                </div>
              ) : pushPerm === "denied" ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive-foreground">
                  <p className="font-medium text-destructive">Notificações bloqueadas</p>
                  <p className="mt-1 text-destructive/90">
                    As notificações estão bloqueadas no navegador. Ative nas permissões do site para receber alertas.
                  </p>
                </div>
              ) : pushOn ? (
                <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  <span className="font-medium text-success">
                    Notificações ativadas neste dispositivo
                  </span>
                </div>
              ) : null}

              {/* Ações */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <Button
                  onClick={togglePush}
                  disabled={pushBusy || !pushSupported || pushPerm === "denied"}
                  size="lg"
                  variant={pushOn ? "outline" : "default"}
                  className={`flex-1 font-semibold ${!pushOn ? "shadow-md" : ""}`}
                >
                  {pushBusy ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : pushOn ? (
                    <BellOff className="h-4 w-4 mr-2" />
                  ) : (
                    <Bell className="h-4 w-4 mr-2" />
                  )}
                  {pushOn ? "Desativar notificações" : "Ativar notificações"}
                </Button>

                {pushOn && (
                  <Button
                    onClick={sendTestNotification}
                    disabled={testBusy}
                    size="lg"
                    variant="secondary"
                    className="flex-1"
                  >
                    {testBusy ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    Enviar notificação de teste
                  </Button>
                )}
              </div>

              {/* Instruções para celular */}
              <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-background/50 p-4">
                <Smartphone className="h-5 w-5 shrink-0 text-primary mt-0.5" />
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  <span className="font-medium text-foreground">No celular?</span>{" "}
                  Para receber alertas no iPhone ou Android, instale a Agenda ZFORCE como app/PWA e permita notificações.
                </p>
              </div>

              {/* Preferências por tipo de alerta */}
              <div className="pt-2 border-t border-border/60">
                <AlertPreferences />
              </div>
            </div>
          </div>
        </section>


        <section className="bg-card border rounded-lg p-5 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2"><KeyRound className="h-4 w-4" /> Alterar senha</h2>
            <p className="text-xs text-muted-foreground">Use uma senha forte de no mínimo 6 caracteres.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pwd">Nova senha</Label>
              <Input id="pwd" type="password" value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pwd2">Confirmar nova senha</Label>
              <Input id="pwd2" type="password" value={pwd2} onChange={(e) => setPwd2(e.target.value)} autoComplete="new-password" />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={changePassword} disabled={pwdSaving || !pwd || !pwd2} variant="secondary">
              {pwdSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />}
              Atualizar senha
            </Button>
          </div>
        </section>
      </div>
    </main>
  );
}
