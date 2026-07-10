
REVOKE ALL ON FUNCTION public.push_dispatch(jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_new_message() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_task_assigned() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_push_post_events() FROM PUBLIC, anon, authenticated;
