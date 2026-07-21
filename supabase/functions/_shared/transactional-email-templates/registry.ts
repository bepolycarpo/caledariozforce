import { template as newPost } from './new-post-notification.tsx'
import { template as postReminder } from './post-reminder.tsx'
import { template as postDeletedReport } from './post-deleted-report.tsx'
import { template as welcome } from './welcome.tsx'
import { template as scriptActorInvite } from './script-actor-invite.tsx'
import { template as dailySummary } from './daily-summary.tsx'
import { template as approvalPending } from './approval-pending.tsx'
import { template as overdueCheckinNotice } from './overdue-checkin-notice.tsx'

export interface TemplateEntry {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: (props: any) => unknown
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subject: string | ((data: any) => string)
  displayName?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  previewData?: any
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'new-post-notification': newPost,
  'post-reminder': postReminder,
  'post-deleted-report': postDeletedReport,
  'welcome': welcome,
  'script-actor-invite': scriptActorInvite,
  'daily-summary': dailySummary,
  'approval-pending': approvalPending,
  'overdue-checkin-notice': overdueCheckinNotice,
}
