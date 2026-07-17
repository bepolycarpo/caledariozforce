import { HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useHelp } from "./use-help";
import { HelpPanel } from "./HelpPanel";
import { HelpTutorial } from "./HelpTutorial";

interface Props {
  topicId: string;
  /** Mostra texto ao lado do ícone quando houver espaço (desktop). */
  showLabel?: boolean;
  className?: string;
}

/**
 * Botão contextual de ajuda. Não navega — abre um painel lateral com
 * guia rápido, tutorial e FAQ do tópico atual.
 */
export function HelpButton({ topicId, showLabel = true, className }: Props) {
  const help = useHelp(topicId);

  if (!help.topic) return null;

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size={showLabel ? "sm" : "icon"}
            onClick={() => help.setPanelOpen(true)}
            aria-label={`Abrir ajuda: ${help.topic.title}`}
            className={className}
          >
            <HelpCircle className={showLabel ? "h-4 w-4 mr-1.5" : "h-4 w-4"} aria-hidden />
            {showLabel && <span className="hidden md:inline">Ajuda</span>}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Abrir ajuda desta tela</TooltipContent>
      </Tooltip>

      <HelpPanel
        open={help.panelOpen}
        onOpenChange={help.setPanelOpen}
        topic={help.topic}
        finished={help.finished}
        onStartTutorial={help.startTutorial}
        onResetTutorial={help.resetTutorial}
      />
      <HelpTutorial
        open={help.tutorialOpen}
        onOpenChange={help.setTutorialOpen}
        topic={help.topic}
        userId={help.userId}
        onFinished={help.onTutorialClose}
      />
    </>
  );
}
