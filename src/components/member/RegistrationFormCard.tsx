import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  FIELD_LABELS,
  REQUIRED_FIELDS,
  formFromRegistration,
  formatCep,
  formatPhone,
  missingFields,
  validateForm,
  type MemberRegistration,
  type RegistrationField,
  type RegistrationForm,
} from "@/lib/member-registration";

interface Props {
  registration: MemberRegistration | null;
  loading: boolean;
  /** Valores que já sabemos (e-mail do login, nome de exibição, telefone do perfil). */
  defaults: Partial<RegistrationForm>;
  onSave: (form: RegistrationForm) => Promise<{ ok: boolean; complete: boolean }>;
}

type FieldDef = {
  key: RegistrationField;
  type?: string;
  placeholder?: string;
  span?: 1 | 2;
  format?: (v: string) => string;
  inputMode?: "numeric" | "tel" | "email" | "text";
  autoComplete?: string;
  maxLength?: number;
};

const GROUPS: { title: string; fields: FieldDef[] }[] = [
  {
    title: "Quem é você",
    fields: [
      { key: "full_name", placeholder: "Seu nome completo", span: 2, autoComplete: "name", maxLength: 120 },
      { key: "preferred_name", placeholder: "Ex.: Aly", autoComplete: "nickname", maxLength: 40 },
      { key: "nickname", placeholder: "Ex.: Cyborg", maxLength: 40 },
      { key: "birth_date", type: "date", autoComplete: "bday" },
      { key: "instagram", placeholder: "@seuperfil", maxLength: 60 },
    ],
  },
  {
    title: "Contato",
    fields: [
      { key: "phone", placeholder: "(11) 99999-9999", format: formatPhone, inputMode: "tel", autoComplete: "tel" },
      { key: "email", type: "email", placeholder: "voce@email.com", inputMode: "email", autoComplete: "email", maxLength: 255 },
    ],
  },
  {
    title: "Endereço",
    fields: [
      { key: "address_zip", placeholder: "00000-000", format: formatCep, inputMode: "numeric", autoComplete: "postal-code" },
      { key: "address_street", placeholder: "Rua / Avenida", autoComplete: "address-line1", maxLength: 160 },
      { key: "address_number", placeholder: "123", maxLength: 20 },
      { key: "address_complement", placeholder: "Apto, bloco… (opcional)", autoComplete: "address-line2", maxLength: 80 },
      { key: "address_district", placeholder: "Bairro", maxLength: 80 },
      { key: "address_city", placeholder: "Cidade", autoComplete: "address-level2", maxLength: 80 },
      { key: "address_state", placeholder: "SP", autoComplete: "address-level1", maxLength: 2 },
    ],
  },
  {
    title: "Em caso de emergência",
    fields: [
      { key: "emergency_name", placeholder: "Nome de quem avisar (opcional)", maxLength: 120 },
      { key: "emergency_phone", placeholder: "(11) 99999-9999", format: formatPhone, inputMode: "tel" },
    ],
  },
];

const REQUIRED = new Set<RegistrationField>(REQUIRED_FIELDS);

export function RegistrationFormCard({ registration, loading, defaults, onSave }: Props) {
  const [form, setForm] = useState<RegistrationForm>(() => formFromRegistration(registration, defaults));
  const [saving, setSaving] = useState(false);
  const [showMissing, setShowMissing] = useState(false);

  // A ficha chega do banco um instante depois: preenche o formulário quando chegar.
  const regKey = registration?.updated_at ?? (loading ? "loading" : "none");
  useEffect(() => {
    if (!loading) setForm(formFromRegistration(registration, defaults));
    // defaults muda de referência a cada render; só recarrega quando a ficha muda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regKey, loading]);

  const missing = useMemo(() => new Set(missingFields(form)), [form]);
  const done = REQUIRED_FIELDS.length - missing.size;
  const percent = Math.round((done / REQUIRED_FIELDS.length) * 100);

  const set = (key: RegistrationField, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const problem = validateForm(form);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    const res = await onSave(form);
    setSaving(false);
    if (!res.ok) {
      toast.error("Não foi possível salvar a ficha. Tente de novo.");
      return;
    }
    if (res.complete) {
      toast.success("Ficha cadastral completa. Valeu!");
      setShowMissing(false);
    } else {
      setShowMissing(true);
      toast.info(`Salvo. Ainda faltam ${missing.size} campo(s) obrigatório(s).`);
    }
  };

  return (
    <section id="ficha" className="scroll-mt-24 bg-card border rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" aria-hidden /> Ficha cadastral
          </h2>
          <p className="text-sm text-muted-foreground">
            Só você e os administradores da ZFORCE veem estes dados.
          </p>
        </div>
        <div className="min-w-[180px] space-y-1.5" aria-live="polite">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>{missing.size === 0 ? "Completa" : `${done} de ${REQUIRED_FIELDS.length} obrigatórios`}</span>
            {missing.size === 0 && <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />}
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Ficha preenchida">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando sua ficha…
        </div>
      ) : (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {GROUPS.map((group) => (
            <fieldset key={group.title} className="space-y-3">
              <legend className="text-xs font-bold uppercase tracking-[0.16em] text-primary/80 mb-1">{group.title}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {group.fields.map((f) => {
                  const id = `reg-${f.key}`;
                  const required = REQUIRED.has(f.key);
                  const flagged = showMissing && missing.has(f.key);
                  return (
                    <div key={f.key} className={cn("space-y-1.5", f.span === 2 && "sm:col-span-2")}>
                      <Label htmlFor={id}>
                        {FIELD_LABELS[f.key]} {required && <span className="text-destructive" aria-hidden>*</span>}
                      </Label>
                      <Input
                        id={id}
                        type={f.type ?? "text"}
                        value={form[f.key]}
                        placeholder={f.placeholder}
                        inputMode={f.inputMode}
                        autoComplete={f.autoComplete}
                        maxLength={f.maxLength}
                        required={required}
                        aria-invalid={flagged || undefined}
                        className={cn(flagged && "border-destructive focus-visible:ring-destructive")}
                        onChange={(e) => set(f.key, f.format ? f.format(e.target.value) : e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-xs text-muted-foreground">
              <span className="text-destructive">*</span> obrigatório. Dá para salvar pela metade e terminar depois.
            </p>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              Salvar ficha
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}
