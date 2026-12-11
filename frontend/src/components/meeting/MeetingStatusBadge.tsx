import { useTranslation } from 'react-i18next'
import type { Meeting } from '@/api/types'
import { Badge, type BadgeVariant } from '@/components/ui/badge'

/**
 * Badge du statut d'une réunion (Figma › Meetings › colonne Status).
 * Rouge plein = enregistrement en cours (seul usage du rouge « live », charte).
 */
const variants: Record<Meeting['status'], BadgeVariant> = {
  recording: 'live',
  scheduled: 'neutral',
  to_review: 'warning',
  finalizing: 'info',
  validated: 'success',
  failed: 'error',
}

export function MeetingStatusBadge({ meeting }: { meeting: Meeting }) {
  const { t } = useTranslation()
  return (
    <Badge variant={variants[meeting.status]}>
      {meeting.status === 'recording' && (
        <span className="size-1.5 animate-pulse rounded-full bg-surface" aria-hidden />
      )}
      {t(`meetings.status.${meeting.status}`, {
        count: meeting.blocksToReview ?? 0,
        progress: meeting.progress ?? 0,
      })}
    </Badge>
  )
}
