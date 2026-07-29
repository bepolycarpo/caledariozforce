interface Props {
  content: string;
  contentHtml?: string | null;
}

/**
 * Renderiza o roteiro. Prefere o HTML formatado (do editor rico) quando existir;
 * fallback para texto puro preservando quebras de linha.
 */
export function ScriptViewer({ content, contentHtml }: Props) {
  const hasHtml = !!contentHtml && contentHtml.trim().length > 0;
  const hasText = !!content?.trim();

  if (!hasHtml && !hasText) {
    return (
      <p className="text-sm text-muted-foreground italic">
        Nenhum conteúdo importado ainda.
      </p>
    );
  }

  if (hasHtml) {
    return (
      <div
        className="prose prose-sm dark:prose-invert max-w-none break-words leading-relaxed text-sm font-sans"
        dangerouslySetInnerHTML={{ __html: contentHtml! }}
      />
    );
  }

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap break-words leading-relaxed text-sm font-sans">
      {content}
    </div>
  );
}
