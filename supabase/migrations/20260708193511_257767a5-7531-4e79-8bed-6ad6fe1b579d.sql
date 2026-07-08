
CREATE OR REPLACE FUNCTION public.get_or_create_direct_conversation(_other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me uuid := auth.uid();
  v_conv uuid;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF _other_user_id IS NULL OR _other_user_id = v_me THEN
    RAISE EXCEPTION 'Invalid recipient' USING ERRCODE = '22023';
  END IF;
  IF NOT public.is_approved(v_me) THEN
    RAISE EXCEPTION 'User not approved' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_approved(_other_user_id) THEN
    RAISE EXCEPTION 'Recipient not approved' USING ERRCODE = '42501';
  END IF;

  -- Try to reuse an existing 1-1 conversation between the two users
  SELECT a.conversation_id INTO v_conv
  FROM public.conversation_participants a
  JOIN public.conversation_participants b
    ON b.conversation_id = a.conversation_id AND b.user_id = _other_user_id
  WHERE a.user_id = v_me
  LIMIT 1;

  IF v_conv IS NOT NULL THEN
    RETURN v_conv;
  END IF;

  INSERT INTO public.conversations DEFAULT VALUES RETURNING id INTO v_conv;
  INSERT INTO public.conversation_participants (conversation_id, user_id)
  VALUES (v_conv, v_me), (v_conv, _other_user_id);

  RETURN v_conv;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.get_or_create_direct_conversation(uuid) TO authenticated;
