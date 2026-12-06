import type { Participant } from '@/api/types'
import { initials } from '@/lib/utils'
import { solidBg } from './colors'

/**
 * Pile d'avatars des participants (24 px, bordure blanche, légèrement superposés)
 * suivie de « +N » au-delà de `max`. La liste complète des noms est lue par les
 * lecteurs d'écran et affichée au survol.
 */
export function ParticipantAvatars({ participants, max = 4 }: { participants: Participant[]; max?: number }) {
  const shown = participants.slice(0, max)
  const rest = participants.length - shown.length
  const names = participants.map((p) => p.name).join(', ')

  return (
    <span className="inline-flex items-center" title={names}>
      <span className="sr-only">{names}</span>
      {shown.map((p) => (
        <span
          key={p.id}
          aria-hidden
          className={`-mr-0.5 flex size-6 items-center justify-center rounded-full border-2 border-surface text-[10px] font-semibold leading-4 text-surface ${solidBg[p.color]}`}
        >
          {initials(p.name)}
        </span>
      ))}
      {rest > 0 && (
        <span aria-hidden className="px-1.5 text-caption text-text-muted">
          +{rest}
        </span>
      )}
    </span>
  )
}
