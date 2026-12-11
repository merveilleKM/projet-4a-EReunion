import { Captions, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { Speaker, TranscriptEntry } from '@/api/types'
import { TranscriptLine } from '@/components/meeting/TranscriptLine'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { formatClock } from '@/lib/format'

/**
 * Transcription en direct. La dernière phrase est « en cours de reconnaissance »
 * (italique, gris). role="log" : les nouvelles phrases sont annoncées sans couper la parole.
 */
export function TranscriptPanel({
  lines,
  speakers,
  subtitles,
  onSubtitlesChange,
}: {
  lines: TranscriptEntry[]
  speakers: Speaker[]
  subtitles: boolean
  onSubtitlesChange: (on: boolean) => void
}) {
  const { t } = useTranslation()
  const listRef = useRef<HTMLDivElement>(null)
  const firstScroll = useRef(true)
  const byId = new Map(speakers.map((s) => [s.id, s]))
  const last = lines.at(-1)

  // Suit la dernière phrase, sauf si l'utilisateur est remonté lire plus haut
  useEffect(() => {
    const el = listRef.current
    if (!el) return
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160
    if (firstScroll.current || nearBottom) el.scrollTo({ top: el.scrollHeight })
    firstScroll.current = false
  }, [lines.length])

  return (
    <Card className="flex min-h-0 flex-col gap-3.5 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="live-transcript-title" className="text-h3 text-text">
          {t('live.transcript.title')}
        </h2>
        <Badge variant="ai">
          <Sparkles aria-hidden />
          {t('live.transcript.auto')}
        </Badge>
        <div className="ml-auto flex items-center gap-1.5">
          <Captions className="size-4 text-text-muted" aria-hidden />
          <label htmlFor="live-subtitles" className="cursor-pointer text-small text-text-muted">
            {t('live.transcript.subtitles')}
          </label>
          <Switch id="live-subtitles" checked={subtitles} onCheckedChange={onSubtitlesChange} />
        </div>
      </div>

      {lines.length === 0 ? (
        <p className="py-10 text-center text-small text-text-muted">{t('live.transcript.empty')}</p>
      ) : (
        <div
          ref={listRef}
          role="log"
          aria-labelledby="live-transcript-title"
          tabIndex={0}
          className="-mx-1 max-h-[460px] min-h-0 overflow-y-auto px-1"
        >
          <ol className="flex flex-col gap-3.5">
            {lines.map((line) => {
              const speaker = byId.get(line.speakerId)
              const interim = line === last
              return (
                <li key={line.id}>
                  <TranscriptLine
                    time={formatClock(line.atSec)}
                    speaker={{ name: speaker?.label ?? '?', color: speaker?.color ?? 'slate' }}
                    text={interim ? `${line.text.replace(/[.…]$/, '')}…` : line.text}
                    interim={interim}
                  />
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {/* Sous-titres : la phrase en cours, en grand (doublon visuel, masqué aux lecteurs d'écran) */}
      {subtitles && last && (
        <p aria-hidden className="rounded-field bg-text px-4 py-3 text-center text-h2 font-medium text-surface">
          {last.text}
        </p>
      )}
    </Card>
  )
}
