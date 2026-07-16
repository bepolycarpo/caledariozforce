REVOKE ALL ON FUNCTION public.zforce_grant_xp(uuid, integer, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.zforce_recalc_level(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_xp_on_post_finalizado() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_xp_on_operations_done() FROM PUBLIC, anon, authenticated;