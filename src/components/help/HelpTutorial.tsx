import { useCallback, useMemo, useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { markTutorialCompleted, markTutorialSkipped } from "@/lib/help-storage";
import { filterAvailableSteps, trackHelpEvent } from "./help-runtime";
import type { HelpTopic } from "./types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  topic: HelpTopic;
  userId?: string | null;
  onFinished?: () => void;
}

export function HelpTutorial({ open, onOpenChange, topic, userId, onFinished }: Props) {
  const steps = useMemo(
    () => (open ? filterAvailableSteps(topic.tutorialSteps ?? []) : (topic.tutorialSteps ?? [])),
    [open, topic.tutorialSteps],
  );

  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setIndex(0);
      trackHelpEvent("tutorial_started", { topicId: topic.id, version: topic.version });
    }
  }, [open, topic.id, topic.version]);

  const total = steps.length;
  const step = steps[index];
  const isLast = index >= total - 1;

  const handleClose = useCallback(() => {
    onOpenChange(false);
    onFinished?.();
  }, [onOpenChange, onFinished]);

  const handleSkip = useCallback(() => {
    markTutorialSkipped(topic.id, topic.version, userId);
    trackHelpEvent("tutorial_skipped", { topicId: topic.id });
    handleClose();
  }, [topic.id, topic.version, userId, handleClose]);

  const handleComplete = useCallback(() => {
    markTutorialCompleted(topic.id, topic.version, userId);
    trackHelpEvent("tutorial_completed", { topicId: topic.id });
    handleClose();
  }, [topic.id, topic.version, userId, handleClose]);

  const handleNext = useCallback(() => {
    if (isLast) handleComplete();
    else setIndex((i) => Math.min(total - 1, i + 1));
  }, [isLast, total, handleComplete]);

  const handleBack = useCallback(() => {
    setIndex((i) => Math.max(0, i - 1));
  }, []);

  // Sem passos disponíveis — fecha silenciosamente
  useEffect(() => {
    if (open && total === 0) {
      markTutorialCompleted(topic.id, topic.version, userId);
      handleClose();
    }
  }, [open, total, topic.id, topic.version, userId, handleClose]);

  if (!step) return null;

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? onOpenChange(o) : handleSkip())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
            Tutorial · {index + 1} de {total}
          </div>
          <DialogTitle>{step.title}</DialogTitle>
          <DialogDescription aria-live="polite">{step.description}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button type="button" variant="ghost" size="sm" onClick={handleSkip}>
            Pular
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleBack} disabled={index === 0}>
              Voltar
            </Button>
            <Button type="button" size="sm" onClick={handleNext}>
              {isLast ? (step.actionLabel ?? "Concluir") : "Próximo"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
