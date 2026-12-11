import { Flag, NotebookPen, Pause, Play, Square } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CaptureSettings } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Hauteurs des 12 barres de l'onde (Figma › Live wave). */
const WAVE = [8, 14, 22, 12, 26, 18, 10, 20, 24, 12, 8, 16]

/**
 * Barre « en direct » : état REC, chronomètre, onde animée, titre et actions.
 * Rouge = enregistrement en cours (charte) ; en pause, tout passe en ambre.
 */
export function LiveBar({
  title,
  clock,
  paused,
  capture,
  speakerCount,
  onTogglePause,
  onMarkDecision,
  onAddNote,
  onStop,
}: {
  title: string
  clock: number
  paused: boolean
  capture: CaptureSettings
  speakerCount: number
  onTogglePause: () => void
  onMarkDecision: () => void
  onAddNote: () => void
  onStop: () => void
}) {
  const { t } = useTranslation()

  return (
    <section
      aria-label={t('live.barLabel')}
      className={cn(
        'flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border bg-surface px-5 py-3.5',
        paused ? 'border-warning/40' : 'border-live/40',
      )}
    >
      <div className="flex items-center gap-4">
        {paused ? (
          <Badge variant="warning">
            <Pause aria-hidden />
            {t('live.paused')}
          </Badge>
        ) : (
          <Badge variant="live">
            <span className="size-1.5 rounded-full bg-surface motion-safe:animate-pulse" aria-hidden />
            {t('live.rec')}
          </Badge>
        )}
        {/* role="timer" : les lecteurs d'écran ne relisent pas le chrono chaque seconde */}
        <p role="timer" aria-label={t('live.elapsed')} className="font-mono text-[22px] font-medium leading-7 text-text">
          {formatClock(clock)}
        </p>
        <div className="flex h-7 items-center gap-[3px]" aria-hidden>
          {WAVE.map((h, i) => (
            <span
              key={i}
              className={cn(
                'w-[3px] rounded-[2px]',
                paused ? 'bg-border-strong' : 'bg-live motion-safe:animate-[live-wave_1.1s_ease-in-out_infinite]',
              )}
              style={{ height: paused ? 4 : h, animationDelay: `${(i % 6) * 0.12}s` }}
            />
          ))}
        </div>
      </div>

      <div className="min-w-0">
        <p className="truncate text-body font-semibold text-text">{title}</p>
        <p className="text-small text-text-muted">
          {t(`live.source.${capture.audioSource}`)} ·{' '}
          {t('live.languages', {
            from: capture.spokenLanguage.toUpperCase(),
            to: capture.minutesLanguage.toUpperCase(),
          })}{' '}
          · {t('live.speakers', { count: speakerCount })}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
        <Button variant="secondary" size="sm" onClick={onTogglePause} aria-pressed={paused}>
          {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
          {paused ? t('live.resume') : t('live.pause')}
        </Button>
        <Button variant="secondary" size="sm" onClick={onMarkDecision}>
          <Flag aria-hidden />
          {t('live.markDecision')}
        </Button>
        <Button variant="secondary" size="sm" onClick={onAddNote}>
          <NotebookPen aria-hidden />
          {t('live.addNote')}
        </Button>
        <Button variant="danger" size="sm" onClick={onStop}>
          <Square aria-hidden />
          {t('live.stop')}
        </Button>
      </div>
    </section>
  )
}
