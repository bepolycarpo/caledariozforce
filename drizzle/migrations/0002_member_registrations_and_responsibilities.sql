CREATE TABLE public.member_registrations (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  preferred_name text,
  nickname text,
  birth_date date,
  phone text,
  email text,
  address_zip text,
  address_street text,
  address_number text,
  address_complement text,
  address_district text,
  address_city text,
  address_state text,
  instagram text,
  emergency_name text,
  emergency_phone text,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_registrations TO authenticated;
GRANT ALL ON public.member_registrations TO service_role;

ALTER TABLE public.member_registrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "member registrations select own or admin"
  ON public.member_registrations FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "member registrations insert own"
  ON public.member_registrations FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "member registrations update own"
  ON public.member_registrations FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY "member registrations delete admin"
  ON public.member_registrations FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER update_member_registrations_updated_at
  BEFORE UPDATE ON public.member_registrations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.member_responsibilities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX member_responsibilities_user_id_idx ON public.member_responsibilities (user_id);
CREATE INDEX member_responsibilities_created_by_idx ON public.member_responsibilities (created_by);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.member_responsibilities TO authenticated;
GRANT ALL ON public.member_responsibilities TO service_role;

ALTER TABLE public.member_responsibilities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "member responsibilities select approved"
  ON public.member_responsibilities FOR SELECT TO authenticated
  USING ((select public.is_approved((select auth.uid()))));

CREATE POLICY "member responsibilities insert admin"
  ON public.member_responsibilities FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "member responsibilities update admin"
  ON public.member_responsibilities FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "member responsibilities delete admin"
  ON public.member_responsibilities FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE TRIGGER update_member_responsibilities_updated_at
  BEFORE UPDATE ON public.member_responsibilities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();