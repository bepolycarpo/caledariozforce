# Piloto Codex ZFORCE — fase 1

**Escopo:** instruções de projeto e Ponytail em modo de instruções. Não há hooks, dependências, mudança de código-fonte funcional, instalação global ou integração externa.

## Origem
- Ponytail: https://github.com/DietrichGebert/ponytail
- Original copiado sem alteração de `skills/ponytail/SKILL.md`, commit `c01848810e995f356b91dfcf5d1d24fa8c5dda67`.
- Licença MIT incluída ao lado de SKILL.md.
- Escopo local de skills no Codex: https://developers.openai.com/codex/skills

## Testar
1. Trabalhar com a branch `codex-otimizacao-fase-1` em uma cópia separada, mantendo trabalho local existente.
2. Abrir o projeto no Codex. Confirmar que AGENTS.md é carregado e que a skill Ponytail aparece no seletor de skills.
3. Antes de instalar qualquer plugin global, usar a skill local explicitamente e pedir intensidade lite: "Use a skill Ponytail em modo lite. Encontre uma alteração mínima, explique o impacto e rode verificações pertinentes. Não acione serviços externos."
4. Experimento somente leitura: localizar a implementação de prazos e datas locais e citar três testes existentes. Confirmar a origem no código.
5. Experimento de implementação: escolher um ajuste local de baixo risco, acordar critérios, executar o teste selecionado e inspecionar o diff. Parar antes de publicar ou integrar.
6. Registrar versão do Codex, modelo, esforço, resultados, tempo, e uso quando disponível. Repetir a mesma tarefa sem a skill a partir da mesma base, julgando qualidade antes de custo. Sem telemetria, registrar N/D.

## Reversão
Retornar à branch original sem sobrescrever alterações do usuário. A skill é escopo de repositório e não modifica configurações globais. Não é necessário confiar em hooks.

Não ativar a instalação nativa completa ou global sem revisar os hooks e confirmar a máquina e o escopo. Não afirmar economia de tokens antes de medições reais.
