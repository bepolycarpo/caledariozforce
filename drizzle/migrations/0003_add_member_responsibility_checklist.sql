ALTER TABLE public.member_responsibilities
  ADD COLUMN checked_at timestamptz NULL,
  ADD COLUMN checked_by uuid NULL REFERENCES auth.users(id);

CREATE OR REPLACE FUNCTION public.toggle_member_responsibility(_id uuid, _checked boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.member_responsibilities
  SET
    checked_at = CASE WHEN _checked THEN now() ELSE NULL END,
    checked_by = CASE WHEN _checked THEN auth.uid() ELSE NULL END
  WHERE id = _id
    AND (
      user_id = auth.uid()
      OR public.has_role(auth.uid(), 'admin')
    );

  IF NOT FOUND THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_member_responsibility(uuid, boolean) TO authenticated;