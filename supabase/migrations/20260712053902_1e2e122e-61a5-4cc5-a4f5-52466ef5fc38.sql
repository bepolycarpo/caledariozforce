ALTER TABLE public.notification_recipients
  ADD COLUMN IF NOT EXISTS notify_daily_summary boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_approval_pending boolean NOT NULL DEFAULT true;