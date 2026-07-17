import { useMemo, useState, useCallback, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getHelpTopic } from "./help-content";
import type { HelpTopic } from "./types";
import { isTutorialFinished, resetTutorialProgress } from "@/lib/help-storage";

/**
 * Hook único do sistema de ajuda: resolve o tópico, controla o painel
 * e expõe utilitários para iniciar/resetar o tutorial.
 */
export function useHelp(topicId: string) {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const topic: HelpTopic | undefined = useMemo(() => getHelpTopic(topicId), [topicId]);

  const [panelOpen, setPanelOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [finished, setFinished] = useState<boolean>(() =>
    topic ? isTutorialFinished(topic.id, topic.version, userId) : false,
  );

  useEffect(() => {
    if (!topic) return;
    setFinished(isTutorialFinished(topic.id, topic.version, userId));
  }, [topic, userId]);

  const startTutorial = useCallback(() => {
    if (!topic?.tutorialSteps?.length) return;
    setPanelOpen(false);
    setTutorialOpen(true);
  }, [topic]);

  const resetTutorial = useCallback(() => {
    if (!topic) return;
    resetTutorialProgress(topic.id, topic.version, userId);
    setFinished(false);
  }, [topic, userId]);

  const onTutorialClose = useCallback(() => {
    if (!topic) return;
    setTutorialOpen(false);
    setFinished(isTutorialFinished(topic.id, topic.version, userId));
  }, [topic, userId]);

  return {
    topic,
    userId,
    panelOpen,
    setPanelOpen,
    tutorialOpen,
    setTutorialOpen,
    startTutorial,
    resetTutorial,
    onTutorialClose,
    finished,
  };
}
