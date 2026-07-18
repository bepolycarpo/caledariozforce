-- Hide sensitive contact fields from broad "approved users read approved profiles" access.
-- Own contact info remains readable via public.get_my_contact(); admins read via admin_list_profiles / admin_get_user_contact.
REVOKE SELECT (phone, google_calendar_email) ON public.profiles FROM anon, authenticated;

-- Prevent unauthenticated callers from invoking SECURITY DEFINER functions.
REVOKE EXECUTE ON FUNCTION public.claim_daily_xp() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.set_my_guild_task_status(uuid, text) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_xp_on_guild_task_completed() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.trg_push_guild_task_assigned() FROM anon, PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_daily_xp() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_my_guild_task_status(uuid, text) TO authenticated;