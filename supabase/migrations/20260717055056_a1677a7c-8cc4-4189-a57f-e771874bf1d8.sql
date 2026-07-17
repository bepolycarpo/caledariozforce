
CREATE TABLE public.operational_checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid REFERENCES public.posts(id) ON DELETE CASCADE,
  daily_item_id uuid REFERENCES public.daily_items(id) ON DELETE CASCADE,
  title text NOT NULL,
  is_completed boolean NOT NULL DEFAULT false,
  position integer NOT NULL DEFAULT 0,
  is_required boolean NOT NULL DEFAULT false,
  completed_at timestamptz NULL,
  completed_by uuid NULL,
  created_by uuid NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT operational_checklist_parent_xor CHECK (
    (post_id IS NOT NULL AND daily_item_id IS NULL)
    OR (post_id IS NULL AND daily_item_id IS NOT NULL)
  ),
  CONSTRAINT operational_checklist_title_not_empty CHECK (length(btrim(title)) > 0),
  CONSTRAINT operational_checklist_position_nonneg CHECK (position >= 0),
  CONSTRAINT operational_checklist_completed_consistency CHECK (
    (is_completed = false AND completed_at IS NULL AND completed_by IS NULL)
    OR (is_completed = true AND completed_at IS NOT NULL)
  )
);

CREATE INDEX idx_operational_checklist_post ON public.operational_checklist_items(post_id, position) WHERE post_id IS NOT NULL;
CREATE INDEX idx_operational_checklist_daily ON public.operational_checklist_items(daily_item_id, position) WHERE daily_item_id IS NOT NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.operational_checklist_items TO authenticated;
GRANT ALL ON public.operational_checklist_items TO service_role;

ALTER TABLE public.operational_checklist_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved read checklist items"
  ON public.operational_checklist_items FOR SELECT
  USING (public.is_approved(auth.uid()));

CREATE POLICY "Approved insert checklist items"
  ON public.operational_checklist_items FOR INSERT
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved update checklist items"
  ON public.operational_checklist_items FOR UPDATE
  USING (public.is_approved(auth.uid()))
  WITH CHECK (public.is_approved(auth.uid()));

CREATE POLICY "Approved delete checklist items"
  ON public.operational_checklist_items FOR DELETE
  USING (public.is_approved(auth.uid()));

CREATE TRIGGER trg_operational_checklist_updated_at
  BEFORE UPDATE ON public.operational_checklist_items
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.operational_checklist_items;
