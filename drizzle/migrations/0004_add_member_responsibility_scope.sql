ALTER TABLE public.member_responsibilities
  ADD COLUMN scope text NOT NULL DEFAULT 'dia_a_dia'
  CONSTRAINT member_responsibilities_scope_check
  CHECK (scope IN ('dia_a_dia', 'eventos'));