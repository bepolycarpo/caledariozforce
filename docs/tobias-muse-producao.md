# Calendário ZFORCE × Tobias (Muse): produção
Destino: calendário oficial, projeto dbdegsgglguswgfqvdfd. Não é um ambiente de teste.
A integração deve permanecer desligada até o administrador conectar o Muse e verificar a conta @zforce_ofc.

## Implantação
1. Aplicar SOMENTE a migração 20261228235900_tobias_reels_production.sql no banco oficial,
   registrando a migração uma única vez. Ela cria três tabelas próprias, bucket privado e RPCs;
   não copia, apaga nem altera registros antigos do calendário.
2. Implantar a função tobias-mcp (config verify_jwt=false: autenticação Bearer própria obrigatória).
   Não enviar service_role, chaves de Meta ou outras credenciais ao Muse.
3. Publicar o frontend na hospedagem oficial somente quando a migração e a função existirem.
4. Abrir um Reel salvo, Instagram, Finalizado ou Programado, sem bloqueio, com usuário
   administrador aprovado; abrir Conexão Muse e gerar chave. A chave é mostrada apenas uma vez;
   copie para a configuração segura do Muse, nunca para prompt/chat/GitHub.
5. No Muse, configurar MCP Streamable HTTP, endpoint:
   https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/tobias-mcp
   Authorization: Bearer [chave gerada no calendário].
   Ferramentas: list_calendar_posts, get_calendar_post, list_calendar_events, list_daily_items,
   create_calendar_post, update_calendar_post, set_caption_draft, list_due_approved_posts,
   claim_post_for_publishing, mark_post_published, mark_post_error.
6. Confirmar que Muse se conectou (último acesso aparece no calendário); confirmar a conta
   Instagram @zforce_ofc e então habilitar publicações.
7. Configure o Tobias no Muse para consultar list_due_approved_posts na cadência suportada
   e obter confirmação/autorização do próprio Muse, se necessária. O horário é o do calendário
   (Brasília). Não use agendamento nativo paralelo. A cada item devido, claim uma única vez,
   baixe vídeo e capa das URLs assinadas de 15 min, valide conteúdo/formato e SHA-256, confira
   a conta Instagram e publique **somente** o vídeo/capa/legenda aprovados. Confirme o resultado
   no Instagram e reporte ID e permalink reais em mark_post_published.
   Nunca gere conteúdo substituto nem publique item sem claim. Resultado desconhecido: mark_post_error
   e interromper. Não repetir envio; aguardar conciliação humana. O retorno não é confirmação
   independente pelo calendário: é a confirmação de leitura do Instagram pelo Tobias.

## Regras
- O status Finalizado/Programado não é aprovação por si só (inclusive posts antigos já publicados).
  Admin/master ou quem tem a permissão "Autorizar Publicações" (concedida por admin/master a
  aprovados da equipe Social Media) deve anexar individualmente vídeo/capa final, revisar legenda e horário e
  confirmar que a mídia ainda não foi publicada ou agendada externamente.
- Arquivos versionados imutáveis e hash SHA-256, aprovação vinculada à versão editorial.
- Alteração relevante ou exclusão cancela/invalida uma fila ainda não reivindicada. Uma tentativa
  reivindicada/incerta bloqueia mudanças editoriais e exclusão daquele item até conciliação.
- Cancelar antes do claim; pausar ou revogar impede novos claims. Não desfaz publicação já iniciada.
- Agendar a publicação já registra a aprovação e o usuário da sessão; não há segunda aprovação.
  Conexão, chave, habilitação, pausa, revogação e conciliação são só de admin/master.
- O Tobias pode ler agenda e editar apenas rascunhos; não pode aprovar nem finalizar.
- Até 100 MB de vídeo e 10 MB de capa (limite efetivo pode ser menor no plano); upload simples.
- Não alterar automaticamente os status editoriais antigos. Fila mostra publicação real por link.
- A conexão MCP não publica diretamente na Meta: depende da conexão Instagram já existente no Muse
  e sua automação/polling. Ainda é necessário confirmar sua disponibilidade e autorização.
- Não há retentativa automática, comentários, métricas ou gerenciamento de agendamentos externos.
