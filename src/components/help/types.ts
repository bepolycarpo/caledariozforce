/**
 * Tipos do sistema de ajuda contextual (Onda 6.0).
 * Conteúdo mantido separado dos componentes visuais.
 */

export type StepPlacement = "top" | "bottom" | "left" | "right" | "center";

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  /** data-help-id do elemento a destacar. Ausente = passo centralizado. */
  target?: string;
  placement?: StepPlacement;
  /** Se true e o alvo não existir, o passo é silenciosamente pulado. */
  optional?: boolean;
  actionLabel?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface HelpTopic {
  id: string;
  title: string;
  description: string;
  /** Bullets curtos "Para que serve / Como começar". */
  quickStart: string[];
  tutorialSteps?: TutorialStep[];
  faq?: FaqItem[];
  /** Versão do tutorial — incrementar apenas em mudanças significativas. */
  version: number;
}

export type HelpAnalyticsEvent =
  | "help_opened"
  | "tutorial_started"
  | "tutorial_completed"
  | "tutorial_skipped"
  | "tutorial_reset";
