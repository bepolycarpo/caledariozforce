# Calendário ZFORCE × Tobias (Muse) — fase 1, exclusivamente teste

Esta branch implementa **ensaio**, não publicação. O Instagram @zforce_ofc não é chamado
por nenhuma função daqui. O Muse deve manter a sua conexão atual com Instagram desligada
para esta tarefa de teste. Nenhum token Meta deve ser colocado no calendário.

## Diagnóstico do repositório

- Repositório público: bepolycarpo/caledariozforce (grafia confirmada).
- MCP existente: `src/lib/mcp/index.ts` e função gerada `supabase/functions/mcp/index.ts`.
  Usa OAuth com emissor do Supabase e acesso em nome do usuário (RLS). Expõe
  list_posts, create_post, update_post, list_events, create_event.
  O código sugere o endpoint /functions/v1/mcp do projeto atual, mas o funcionamento
  remoto e a compatibilidade OAuth com Muse não foram testados. Não abrir esse endpoint
  de produção para o Muse neste ensaio.
- O calendário já tem posts, events, daily_items, profiles e user_roles.
  Os status reais dos posts são para_comecar, para_reparar, para_gravar, para_editar,
  criando_arte, para_revisar, editado, separado, programado e finalizado.
- Há tabelas social_posts/social_accounts/publish_logs, mas não foi localizada uma
  função de publicação Instagram no inventário de Edge Functions. Não assumir que
  tokens ou permissões Meta estão ativos no calendário.
- A nova fila é separada da interface antiga de status. O campo completed e o status
  do post não são aprovação, e o resultado simulated nunca marca o post como publicado.

## Arquitetura e trava

`tobias-mcp-test` é um MCP stateless Streamable HTTP (POST JSON, GET retorna 405).
Exige chave exclusiva no header Authorization: Bearer, autenticação própria e
projeto Supabase separado. O ID do projeto atualmente utilizado pelo calendário é
explicitamente recusado. Nenhum segredo é devolvido em tools/list ou logs da função.
A chave de serviço fica no servidor, nunca no Muse. Somente itens sintéticos com
título começando por `[TESTE TOBIAS] ` são listados/editados pela ponte. O agente
consegue criar rascunhos, não finalizá-los nem aprová-los.

Na tela de edição, a seção de ensaio só aparece para administrador/master aprovado,
em projeto de teste habilitado, Reel não bloqueado, com plataforma Instagram e status
finalizado/programado **salvo**. O aprovador seleciona um vídeo final e uma capa,
revisa a legenda salva, confirma explicitamente e escolhe simular agora ou agendar.
A data/hora do ensaio é separada da data/hora editorial; utiliza Brasília (-03:00 neste período).
Para reagendar/antecipar é preciso confirmar novamente e anexar a mídia novamente.
Aprovação vincula a revisão, post_version, legenda, arquivos privados imutáveis,
seus hashes SHA-256, aprovador, horário e dry_run. A confirmação humana é feita no
calendário, nunca pelo agente. Qualquer edição salva do post invalida a aprovação.
Apenas o serviço pode reivindicar um item devido, por RPC transacional; a tentativa
é única, não é recuperada automaticamente e é auditada. A mídia usa URLs assinadas
de 15 minutos. Após download, o Tobias deve inspecionar formato e hashes; se divergir,
registrar erro. O resultado final aceita apenas simulação ou erro. Nenhuma ferramenta
aceita um ID de mídia Instagram ou estado publicado.
Uma reivindicação perdida ou erro incerto deve ser investigado manualmente; não repetir.

## Implantação em ambiente separado (pendente)

1. Bê deve escolher/criar um projeto Supabase de **teste**, com acesso administrativo,
   sem dados, destinatários, tokens ou automações de produção. Uma branch Git não é
   um banco separado. Não usar o Supabase atual. Revisar migrations históricas, cron,
   funções de e-mail/push e webhooks antes de montar o esquema em staging; não clonar
   credenciais nem contatos reais. A migração desta branch depende de posts,
   profiles, user_roles, storage, is_approved e has_role, no esquema atual do app.
2. Confirmar o ID e o host do projeto de teste. Aplicar a migração
   `20261228223000_tobias_reels_dry_run.sql` somente nesse projeto. Validar as RLS,
   dono das funções e privilégios em staging. Criar um usuário **de teste** administrador
   aprovado usando o fluxo de autenticação do projeto.
3. Hospedar o frontend desta branch em staging com a URL e chave publicável do projeto
   de teste, VITE_SUPABASE_PROJECT_ID correspondente e VITE_TOBIAS_TEST_ENABLED=true.
   Sem esses valores a seção fica oculta. Não alterar as variáveis do site oficial.
4. No painel de Secrets do projeto de teste, configurar TOBIAS_TEST_PROJECT_REF com o
   ID de teste, TOBIAS_TEST_ENABLED=true e TOBIAS_TEST_API_KEY com chave aleatória
   de pelo menos 32 caracteres (recomendado 32 bytes aleatórios em hexadecimal).
   Não inserir a chave no Git, prompt, chat ou URL. O edge usa os secrets padrão de
   SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY; exige URL canônica https://REF.supabase.co.
   Deploy **somente** da função tobias-mcp-test para REF de teste, com verify_jwt=false
   (autenticação dedicada obrigatória implementada no handler). Não deploy de outras funções.
5. No Muse, criar conexão MCP personalizada, Streamable HTTP, endpoint
   https://REF_DE_TESTE.supabase.co/functions/v1/tobias-mcp-test
   e header Authorization: Bearer (valor fornecido pelo Bê na página segura). Registrar
   apenas o host de teste; se downloads assinados precisarem de host extra, revisar
   o host antes de autorizar. Não usar service_role como chave do Muse.
   A URL acima é um modelo, **não é um endpoint ativo**.
6. Rever as tools expostas e autorizar apenas as necessárias:
   - list_test_posts, get_test_post, list_test_events, list_test_daily_items
   - create_test_post, update_test_post, set_test_caption_draft
   - list_due_approved_trials, claim_trial, finish_trial
   Os schemas completos são anunciados por tools/list. O agente não pode aprovar,
   cancelar, reagendar ou publicar; cancelar/reagendar é ação humana no app.
7. Primeiro teste: listar os itens de teste e criar um rascunho; alterar legenda;
   confirmar visualmente no calendário. Criar um Reel de teste finalizado, Instagram,
   não bloqueado. Gerar arquivos sintéticos silenciosos com
   `bash tests/create-tobias-fixtures.sh /tmp/tobias-fixtures` e anexar os dois.
   Conferir prévias e aprovar no calendário. Rodar list_due_approved_trials;
   claim_trial com id/revision; baixar os dois arquivos; conferir conteúdo e comparar
   SHA-256 com os hashes recebidos, enviar finish_trial (não Instagram). Conferir
   estado simulado no app. Testar cancelamento antes do claim, alteração de legenda
   depois da aprovação, horário futuro, segundo claim concorrente e hash inválido.
   Certificar-se de que nenhum evento chega ao Instagram.
8. Limpar arquivos de teste órfãos via administração do Storage (não por cliente).
   Monitorar ensaios claimed sem retorno. Nenhuma compensação automática foi criada.

## Testes e limites desta entrega

- `node --test tests/tobias-mcp-test.test.mjs`: 12 testes offline de protocolo,
  autenticação, validação de inputs e simulação com executor em memória.
  Não são testes de RPC/Postgres, não comprovam integração real com Muse.
- Gerador de vídeo/capa sintéticos executado localmente; SHA-256 conferidos.
- O checkout integral, build do app, execução da migração, testes de RLS/concorrência
  real e validação de ponta a ponta com Muse dependem do ambiente de teste.
- Sem polling ativo. Tobias possui polling segundo o diagnóstico, mas não sabemos
  se a autorização humana persistida substitui as confirmações do Muse.
- Sem publicação real, agendamento nativo, comentários, métricas, integração de
  checklists por escrita, nem alteração de eventos por esta nova ponte.
  Acesso operacional a dados reais e qualquer automação/publicação requer
  nova revisão, ambiente autorizado, reconciliação de duplicados e aprovação.
- O upload simples é usado no piloto; arquivos maiores podem precisar de upload
  resumível e limites do plano. O limite nominal do bucket é 100 MB para vídeo
  e 10 MB para capa validado na aprovação. O limite efetivo no projeto deve ser conferido.
- Aprovação muda para inválida inclusive em alterações não editoriais do post:
  comportamento conservador para o piloto, a ser refinado antes de produção.
