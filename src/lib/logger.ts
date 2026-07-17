/**
 * Logger padronizado para o Agenda ZFORCE.
 *
 * Formato: `[module] action` seguido por payload opcional.
 * Uso:
 *   const log = createLogger("post-notifications");
 *   log.warn("email send failed", { to, error });
 *
 * Motivação (Onda 5.1):
 *   - unificar o formato dos logs para facilitar filtragem no console;
 *   - permitir desligar `info`/`debug` em produção mantendo `warn`/`error`;
 *   - manter compatibilidade com todos os `console.warn/error` existentes.
 *
 * Observação: NÃO altera comportamento — apenas prefixa e roteia. Toasts e
 * fluxos permanecem responsabilidade do chamador.
 */

/* eslint-disable no-console */

type Level = "debug" | "info" | "warn" | "error";

const isProd = import.meta.env.PROD;

// Em produção suprimimos `debug`/`info` por padrão para reduzir ruído.
// Warnings e erros continuam sempre habilitados.
const ENABLED: Record<Level, boolean> = {
  debug: !isProd,
  info: !isProd,
  warn: true,
  error: true,
};

function emit(level: Level, module: string, action: string, payload?: unknown) {
  if (!ENABLED[level]) return;
  const prefix = `[${module}] ${action}`;
  const fn =
    level === "error" ? console.error : level === "warn" ? console.warn : level === "info" ? console.info : console.debug;
  if (payload === undefined) fn(prefix);
  else fn(prefix, payload);
}

export interface Logger {
  debug: (action: string, payload?: unknown) => void;
  info: (action: string, payload?: unknown) => void;
  warn: (action: string, payload?: unknown) => void;
  error: (action: string, payload?: unknown) => void;
}

export function createLogger(module: string): Logger {
  return {
    debug: (action, payload) => emit("debug", module, action, payload),
    info: (action, payload) => emit("info", module, action, payload),
    warn: (action, payload) => emit("warn", module, action, payload),
    error: (action, payload) => emit("error", module, action, payload),
  };
}
