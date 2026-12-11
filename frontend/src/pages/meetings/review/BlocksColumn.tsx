import { AlertTriangle, Flag, NotebookPen, Plus, Search, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { MinuteBlock, ReviewData, ThemeKey } from '@/api/types'
import { BlockCard, type BlockState } from '@/components/meeting/BlockCard'
import { tintClasses } from '@/components/meeting/colors'
import { THEME_COLORS, THEME_KEYS } from '@/components/meeting/themes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatClock } from '@/lib/format'
import { plainText } from '@/lib/markdown'
import { cn } from '@/lib/utils'

const STATE: Record<MinuteBlock['status'], BlockState> = { live: 'live', to_review: 'ai-review', validated: 'validated' }

/**
 * Colonne des blocs : recherche, filtres (thème, « à relire »), puis les blocs
 * dans l'ordre de la réunion. Le bloc en cours de lecture est surligné en bleu.
 */
export function BlocksColumn({
  review,
  activeBlockId,
  onOpenBlock,
  onAddBlock,
}: {
  review: ReviewData
  activeBlockId?: string
  onOpenBlock: (block: MinuteBlock) => void
  onAddBlock: () => void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [theme, setTheme] = useState<ThemeKey | 'all'>('all')
  const [toReviewOnly, setToReviewOnly] = useState(false)

  const speakers = new Map(review.speakers.map((s) => [s.id, s]))
  const gaps = new Map(review.figures.map((f) => [f.blockId, f]))
  const toReview = review.blocks.filter((b) => b.status !== 'validated').length
  const q = query.trim().toLowerCase()

  const visible = [...review.blocks]
    .sort((a, b) => a.startSec - b.startSec)
    .filter((b) => theme === 'all' || b.theme === theme)
    .filter((b) => !toReviewOnly || b.status !== 'validated')
    .filter((b) => !q || b.text.toLowerCase().includes(q) || speakers.get(b.speakerId)?.label.toLowerCase().includes(q))

  const labels: Record<BlockState, string> = {
    validated: t('live.minutes.states.validated'),
    'ai-review': t('live.minutes.states.aiReview'),
    live: t('live.minutes.states.live'),
  }

  return (
    <section aria-labelledby="review-blocks-title" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="review-blocks-title" className="mr-auto text-h3 text-text">
          {t('review.blocks', { count: review.blocks.length })}
        </h2>
        <div className="flex h-8 w-full items-center gap-2 rounded-field border border-border-strong bg-surface px-2.5 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary sm:w-[180px]">
          <Search className="size-3.5 shrink-0 text-text-placeholder" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('review.filterBlocks')}
            aria-label={t('review.filterBlocks')}
            className="min-w-0 flex-1 bg-transparent text-small outline-none placeholder:text-text-placeholder"
          />
        </div>
        <Button variant="secondary" size="sm" onClick={onAddBlock}>
          <Plus aria-hidden />
          {t('live.minutes.addBlock')}
        </Button>
      </div>

      <div role="group" aria-label={t('live.minutes.filter')} className="flex flex-wrap gap-2">
        <Toggle pressed={theme === 'all'} onClick={() => setTheme('all')} className={tintClasses.slate}>
          {t('review.all')}
        </Toggle>
        {THEME_KEYS.filter((k) => review.blocks.some((b) => b.theme === k)).map((k) => (
          <Toggle key={k} pressed={theme === k} onClick={() => setTheme(k)} className={tintClasses[THEME_COLORS[k]]}>
            {t(`themes.${k}`)}
          </Toggle>
        ))}
        <Toggle pressed={toReviewOnly} onClick={() => setToReviewOnly(!toReviewOnly)} className="gap-1 bg-ai-bg px-2 text-ai">
          <Sparkles className="size-3" aria-hidden />
          {t('review.toReview', { count: toReview })}
        </Toggle>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-card border border-dashed border-border-strong py-8 text-center text-small text-text-muted">
          {t('review.noBlocks')}
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {visible.map((b) => {
            const speaker = speakers.get(b.speakerId)
            const gap = gaps.get(b.id)
            return (
              <li key={b.id}>
                <BlockCard
                  time={`${formatClock(b.startSec)} – ${formatClock(b.endSec ?? b.startSec)}`}
                  speaker={{ name: speaker?.label ?? '?', color: speaker?.color ?? 'slate' }}
                  theme={b.theme ? { label: t(`themes.${b.theme}`), color: THEME_COLORS[b.theme] } : undefined}
                  text={plainText(b.text)}
                  commentCount={b.comments}
                  referenceCount={b.references}
                  state={STATE[b.status]}
                  active={b.id === activeBlockId}
                  labels={labels}
                  onClick={() => onOpenBlock(b)}
                  badge={
                    gap && b.status !== 'validated' ? (
                      <Badge variant="warning">
                        <AlertTriangle aria-hidden />
                        {t('review.gap', { gap: gap.gap })}
                      </Badge>
                    ) : b.decision ? (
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
      )}
    </section>
  )
}

function Toggle({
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
