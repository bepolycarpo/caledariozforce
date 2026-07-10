CREATE OR REPLACE FUNCTION public.admin_list_profiles()
RETURNS TABLE(
  id uuid,
  email text,
  display_name text,
  approved boolean,
  created_at timestamptz,
  google_calendar_email text,
  phone text,
  avatar_url text,
  bio text
)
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
    SELECT p.id, p.email, p.display_name, p.approved, p.created_at,
           p.google_calendar_email, p.phone, p.avatar_url, p.bio
    FROM public.profiles p
    ORDER BY p.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_profiles() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_list_profiles() TO authenticated;