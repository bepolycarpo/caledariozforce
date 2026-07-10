-- Undo prior attempt
DROP VIEW IF EXISTS public.profiles_directory;

-- Restore broad read of non-PII columns for approved users
CREATE POLICY "Approved users read approved profiles"
ON public.profiles FOR SELECT
USING ((approved = true) AND public.is_approved(auth.uid()));

-- Block direct reads of sensitive PII columns from all client roles.
REVOKE SELECT (phone, google_calendar_email) ON public.profiles FROM authenticated;
REVOKE SELECT (phone, google_calendar_email) ON public.profiles FROM anon;

-- Owner-only RPC to fetch own contact info
CREATE OR REPLACE FUNCTION public.get_my_contact()
RETURNS TABLE(phone text, google_calendar_email text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.phone, p.google_calendar_email
  FROM public.profiles p
  WHERE p.id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.get_my_contact() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_contact() TO authenticated;

-- Admin-only RPC to fetch another user's contact info
CREATE OR REPLACE FUNCTION public.admin_get_user_contact(_user_id uuid)
RETURNS TABLE(phone text, google_calendar_email text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin'::app_role) THEN
    RAISE EXCEPTION 'Admins only' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT p.phone, p.google_calendar_email
    FROM public.profiles p
    WHERE p.id = _user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_user_contact(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_get_user_contact(uuid) TO authenticated;