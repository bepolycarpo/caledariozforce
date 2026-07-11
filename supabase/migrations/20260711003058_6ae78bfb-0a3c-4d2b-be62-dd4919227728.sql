
-- 1. important_links: restrict UPDATE/DELETE to creator or admin
DROP POLICY IF EXISTS "Approved users can update important links" ON public.important_links;
DROP POLICY IF EXISTS "Approved users can delete important links" ON public.important_links;

CREATE POLICY "Creator or admin can update important links"
  ON public.important_links FOR UPDATE TO authenticated
  USING ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Creator or admin can delete important links"
  ON public.important_links FOR DELETE TO authenticated
  USING ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role));

-- 2. rpg_missions: restrict UPDATE to creator or admin
DROP POLICY IF EXISTS "Approved users can update missions" ON public.rpg_missions;

CREATE POLICY "Creator or admin can update missions"
  ON public.rpg_missions FOR UPDATE TO authenticated
  USING ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role));

-- 3. z_news_items: restrict UPDATE/DELETE to creator or admin
DROP POLICY IF EXISTS "Approved users can update z_news_items" ON public.z_news_items;
DROP POLICY IF EXISTS "Approved users can delete z_news_items" ON public.z_news_items;

CREATE POLICY "Creator or admin can update z_news_items"
  ON public.z_news_items FOR UPDATE TO authenticated
  USING ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Creator or admin can delete z_news_items"
  ON public.z_news_items FOR DELETE TO authenticated
  USING ((created_by = auth.uid()) OR public.has_role(auth.uid(), 'admin'::app_role));

-- 4. Revoke EXECUTE from anon/public on SECURITY DEFINER functions that must be authenticated
REVOKE EXECUTE ON FUNCTION public.get_my_contact() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_get_user_contact(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.admin_list_profiles() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.email_queue_dispatch() FROM anon, PUBLIC, authenticated;
REVOKE EXECUTE ON FUNCTION public.push_dispatch(jsonb) FROM anon, PUBLIC, authenticated;

GRANT EXECUTE ON FUNCTION public.get_my_contact() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_user_contact(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.email_queue_dispatch() TO service_role;
GRANT EXECUTE ON FUNCTION public.push_dispatch(jsonb) TO service_role;
