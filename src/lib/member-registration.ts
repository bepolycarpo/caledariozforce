// Ficha cadastral de cada membro da ZFORCE: campos, o que é obrigatório e
// pequenas ajudas de formatação. Sem acesso a banco aqui, para poder testar.

export interface MemberRegistration {
  user_id: string;
  full_name: string | null;
  preferred_name: string | null;
  nickname: string | null;
  birth_date: string | null; // YYYY-MM-DD
  phone: string | null;
  email: string | null;
  address_zip: string | null;
  address_street: string | null;
  address_number: string | null;
  address_complement: string | null;
  address_district: string | null;
  address_city: string | null;
  address_state: string | null;
  instagram: string | null;
  emergency_name: string | null;
  emergency_phone: string | null;
  completed_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export type RegistrationField = Exclude<keyof MemberRegistration, "user_id" | "completed_at" | "created_at" | "updated_at">;

export type RegistrationForm = Record<RegistrationField, string>;

export const EMPTY_FORM: RegistrationForm = {
  full_name: "",
  preferred_name: "",
  nickname: "",
  birth_date: "",
  phone: "",
  email: "",
  address_zip: "",
  address_street: "",
  address_number: "",
  address_complement: "",
  address_district: "",
  address_city: "",
  address_state: "",
  instagram: "",
  emergency_name: "",
  emergency_phone: "",
};

/** Campos sem os quais a ficha não conta como completa. */
export const REQUIRED_FIELDS: RegistrationField[] = [
  "full_name",
  "preferred_name",
  "birth_date",
  "phone",
  "email",
  "address_zip",
  "address_street",
  "address_number",
  "address_city",
  "address_state",
];

export const FIELD_LABELS: Record<RegistrationField, string> = {
  full_name: "Nome completo",
  preferred_name: "Como gostaria de ser chamado pela equipe",
  nickname: "Apelido",
  birth_date: "Data de nascimento",
  phone: "Telefone / WhatsApp",
  email: "E-mail",
  address_zip: "CEP",
  address_street: "Rua",
  address_number: "Número",
  address_complement: "Complemento",
  address_district: "Bairro",
  address_city: "Cidade",
  address_state: "Estado (UF)",
  instagram: "Instagram",
  emergency_name: "Contato de emergência (nome)",
  emergency_phone: "Contato de emergência (telefone)",
};

export function formFromRegistration(
  reg: Partial<MemberRegistration> | null | undefined,
  defaults: Partial<RegistrationForm> = {},
): RegistrationForm {
  const out = { ...EMPTY_FORM };
  for (const key of Object.keys(EMPTY_FORM) as RegistrationField[]) {
    const v = reg?.[key];
    out[key] = typeof v === "string" && v.trim() ? v : (defaults[key] ?? "");
  }
  return out;
}

export function missingFields(form: RegistrationForm): RegistrationField[] {
  return REQUIRED_FIELDS.filter((k) => !form[k].trim());
}

export const isComplete = (form: RegistrationForm) => missingFields(form).length === 0;

const digits = (s: string) => s.replace(/\D/g, "");

/** 12345678 → 12345-678 */
export function formatCep(value: string): string {
  const d = digits(value).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/** 11999998888 → (11) 99999-8888; 1133334444 → (11) 3333-4444 */
export function formatPhone(value: string): string {
  const d = digits(value).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** "@Zforce_ofc " ou "instagram.com/zforce_ofc" → "@zforce_ofc" */
export function normalizeInstagram(value: string): string {
  const v = value.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/\/.*$/, "").replace(/^@+/, "");
  return v ? `@${v.toLowerCase()}` : "";
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

/** Data de nascimento plausível (entre 1920 e hoje). */
export function isValidBirthDate(value: string, today = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00`);
  if (Number.isNaN(d.getTime())) return false;
  return d.getFullYear() >= 1920 && d <= today;
}

/** Valida o que foi preenchido; devolve a primeira mensagem de erro ou null. */
export function validateForm(form: RegistrationForm, today = new Date()): string | null {
  if (form.email.trim() && !isValidEmail(form.email)) return "E-mail inválido.";
  if (form.birth_date.trim() && !isValidBirthDate(form.birth_date, today)) return "Data de nascimento inválida.";
  if (form.address_zip.trim() && digits(form.address_zip).length !== 8) return "O CEP precisa ter 8 números.";
  if (form.phone.trim() && digits(form.phone).length < 10) return "Telefone incompleto: coloque o DDD.";
  if (form.address_state.trim() && !/^[A-Za-z]{2}$/.test(form.address_state.trim())) return "Use a sigla do estado, como SP ou MG.";
  return null;
}

/** Converte o formulário no que vai para o banco (vazio vira null). */
export function toRow(form: RegistrationForm): Omit<MemberRegistration, "user_id" | "completed_at" | "created_at" | "updated_at"> {
  const clean = (s: string) => (s.trim() ? s.trim() : null);
  return {
    full_name: clean(form.full_name),
    preferred_name: clean(form.preferred_name),
    nickname: clean(form.nickname),
    birth_date: clean(form.birth_date),
    phone: clean(form.phone),
    email: clean(form.email.toLowerCase()),
    address_zip: clean(form.address_zip),
    address_street: clean(form.address_street),
    address_number: clean(form.address_number),
    address_complement: clean(form.address_complement),
    address_district: clean(form.address_district),
    address_city: clean(form.address_city),
    address_state: clean(form.address_state.toUpperCase()),
    instagram: clean(normalizeInstagram(form.instagram)),
    emergency_name: clean(form.emergency_name),
    emergency_phone: clean(form.emergency_phone),
  };
}

/** "Aniversário: 14 de março" a partir de YYYY-MM-DD. */
export function birthdayLabel(birthDate: string | null | undefined): string | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const [, m, d] = birthDate.split("-").map(Number);
  return `${d} de ${months[m - 1]}`;
}
