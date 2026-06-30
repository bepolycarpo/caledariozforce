ALTER TABLE public.notification_recipients
  ADD COLUMN IF NOT EXISTS notify_new_post boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notify_reminders boolean NOT NULL DEFAULT true;