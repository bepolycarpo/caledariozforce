CREATE OR REPLACE FUNCTION public.zforce_recalc_level(_xp integer)
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT GREATEST(1, floor(sqrt(GREATEST(_xp,0)::numeric / 100))::int + 1) $function$;