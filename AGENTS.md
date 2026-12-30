# AGENTS.md — Calendário ZFORCE

## Escopo e objetivo
- Manter o calendário editorial colaborativo em React 18, TypeScript, Vite, Tailwind/shadcn e Supabase/Lovable Cloud. Português brasileiro; nome da marca: ZFORCE.
- Resolva a tarefa com o menor diff **correto, completo e legível**; reaproveite componentes e utilidades existentes. Não introduza dependências ou abstrações sem necessidade.
- Antes de editar, confira `git status`, README, scripts e as instruções mais específicas da pasta. Preserve trabalho preexistente. Se a tarefa for ampla, divida em etapas verificáveis e explicite critérios de aceitação.
- Use a skill local Ponytail, preferencialmente em modo lite no piloto. Ela complementa estas regras, não as substitui. Não instale hooks, extensões ou provedores externos sem autorização.

## Estrutura
- `src/pages/`: telas; `src/components/`: componentes; `src/components/ui/`: primitivos shadcn.
- `src/hooks/`: acesso aos dados e providers compartilhados; `src/lib/`: regras e utilidades puras com testes.
- `src/integrations/`: integrações; `supabase/functions/`: edge functions; `supabase/migrations/` e `drizzle/migrations/`: alterações de banco.
- `docs/tobias-muse-producao.md`: contrato e implantação da integração de publicação. Leia antes de tocar em Muse/Tobias, Reels ou permissões relacionadas.

## Convenções obrigatórias
- Datas de calendário no fuso local usando `localDateISO`; nunca usar `toISOString().slice(0, 10)` para datas locais.
- Consultas grandes do Supabase com `fetchAllRows` para lidar com o limite de 1.000 linhas.
- Funções agendadas protegem o cabeçalho `x-cron-secret` por secret `CRON_SECRET`. Nunca exponha o valor.
- Logs passam por `createLogger` de `src/lib/logger.ts`. Não registre tokens, segredos, dados pessoais ou conteúdo sensível.
- Preserve autenticação, autorização, RLS, validação, tratamento de falhas, acessibilidade, contratos públicos e compatibilidade.

## Verificação local
Use um gerenciador de pacotes consistente com os lockfiles existentes.
- Instalação limpa: `bun install --frozen-lockfile` (CI) ou `npm ci` com package-lock; não modifique dependências desnecessariamente.
- Desenvolvimento: `bun run dev` ou `npm run dev` (README informa localhost:8080).
- Testes: `bun run test` ou `npm test` (Vitest + Testing Library, jsdom). Para um arquivo específico: `bun run test -- src/lib/NOME.test.ts`.
- Lint: `bun run lint` ou `npm run lint`.
- Build: `bun run build` ou `npm run build`.
- Teste caminhos normal, erro e bordas pertinentes. Para lógica não trivial, escreva ou atualize o teste diretamente relacionado. Não silencie falhas para declarar sucesso.
- Não simule sucesso. Se dependências, ambiente, autorização ou serviços impedirem validação, descreva exatamente a limitação. Não há comando E2E separado declarado no package.json; solicite confirmação antes de testes que usem serviços reais.

## Segurança e produção
- Nunca inclua chaves, tokens, service_role, credenciais, URLs assinadas ou segredos reais em código, prompts, commits ou logs. O README identifica o .env do frontend como configuração pública; não adicione segredos nesse arquivo.
- Não rode migrações, publique, dispare notificações/Reels, acione integrações reais, nem altere configurações de produção sem autorização específica.
- Para publicação Tobias/Muse: Finalizado ou Programado sozinho não autoriza uma postagem; preserve aprovação da versão editorial, identidade e permissões atuais, claim único, idempotência e conciliação humana de resultado incerto, conforme a documentação do projeto. Não faça retentativa automática de publicação desconhecida.
- Não conecte provedores externos de IA nem envie conteúdo do repositório a terceiros sem autorização explícita.
- Lovable sincroniza com `main`; alterações piloto ficam em branch isolada. Não faça push para `main`, merge, deploy ou publicação sem aprovação.

## Entrega
Informe somente o necessário: alterações, arquivos/linhas pertinentes, resultados reais dos testes e build, riscos e pendências. Informe o que não verificou. Não declare economia de tokens sem medição comparável.
