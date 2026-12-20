/**
 * Logotipo oficial ZFORCE em vetor (arquivos do Manual de Marca).
 * Tema claro: versão colorida. Tema escuro: versão branca, que tem contraste
 * sobre o Preto Lobby. Manual: abaixo de 110 px de largura, usar só o brasão.
 */
interface Props {
  className?: string;
}

export function BrandLogo({ className = "h-9 w-auto" }: Props) {
  return (
    <>
      <img src="/brand/zforce-logo.svg" alt="ZFORCE" className={`${className} block dark:hidden`} width={757} height={158} decoding="async" />
      <img src="/brand/zforce-logo-branco.svg" alt="ZFORCE" className={`${className} hidden dark:block`} width={757} height={158} decoding="async" />
    </>
  );
}
