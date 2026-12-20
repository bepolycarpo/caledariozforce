import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";

// Registra o service worker de push cedo, pra notificações em segundo plano
// continuarem chegando mesmo com o app fechado (Android/Chrome exigem SW ativo).
// Só registra em produção — evita conflito com o preview do Lovable/dev.
if (
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  import.meta.env.PROD &&
  window.self === window.top
) {
  const host = window.location.hostname;
  const isPreview =
    host.startsWith("id-preview--") ||
    host.startsWith("preview--") ||
    host.endsWith(".lovableproject.com") ||
    host.endsWith(".lovableproject-dev.com");
  if (!isPreview) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/push-sw.js", { scope: "/" })
        .catch((e) => console.warn("push-sw register failed", e));
    });
  }
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
