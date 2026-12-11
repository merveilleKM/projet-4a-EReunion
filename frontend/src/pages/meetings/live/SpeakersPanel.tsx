import { useTranslation } from 'react-i18next'
import type { Participant, Speaker } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

/** "12:16" (minutes:secondes) pour le temps de parole. */
const mmss = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

/**
 * Intervenants détectés et temps de parole. Une voix non identifiée
 * peut être attribuée tout de suite à un participant attendu (UC3).
 */
export function SpeakersPanel({
  speakers,
  participants,
  onAssign,
}: {
  speakers: Speaker[]
  /** Participants attendus : candidats pour les voix non identifiées. */
  participants: Participant[]
  onAssign: (speaker: Speaker, participant: Participant) => void
}) {
  const { t } = useTranslation()
  const detected = speakers.filter((s) => s.talkSec > 0).sort((a, b) => b.talkSec - a.talkSec)
  const total = detected.reduce((sum, s) => sum + s.talkSec, 0) || 1
  const linked = new Set(speakers.map((s) => s.participantId).filter(Boolean))
  const candidates = participants.filter((p) => !linked.has(p.id))

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center gap-2">
        <h2 className="text-h3 text-text">{t('live.speakersPanel.title', { count: detected.length })}</h2>
        <span className="ml-auto text-caption text-text-muted">{t('live.speakersPanel.talkTime')}</span>
      </div>

      {detected.length === 0 ? (
        <p className="text-small text-text-muted">{t('live.speakersPanel.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {detected.map((s) => {
            const pct = Math.round((s.talkSec / total) * 100)
            const unknown = !s.participantId
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-nowrap">
                <div className="flex min-w-[170px] items-center gap-2">
                  <SpeakerChip name={s.label} color={s.color} unknown={unknown} />
                  {unknown && (
                    <DropdownMenu>
                      <DropdownMenuTrigger className="cursor-pointer rounded-field text-caption text-primary hover:underline">
                        {t('live.speakersPanel.assign')}
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        <p className="px-2 py-1.5 text-caption text-text-muted">
                          {t('live.speakersPanel.assignTo', { label: s.label })}
                        </p>
                        {candidates.length === 0 && (
                          <p className="px-2 py-1.5 text-small text-text-muted">{t('live.speakersPanel.none')}</p>
                        )}
                        {candidates.map((p) => (
                          <DropdownMenuItem key={p.id} onSelect={() => onAssign(s, p)}>
                            <Avatar name={p.name} size="sm" colorClassName={solidBg[p.color]} />
                            {p.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
                {/* Barre décorative : la valeur exacte est écrite à droite */}
                <div className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-background" aria-hidden>
                  <div className={`h-full rounded-full ${solidBg[s.color]}`} style={{ width: `${pct}%` }} />
                </div>
                <span className="font-mono text-caption font-normal text-text-muted">
                  {mmss(s.talkSec)} · {pct}%
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
