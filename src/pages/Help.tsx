import { useMemo, useState } from "react";
import { BackHomeButtons } from "@/components/BackHomeButtons";
import { Link } from "react-router-dom";
import { ArrowLeft, Search, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { HELP_TOPICS } from "@/components/help";
import { useHelp } from "@/components/help/use-help";
import { HelpPanel } from "@/components/help/HelpPanel";
import { HelpTutorial } from "@/components/help/HelpTutorial";

/**
 * Central de Ajuda — reúne todos os tópicos disponíveis.
 * Filtro textual local sobre títulos e perguntas.
 */
export default function Help() {
  const [query, setQuery] = useState("");
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_TOPICS;
    return HELP_TOPICS.filter((t) => {
      if (t.title.toLowerCase().includes(q)) return true;
      if (t.description.toLowerCase().includes(q)) return true;
      if (t.quickStart.some((s) => s.toLowerCase().includes(q))) return true;
      if (t.faq?.some((f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [query]);

  const active = useHelp(activeTopicId ?? "help-center");

  return (
    <main className="min-h-dvh bg-background">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        <header className="flex items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link to="/" aria-label="Voltar"><ArrowLeft className="h-4 w-4 mr-1.5" /> Voltar</Link>
          </Button>
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-primary" aria-hidden />
            <h1 className="text-xl sm:text-2xl font-bold">Central de Ajuda</h1>
          </div>
          <div className="w-16" />
        </header>

        <p className="text-sm text-muted-foreground">
          Aprenda como usar cada área do Agenda ZFORCE. Escolha um tópico para abrir o guia rápido, iniciar um tutorial ou consultar as dúvidas frequentes.
        </p>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por tela ou pergunta…"
            className="pl-9"
            aria-label="Buscar ajuda"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            Nada encontrado para "{query}".
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {filtered.map((t) => (
              <AccordionItem key={t.id} value={t.id}>
                <AccordionTrigger className="text-left">
                  <div>
                    <div className="font-semibold">{t.title}</div>
                    <div className="text-xs text-muted-foreground font-normal">{t.description}</div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ol className="space-y-1.5 text-sm text-muted-foreground list-decimal list-inside">
                    {t.quickStart.map((s, i) => <li key={i}>{s}</li>)}
                  </ol>
                  <div className="mt-3">
                    <Button size="sm" variant="outline" onClick={() => {
                      setActiveTopicId(t.id);
                      // abre o painel no próximo tick para garantir montagem
                      setTimeout(() => active.setPanelOpen(true), 0);
                    }}>
                      Abrir ajuda completa
                    </Button>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>

      {active.topic && (
        <>
          <HelpPanel
            open={active.panelOpen}
            onOpenChange={active.setPanelOpen}
            topic={active.topic}
            finished={active.finished}
            onStartTutorial={active.startTutorial}
            onResetTutorial={active.resetTutorial}
          />
          <HelpTutorial
            open={active.tutorialOpen}
            onOpenChange={active.setTutorialOpen}
            topic={active.topic}
            userId={active.userId}
            onFinished={active.onTutorialClose}
          />
        </>
      )}
    </main>
  );
}
