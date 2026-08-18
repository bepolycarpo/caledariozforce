# Plano: Sistema de Etiquetas para Equipamentos (ZForce Ops)

Implementar um sistema de geração e impressão de etiquetas para equipamentos, permitindo identificação física imediata via QR Code e dados essenciais.

## O que será construído

1.  **Motor de Impressão (`src/lib/equipment-print.ts`)**:
    *   Um utilitário que gera uma janela de impressão sob demanda.
    *   Inclusão de um QR Code (via API externa segura) codificando o número do equipamento.
    *   Layout otimizado para etiquetas de 80mm x 40mm (padrão de impressoras térmicas/etiquetas).
    *   Estética alinhada ao design premium (Tipografia JetBrains Mono para números, acentos em Ametista).

2.  **Integração no Diálogo de Edição (`src/components/EquipmentDialog.tsx`)**:
    *   Botão "Etiqueta" para impressão rápida de itens existentes.
    *   Fluxo de automação: após cadastrar um novo equipamento, o sistema oferecerá proativamente a impressão da etiqueta via Toast.

3.  **Acesso Rápido na Listagem (`src/components/EquipmentView.tsx`)**:
    *   Adição da opção "Imprimir Etiqueta" no menu de ações rápidas (`DropdownMenu`) de cada card de equipamento.

## Detalhes Técnicos

*   **QR Code**: Utilização da API `qrserver.com` (gratuita e sem necessidade de chave) para gerar códigos QR legíveis.
*   **CSS Print**: Estilos específicos `@media print` para garantir que apenas o conteúdo da etiqueta seja impresso, sem margens indesejadas do navegador.
*   **UX**: Feedback visual via `sonner` para confirmar o sucesso e sugerir o próximo passo lógico (etiquetagem).
