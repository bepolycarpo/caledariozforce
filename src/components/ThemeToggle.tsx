import { useEffect, useState, useCallback } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const KEY = "zforces:theme";

function getInitialDark(): boolean {
  if (typeof document === "undefined") return false;
  // O script inline em index.html já aplicou a classe .dark antes do paint.
  // Consultamos o DOM em vez de refazer a lógica, evitando reset intermitente.
  return document.documentElement.classList.contains("dark");
}

function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

export function ThemeToggle() {
  const [dark, setDark] = useState<boolean>(getInitialDark);

  // Aplica mudanças de estado imediatamente e persiste.
  useEffect(() => {
    applyTheme(dark);
    try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch {}
  }, [dark]);

  // Sincroniza entre abas.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) setDark(e.newValue === "dark");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const toggle = useCallback(() => setDark((d) => !d), []);

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label={dark ? "Mudar para tema claro" : "Mudar para tema escuro"}
      onClick={toggle}
    >
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
