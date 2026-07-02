CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_count int;
  v_name text;
  v_gcal text;
  v_phone text;
BEGIN
  v_name := COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1));
  v_gcal := NULLIF(trim(NEW.raw_user_meta_data->>'google_calendar_email'), '');
  v_phone := NULLIF(trim(NEW.raw_user_meta_data->>'phone'), '');
  SELECT count(*) INTO v_count FROM public.profiles;
  INSERT INTO public.profiles (id, email, display_name, approved, google_calendar_email, phone)
    VALUES (NEW.id, NEW.email, v_name, true, v_gcal, v_phone);
  IF v_count = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'member');
  END IF;
  RETURN NEW;
END;
$function$;