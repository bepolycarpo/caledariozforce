# Plano de Implementação - Impressão de Etiquetas por Grupo

Implementar a funcionalidade de imprimir etiquetas para todos os equipamentos de uma categoria ou subcategoria específica diretamente na visão agrupada de inventário.

## Alterações Propostas

### Lógica de Impressão (`src/lib/equipment-print.ts`)
- Criar a função `printEquipmentLabelsGroup` que aceita um array de equipamentos.
- Gerar um único documento HTML contendo todas as etiquetas, otimizado para quebras de página na impressão.

### Interface do Usuário (`src/components/EquipmentView.tsx`)
- Adicionar um botão "Imprimir Todas" (ícone de impressora) nos cabeçalhos das categorias no modo de exibição agrupado.
- Adicionar a mesma funcionalidade nos cabeçalhos das subcategorias (dentro do acordeão).
- Integrar a nova função de impressão em lote.

### Design e UX
- Manter o visual limpo e minimalista das etiquetas (Nome + QR Code + ID).
- Garantir que a impressão em lote seja eficiente (uma etiqueta por página ou fluxo contínuo dependendo da impressora térmica).

## Detalhes Técnicos
- Utilizar `CSS page-break-after: always` para separar as etiquetas no documento de impressão.
- Mapear o array de equipamentos para gerar os blocos de HTML correspondentes.
