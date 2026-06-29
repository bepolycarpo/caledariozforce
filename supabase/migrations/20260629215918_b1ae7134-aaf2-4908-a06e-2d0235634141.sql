-- Revoke EXECUTE on internal trigger/helper SECURITY DEFINER functions from authenticated users.
-- These functions are only intended to be invoked by triggers or by RLS policies via the SQL engine,
-- not directly by signed-in clients through the Data API.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.record_post_history() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM authenticated, anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_approved(uuid) FROM authenticated, anon, PUBLIC;