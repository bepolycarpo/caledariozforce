import { describe, expect, it } from "vitest";
import {
  EMPTY_FORM,
  birthdayLabel,
  formFromRegistration,
  formatCep,
  formatPhone,
  isComplete,
  missingFields,
  normalizeInstagram,
  toRow,
  validateForm,
} from "./member-registration";

const full = {
  ...EMPTY_FORM,
  full_name: "Alycia Souza",
  preferred_name: "Aly",
  birth_date: "1999-03-14",
  phone: "(11) 99999-8888",
  email: "aly@zforce.com",
  address_zip: "01310-100",
  address_street: "Av. Paulista",
  address_number: "1000",
  address_city: "São Paulo",
  address_state: "SP",
};

describe("ficha cadastral", () => {
  it("aponta o que falta e reconhece a ficha completa", () => {
    expect(missingFields(EMPTY_FORM)).toContain("full_name");
    expect(isComplete(EMPTY_FORM)).toBe(false);
    expect(isComplete(full)).toBe(true);
  });

  it("usa valores padrão quando a ficha ainda não existe", () => {
    const f = formFromRegistration(null, { email: "b@z.com", preferred_name: "Bê" });
    expect(f.email).toBe("b@z.com");
    expect(f.preferred_name).toBe("Bê");
    const g = formFromRegistration({ email: "x@y.com" }, { email: "b@z.com" });
    expect(g.email).toBe("x@y.com");
  });

  it("formata CEP, telefone e Instagram", () => {
    expect(formatCep("01310100")).toBe("01310-100");
    expect(formatPhone("11999998888")).toBe("(11) 99999-8888");
    expect(formatPhone("1133334444")).toBe("(11) 3333-4444");
    expect(normalizeInstagram("https://instagram.com/Zforce_ofc/")).toBe("@zforce_ofc");
    expect(normalizeInstagram("@@aly")).toBe("@aly");
    expect(normalizeInstagram(" ")).toBe("");
  });

  it("valida e-mail, data, CEP, telefone e estado", () => {
    const today = new Date("2026-12-21T12:00:00");
    expect(validateForm(full, today)).toBeNull();
    expect(validateForm({ ...full, email: "aly" }, today)).toMatch(/E-mail/);
    expect(validateForm({ ...full, birth_date: "2030-01-01" }, today)).toMatch(/nascimento/);
    expect(validateForm({ ...full, address_zip: "123" }, today)).toMatch(/CEP/);
    expect(validateForm({ ...full, phone: "9999" }, today)).toMatch(/DDD/);
    expect(validateForm({ ...full, address_state: "São Paulo" }, today)).toMatch(/sigla/);
  });

  it("limpa os dados antes de salvar", () => {
    const row = toRow({ ...full, nickname: "  ", email: "ALY@ZFORCE.COM", address_state: "sp", instagram: "Aly" });
    expect(row.nickname).toBeNull();
    expect(row.email).toBe("aly@zforce.com");
    expect(row.address_state).toBe("SP");
    expect(row.instagram).toBe("@aly");
  });

  it("escreve o aniversário por extenso", () => {
    expect(birthdayLabel("1999-03-14")).toBe("14 de março");
    expect(birthdayLabel(null)).toBeNull();
  });
});
