-- Fase 1: send-post-reminders e send-daily-summary passaram a exigir chave de
-- serviço. Os agendamentos mandavam só a chave pública (apikey); aqui passam a
-- mandar Authorization: Bearer <chave de serviço do vault>, como os outros
-- agendamentos do projeto. Procura os jobs pelo nome; se não existirem, não faz nada.
DO $migration$
DECLARE
  v_job bigint;
BEGIN
  SELECT jobid INTO v_job FROM cron.job WHERE jobname = 'send-post-reminders-every-5min';
  IF v_job IS NOT NULL THEN
    PERFORM cron.alter_job(v_job, command := $cmd$
      SELECT net.http_post(
        url := 'https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/send-post-reminders',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key')
        ),
        body := '{}'::jsonb
      ) AS request_id;
    $cmd$);
  ELSE
    RAISE NOTICE 'job send-post-reminders-every-5min não encontrado';
  END IF;

  SELECT jobid INTO v_job FROM cron.job WHERE jobname = 'send-daily-summary';
  IF v_job IS NOT NULL THEN
    PERFORM cron.alter_job(v_job, command := $cmd$
      SELECT net.http_post(
        url := 'https://dbdegsgglguswgfqvdfd.supabase.co/functions/v1/send-daily-summary',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'email_queue_service_role_key')
        ),
        body := jsonb_build_object('scheduled_at', now())
      ) AS request_id;
    $cmd$);
  ELSE
    RAISE NOTICE 'job send-daily-summary não encontrado';
  END IF;
END
$migration$;
