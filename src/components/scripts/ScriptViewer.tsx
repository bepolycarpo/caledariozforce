interface Props {
  content: string;
}

/**
 * Renderiza o texto importado do Google Docs preservando quebras de linha
 * e parágrafos. Só texto — nada de HTML — pra manter a superfície de risco zero.
 */
export function ScriptViewer({ content }: Props) {
  if (!content?.trim()) {
    return (
      <p className="text-sm text-muted-foreground italic">
        Nenhum conteúdo importado ainda.
      </p>
    );
  }
  return (
    <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap break-words leading-relaxed text-sm font-sans">
      {content}
    </div>
  );
}
