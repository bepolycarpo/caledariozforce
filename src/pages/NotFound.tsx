import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import { createLogger } from "@/lib/logger";

const log = createLogger("not-found");

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    log.warn("rota inexistente", location.pathname);

    const prevTitle = document.title;
    document.title = "Página não encontrada — Calendário ZFORCE";

    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement | HTMLLinkElement>(selector);
      const created = !el;
      if (!el) {
        if (selector.startsWith("link")) {
          el = document.createElement("link");
          (el as HTMLLinkElement).rel = "canonical";
        } else {
          el = document.createElement("meta");
          const nameMatch = selector.match(/\[name="([^"]+)"\]/);
          const propMatch = selector.match(/\[property="([^"]+)"\]/);
          if (nameMatch) (el as HTMLMetaElement).name = nameMatch[1];
          if (propMatch) (el as HTMLMetaElement).setAttribute("property", propMatch[1]);
        }
        document.head.appendChild(el);
      }
      const prev = el.getAttribute(attr);
      el.setAttribute(attr, value);
      return { el: el!, prev, created };
    };

    const changes = [
      setMeta('meta[name="description"]', "content", "A página que você tentou acessar não existe. Volte ao calendário editorial colaborativo Calendário ZFORCE."),
      setMeta('meta[name="robots"]', "content", "noindex"),
      setMeta('link[rel="canonical"]', "href", "https://agendazforce.com/"),
      setMeta('meta[property="og:title"]', "content", "Página não encontrada — Calendário ZFORCE"),
      setMeta('meta[property="og:description"]', "content", "A página que você tentou acessar não existe."),
      setMeta('meta[property="og:url"]', "content", `https://agendazforce.com${location.pathname}`),
    ];

    return () => {
      document.title = prevTitle;
      changes.forEach(({ el, prev, created }) => {
        if (created) el.remove();
        else if (prev !== null) {
          const attr = el.tagName === "LINK" ? "href" : "content";
          el.setAttribute(attr, prev);
        }
      });
    };
  }, [location.pathname]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted">
      <div className="text-center">
        <h1 className="mb-4 text-4xl font-bold text-foreground">404</h1>
        <p className="mb-4 text-xl text-foreground">Página não encontrada</p>
        <a href="/" className="text-primary underline hover:text-primary/90">
          Voltar para o início
        </a>
      </div>
    </main>
  );
};

export default NotFound;
