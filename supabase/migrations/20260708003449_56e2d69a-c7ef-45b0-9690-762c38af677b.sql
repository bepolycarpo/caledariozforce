-- Enum for contact categories
CREATE TYPE public.contact_category AS ENUM ('loja','cosplayer','fornecedor','midia','evento','outro');

CREATE TABLE public.contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.contact_category NOT NULL DEFAULT 'outro',
  name text NOT NULL,
  nickname text,
  store_type text,
  phone text,
  whatsapp text,
  email text,
  instagram text,
  tiktok text,
  youtube text,
  facebook text,
  website text,
  address text,
  city text,
  state text,
  country text DEFAULT 'Brasil',
  tags text[] NOT NULL DEFAULT '{}',
  notes text,
  rating smallint CHECK (rating IS NULL OR (rating BETWEEN 1 AND 5)),
  photo_url text,
  is_favorite boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.contacts TO authenticated;
GRANT ALL ON public.contacts TO service_role;

ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved users can view contacts"
  ON public.contacts FOR SELECT TO authenticated
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved users can insert contacts"
  ON public.contacts FOR INSERT TO authenticated
  WITH CHECK (public.is_approved(auth.uid()) AND created_by = auth.uid());

CREATE POLICY "Approved users can update contacts"
  ON public.contacts FOR UPDATE TO authenticated
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Creators or admins can delete contacts"
  ON public.contacts FOR DELETE TO authenticated
  USING (created_by = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER contacts_set_updated_at
  BEFORE UPDATE ON public.contacts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX contacts_category_idx ON public.contacts (category);
CREATE INDEX contacts_name_idx ON public.contacts (lower(name));
CREATE INDEX contacts_city_idx ON public.contacts (city);
CREATE INDEX contacts_tags_idx ON public.contacts USING GIN (tags);