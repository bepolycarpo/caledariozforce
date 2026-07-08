import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Copy, Download, Edit3, Facebook, Globe, Instagram, Mail, MapPin, MessageCircle,
  Music2, Phone, Star, StickyNote, Youtube,
} from "lucide-react";
import {
  avatarColor, downloadVcard, facebookUrl, getCategoryMeta, initialsOf,
  instagramUrl, telUrl, tiktokUrl, websiteUrl, whatsappUrl, youtubeUrl, type Contact,
} from "@/lib/contacts";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contact: Contact | null;
  onEdit: (c: Contact) => void;
  onToggleFavorite: (c: Contact) => void;
}

function copy(v: string, label: string) {
  if (!v) return;
  navigator.clipboard?.writeText(v).then(
    () => toast.success(`${label} copiado`),
    () => toast.error("Não foi possível copiar"),
  );
}

function Row({ icon: Icon, label, value, href, copyValue, tone }: {
  icon: any; label: string; value: string; href?: string; copyValue?: string; tone?: string;
}) {
  return (
    <div className="flex items-start gap-3 py-2 border-b last:border-0">
      <div className={`h-9 w-9 rounded-md flex items-center justify-center shrink-0 ${tone ?? "bg-muted"}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer" className="text-sm font-medium hover:underline break-all">{value}</a>
        ) : (
          <p className="text-sm font-medium break-all">{value}</p>
        )}
      </div>
      <button
        type="button"
        onClick={() => copy(copyValue ?? value, label)}
        className="p-2 text-muted-foreground hover:text-foreground rounded-md hover:bg-muted"
        aria-label={`Copiar ${label}`}
      >
        <Copy className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ContactDetailSheet({ open, onOpenChange, contact, onEdit, onToggleFavorite }: Props) {
  if (!contact) return null;
  const meta = getCategoryMeta(contact.category);
  const Icon = meta.icon;
  const location = [contact.city, contact.state, contact.country].filter(Boolean).join(", ");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 overflow-y-auto">
        {/* Header banner */}
        <div className={`${meta.color} h-24 relative`}>
          <div className="absolute -bottom-8 left-5">
            {contact.photo_url ? (
              <img src={contact.photo_url} alt={contact.name} className="h-20 w-20 rounded-xl border-4 border-background object-cover shadow" />
            ) : (
              <div className={`h-20 w-20 rounded-xl border-4 border-background ${avatarColor(contact.name)} text-white flex items-center justify-center text-2xl font-bold shadow`}>
                {initialsOf(contact.name)}
              </div>
            )}
          </div>
          <button
            onClick={() => onToggleFavorite(contact)}
            className="absolute top-3 right-3 h-9 w-9 rounded-full bg-black/20 hover:bg-black/40 flex items-center justify-center text-white"
            aria-label="Favorito"
          >
            <Star className={`h-4 w-4 ${contact.is_favorite ? "fill-amber-300 text-amber-300" : ""}`} />
          </button>
        </div>

        <SheetHeader className="pt-10 px-5">
          <SheetTitle className="text-xl">{contact.name}</SheetTitle>
          {contact.nickname && <p className="text-sm text-muted-foreground -mt-1">{contact.nickname}</p>}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="outline" className={meta.badge}>
              <Icon className="h-3 w-3 mr-1" /> {meta.label}
            </Badge>
            {contact.store_type && <Badge variant="outline">{contact.store_type}</Badge>}
            {contact.rating != null && (
              <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30">
                <Star className="h-3 w-3 mr-1 fill-current" /> {contact.rating}/5
              </Badge>
            )}
            {contact.tags?.map((t) => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
          </div>
        </SheetHeader>

        {/* Quick action bar */}
        <div className="px-5 mt-4 grid grid-cols-4 gap-2">
          <QuickAction disabled={!contact.whatsapp} href={whatsappUrl(contact.whatsapp)} label="WhatsApp" icon={MessageCircle} tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
          <QuickAction disabled={!contact.phone} href={telUrl(contact.phone)} label="Ligar" icon={Phone} tone="bg-sky-500/10 text-sky-600 dark:text-sky-400" />
          <QuickAction disabled={!contact.email} href={contact.email ? `mailto:${contact.email}` : undefined} label="E-mail" icon={Mail} tone="bg-primary/10 text-primary" />
          <QuickAction disabled={!contact.instagram} href={instagramUrl(contact.instagram)} label="Instagram" icon={Instagram} tone="bg-pink-500/10 text-pink-600 dark:text-pink-400" />
        </div>

        {/* Info sections */}
        <div className="px-5 mt-6 space-y-6 pb-6">
          {(contact.phone || contact.whatsapp || contact.email) && (
            <Section title="Contato">
              {contact.phone   && <Row icon={Phone}         label="Telefone" value={contact.phone}   href={telUrl(contact.phone)} tone="bg-sky-500/10 text-sky-600" />}
              {contact.whatsapp&& <Row icon={MessageCircle} label="WhatsApp" value={contact.whatsapp} href={whatsappUrl(contact.whatsapp)} tone="bg-emerald-500/10 text-emerald-600" />}
              {contact.email   && <Row icon={Mail}          label="E-mail"   value={contact.email}   href={`mailto:${contact.email}`} tone="bg-primary/10 text-primary" />}
            </Section>
          )}
          {(contact.instagram || contact.tiktok || contact.youtube || contact.facebook || contact.website) && (
            <Section title="Redes & site">
              {contact.instagram && <Row icon={Instagram} label="Instagram" value={`@${contact.instagram}`} href={instagramUrl(contact.instagram)} copyValue={instagramUrl(contact.instagram)} tone="bg-pink-500/10 text-pink-600" />}
              {contact.tiktok    && <Row icon={Music2}    label="TikTok"    value={`@${contact.tiktok}`}    href={tiktokUrl(contact.tiktok)}       copyValue={tiktokUrl(contact.tiktok)} />}
              {contact.youtube   && <Row icon={Youtube}   label="YouTube"   value={contact.youtube}         href={youtubeUrl(contact.youtube)}     copyValue={youtubeUrl(contact.youtube)} tone="bg-red-500/10 text-red-600" />}
              {contact.facebook  && <Row icon={Facebook}  label="Facebook"  value={contact.facebook}        href={facebookUrl(contact.facebook)}   copyValue={facebookUrl(contact.facebook)} tone="bg-sky-500/10 text-sky-600" />}
              {contact.website   && <Row icon={Globe}     label="Site"      value={contact.website}         href={websiteUrl(contact.website)}     copyValue={websiteUrl(contact.website)} />}
            </Section>
          )}
          {(contact.address || location) && (
            <Section title="Localização">
              {contact.address && <Row icon={MapPin} label="Endereço" value={contact.address} />}
              {location && <Row icon={MapPin} label="Cidade / UF" value={location} tone="bg-violet-500/10 text-violet-600" />}
            </Section>
          )}
          {contact.notes && (
            <Section title="Observações">
              <p className="text-sm whitespace-pre-wrap bg-muted/50 rounded-md p-3 border">{contact.notes}</p>
            </Section>
          )}

          <div className="flex gap-2 pt-2">
            <Button className="flex-1" onClick={() => onEdit(contact)}>
              <Edit3 className="h-4 w-4 mr-1.5" /> Editar
            </Button>
            <Button variant="outline" onClick={() => downloadVcard(contact)} title="Baixar cartão .vcf">
              <Download className="h-4 w-4 mr-1.5" /> vCard
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1">{title}</h3>
      <div className="bg-card border rounded-lg px-3">{children}</div>
    </div>
  );
}

function QuickAction({ href, label, icon: Icon, tone, disabled }: { href?: string; label: string; icon: any; tone: string; disabled?: boolean }) {
  const cls = `flex flex-col items-center gap-1 rounded-lg py-2.5 text-xs font-medium transition ${disabled ? "opacity-40 cursor-not-allowed bg-muted" : `${tone} hover:brightness-95`}`;
  if (disabled || !href) return <div className={cls}><Icon className="h-5 w-5" />{label}</div>;
  const external = /^https?:\/\//.test(href);
  return (
    <a href={href} target={external ? "_blank" : undefined} rel={external ? "noreferrer" : undefined} className={cls}>
      <Icon className="h-5 w-5" />{label}
    </a>
  );
}

// Small placeholder icon export so `StickyNote` import warning is silenced if tree-shaken away
export const _iconExports = { StickyNote };
