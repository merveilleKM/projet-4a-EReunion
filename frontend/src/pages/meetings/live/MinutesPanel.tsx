import { AlertTriangle, BookA, Flag, NotebookPen, Plus, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { CaptureSettings, LiveAlert, MinuteBlock, Speaker, ThemeKey } from '@/api/types'
import { BlockCard, type BlockState } from '@/components/meeting/BlockCard'
import { tintClasses } from '@/components/meeting/colors'
import { THEME_COLORS, THEME_KEYS } from '@/components/meeting/themes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'

const STATE: Record<MinuteBlock['status'], BlockState> = {
  live: 'live',
  to_review: 'ai-review',
  validated: 'validated',
}

/**
 * Compte rendu rédigé en direct : filtres par thème, alertes de l'IA,
 * puis les blocs du plus récent au plus ancien.
 */
export function MinutesPanel({
  blocks,
  speakers,
  alerts,
  capture,
  onAddBlock,
}: {
  blocks: MinuteBlock[]
  speakers: Speaker[]
  alerts: LiveAlert[]
  capture: CaptureSettings
  onAddBlock: () => void
}) {
  const { t } = useTranslation()
  const [theme, setTheme] = useState<ThemeKey | 'all'>('all')
  const byId = new Map(speakers.map((s) => [s.id, s]))

  const sorted = [...blocks].sort((a, b) => b.startSec - a.startSec)
  const visible = theme === 'all' ? sorted : sorted.filter((b) => b.theme === theme)
  const count = (k: ThemeKey) => blocks.filter((b) => b.theme === k).length

  const labels: Record<BlockState, string> = {
    validated: t('live.minutes.states.validated'),
    'ai-review': t('live.minutes.states.aiReview'),
    live: t('live.minutes.states.live'),
  }

  const figureAlerts = capture.checkFigures ? alerts.filter((a) => a.kind === 'figure') : []
  const abbreviationAlerts = capture.detectAbbreviations ? alerts.filter((a) => a.kind === 'abbreviation') : []

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-h3 text-text">{t('live.minutes.title', { count: blocks.length })}</h2>
        {capture.aiDraft && (
          <Badge variant="ai">
            <Sparkles aria-hidden />
            {t('live.minutes.draftedLive')}
          </Badge>
        )}
        <Button variant="secondary" size="sm" className="ml-auto" onClick={onAddBlock}>
          <Plus aria-hidden />
          {t('live.minutes.addBlock')}
        </Button>
      </div>

      {/* Filtres par thème : boutons à bascule (aria-pressed) */}
      <div role="group" aria-label={t('live.minutes.filter')} className="flex flex-wrap gap-2">
        <FilterTag pressed={theme === 'all'} onClick={() => setTheme('all')} className={tintClasses.slate}>
          {t('live.minutes.all', { count: blocks.length })}
        </FilterTag>
        {THEME_KEYS.filter((k) => count(k) > 0).map((k) => (
          <FilterTag key={k} pressed={theme === k} onClick={() => setTheme(k)} className={tintClasses[THEME_COLORS[k]]}>
            {t(`themes.${k}`)} {count(k)}
          </FilterTag>
        ))}
      </div>

      {figureAlerts.map(
        (a) =>
          a.kind === 'figure' && (
            <div key={a.id} role="status" className="flex items-center gap-2.5 rounded-lg bg-warning-bg px-3 py-2.5">
              <AlertTriangle className="size-[18px] shrink-0 text-warning" aria-hidden />
              <div className="min-w-0">
                <p className="text-body font-semibold text-warning">{t('live.alerts.figureTitle', { said: a.said })}</p>
                <p className="text-small text-text-muted">
                  {t('live.alerts.figureText', { file: a.file, reference: a.reference, gap: a.gap })}
                </p>
              </div>
            </div>
          ),
      )}

      {!capture.aiDraft && blocks.length === 0 && (
        <p className="py-6 text-center text-small text-text-muted">{t('live.minutes.aiOff')}</p>
      )}
      {capture.aiDraft && blocks.length === 0 && (
        <p className="py-6 text-center text-small text-text-muted">{t('live.minutes.empty')}</p>
      )}
      {blocks.length > 0 && visible.length === 0 && (
        <p className="py-6 text-center text-small text-text-muted">{t('live.minutes.noMatch')}</p>
      )}

      <ol className="flex flex-col gap-3">
        {visible.map((b) => {
          const speaker = byId.get(b.speakerId)
          const time = `${formatClock(b.startSec)} – ${b.endSec === null ? t('live.minutes.now') : formatClock(b.endSec)}`
          return (
            <li key={b.id}>
              <BlockCard
                time={time}
                speaker={{ name: speaker?.label ?? '?', color: speaker?.color ?? 'slate' }}
                theme={b.theme ? { label: t(`themes.${b.theme}`), color: THEME_COLORS[b.theme] } : undefined}
                text={b.text}
                commentCount={b.comments}
                referenceCount={b.references}
                state={STATE[b.status]}
                labels={labels}
                badge={
                  b.decision ? (
                    <Badge variant="success">
                      <Flag aria-hidden />
                      {t('live.minutes.states.decision')}
                    </Badge>
                  ) : b.note ? (
                    <Badge variant="neutral">
                      <NotebookPen aria-hidden />
                      {t('live.minutes.states.note')}
                    </Badge>
                  ) : undefined
                }
              />
            </li>
          )
        })}
      </ol>

      {abbreviationAlerts.map(
        (a) =>
          a.kind === 'abbreviation' && (
            <p key={a.id} role="status" className="flex items-center gap-2 rounded-lg bg-ai-bg px-3 py-2 text-small text-ai">
              <BookA className="size-4 shrink-0" aria-hidden />
              {t('live.alerts.abbreviation', { term: a.term })}
            </p>
          ),
      )}
    </Card>
  )
}

function FilterTag({
  pressed,
  onClick,
  className,
  children,
}: {
  pressed: boolean
  onClick: () => void
  className: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'inline-flex h-[22px] cursor-pointer items-center whitespace-nowrap rounded-full px-2.5 text-caption',
        className,
        pressed && 'ring-2 ring-current ring-offset-1',
      )}
    >
      {children}
    </button>
  )
}
