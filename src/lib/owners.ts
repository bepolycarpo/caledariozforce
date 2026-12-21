// Responsável da postagem: texto livre que guarda um ou mais nomes ("Aly, Markim").
// Estas funções ajudam a escolher nomes da equipe sem erro de digitação.

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

/** Separa "Aly, Markim" ou "Aly e Markim" em nomes. */
export function splitOwners(value: string): string[] {
  return value
    .split(/\s*,\s*|\s+e\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export function joinOwners(names: string[]): string {
  return names.join(", ");
}

/** Troca cada nome pelo jeito oficial da equipe quando bate (sem diferença de maiúscula, acento ou espaço). */
export function canonicalOwners(value: string, team: string[]): string {
  const byKey = new Map(team.map((t) => [fold(t), t]));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of splitOwners(value)) {
    const canon = byKey.get(fold(name)) ?? name;
    const key = fold(canon);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(canon);
    }
  }
  return joinOwners(out);
}

/** Liga ou desliga um nome da equipe no valor atual. */
export function toggleOwner(value: string, name: string): string {
  const names = splitOwners(value);
  const key = fold(name);
  const has = names.some((n) => fold(n) === key);
  return joinOwners(has ? names.filter((n) => fold(n) !== key) : [...names, name]);
}

export function hasOwner(value: string, name: string): boolean {
  const key = fold(name);
  return splitOwners(value).some((n) => fold(n) === key);
}

// Como cada pessoa aparece na lista: o primeiro nome do perfil (o nome inteiro
// quando o primeiro é curto demais, como "Bê"), com a grafia que a equipe usa.
// Conta "Wilian Lopes" é o Z, host da ZFORCE.
const SPELLING: Record<string, string> = { zaza: "Zazá", leonardo: "Leonardo", wilian: "Z" };

export function teamOwnerNames(displayNames: (string | null | undefined)[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of displayNames) {
    const full = (raw ?? "").trim();
    if (!full || fold(full) === "admin") continue;
    const first = full.split(/[\s-]+/)[0];
    let name = SPELLING[fold(first)] ?? (first.length <= 2 ? full : first);
    name = SPELLING[fold(name)] ?? (name === name.toUpperCase() ? name[0] + name.slice(1).toLowerCase() : name);
    const key = fold(name);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(name);
    }
  }
  return out.sort((a, b) => a.localeCompare(b, "pt-BR"));
}
