
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_reason text NULL,
  ADD COLUMN IF NOT EXISTS next_action text NULL,
  ADD COLUMN IF NOT EXISTS unblock_expected_at date NULL;

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_priority_check,
  ADD CONSTRAINT posts_priority_check CHECK (priority IN ('low','normal','high','urgent'));

ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_blocked_reason_when_blocked,
  ADD CONSTRAINT posts_blocked_reason_when_blocked
    CHECK (NOT is_blocked OR (blocked_reason IS NOT NULL AND length(btrim(blocked_reason)) > 0));

ALTER TABLE public.daily_items
  ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal',
  ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS blocked_reason text NULL,
  ADD COLUMN IF NOT EXISTS next_action text NULL,
  ADD COLUMN IF NOT EXISTS unblock_expected_at date NULL;

ALTER TABLE public.daily_items
  DROP CONSTRAINT IF EXISTS daily_items_priority_check,
  ADD CONSTRAINT daily_items_priority_check CHECK (priority IN ('low','normal','high','urgent'));

ALTER TABLE public.daily_items
  DROP CONSTRAINT IF EXISTS daily_items_blocked_reason_when_blocked,
  ADD CONSTRAINT daily_items_blocked_reason_when_blocked
    CHECK (NOT is_blocked OR (blocked_reason IS NOT NULL AND length(btrim(blocked_reason)) > 0));
