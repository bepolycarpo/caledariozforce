ALTER TABLE public.operational_checklist_items
  ADD COLUMN event_id uuid NULL REFERENCES public.events(id) ON DELETE CASCADE;

CREATE INDEX operational_checklist_items_event_id_idx
  ON public.operational_checklist_items (event_id);

ALTER TABLE public.operational_checklist_items
  DROP CONSTRAINT operational_checklist_parent_xor;

ALTER TABLE public.operational_checklist_items
  ADD CONSTRAINT operational_checklist_parent_xor
  CHECK (num_nonnulls(post_id, daily_item_id, event_id) = 1);

DROP POLICY "ops missions select" ON public.operations_missions;

CREATE POLICY "ops missions select"
  ON public.operations_missions
  FOR SELECT
  TO authenticated
  USING (public.is_approved(auth.uid()));