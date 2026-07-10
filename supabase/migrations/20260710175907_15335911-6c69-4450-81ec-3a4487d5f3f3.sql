-- Restrict PII (phone, google_calendar_email) on profiles to owner/admin only.
-- Create a directory view without PII for approved-user browsing.

DROP POLICY IF EXISTS "Approved users read approved profiles" ON public.profiles;

CREATE OR REPLACE VIEW public.profiles_directory
WITH (security_invoker = off) AS
SELECT id, display_name, avatar_url, bio, email, approved
FROM public.profiles
WHERE approved = true;

GRANT SELECT ON public.profiles_directory TO authenticated;