
REVOKE EXECUTE ON FUNCTION public.content_ideas_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.content_ideas_insert_guard() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_idea_from_post() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_idea_on_post_delete() FROM PUBLIC, anon, authenticated;
