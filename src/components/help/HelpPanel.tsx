import { useEffect } from "react";
import { RotateCcw, PlayCircle, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { trackHelpEvent } from "./help-runtime";
import type { HelpTopic } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topic: HelpTopic;
  finished: boolean;
  onStartTutorial: () => void;
  onResetTutorial: () => void;
}

export function HelpPanel({
  open,
  onOpenChange,
  topic,
  finished,
  onStartTutorial,
  onResetTutorial,
}: Props) {
  useEffect(() => {
    if (open) trackHelpEvent("help_opened", { topicId: topic.id });
  }, [open, topic.id]);

  const hasTutorial = (topic.tutorialSteps?.length ?? 0) > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="text-left">
          <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
            Ajuda
          </div>
          <SheetTitle>{topic.title}</SheetTitle>
          <SheetDescription>{topic.description}</SheetDescription>
        </SheetHeader>

        <div className="mt-5 space-y-5">
          <section aria-labelledby="help-quickstart">
            <h3 id="help-quickstart" className="text-sm font-semibold mb-2">Como começar</h3>
            <ol className="space-y-1.5 text-sm text-muted-foreground list-decimal list-inside">
              {topic.quickStart.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </section>

          {hasTutorial && (
            <>
              <Separator />
              <section className="space-y-2">
                <Button type="button" size="sm" className="w-full" onClick={onStartTutorial}>
                  <PlayCircle className="h-4 w-4 mr-1.5" />
                  {finished ? "Rever tutorial" : "Iniciar tutorial"}
                </Button>
                {finished && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      onResetTutorial();
                      trackHelpEvent("tutorial_reset", { topicId: topic.id });
                    }}
                  >
                    <RotateCcw className="h-4 w-4 mr-1.5" /> Reiniciar progresso
                  </Button>
                )}
              </section>
            </>
          )}

          {topic.faq && topic.faq.length > 0 && (
            <>
              <Separator />
              <section aria-labelledby="help-faq">
                <h3 id="help-faq" className="text-sm font-semibold mb-2">Perguntas frequentes</h3>
                <Accordion type="single" collapsible className="w-full">
                  {topic.faq.map((q, i) => (
                    <AccordionItem key={i} value={`q-${i}`}>
                      <AccordionTrigger className="text-sm text-left">{q.question}</AccordionTrigger>
                      <AccordionContent className="text-sm text-muted-foreground">
                        {q.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </section>
            </>
          )}

          <Separator />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => onOpenChange(false)}
          >
            <X className="h-4 w-4 mr-1.5" /> Fechar
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
