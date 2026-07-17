
REVOKE ALL ON FUNCTION public.log_operational_activity(uuid, uuid, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_operational_activity_posts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_operational_activity_daily() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_operational_activity_checklist() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.operational_comments_guard() FROM PUBLIC, anon, authenticated;
