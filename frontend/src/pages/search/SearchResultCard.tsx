import { ExternalLink, Play, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Range, SearchHit } from '@/api/search'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { ThemeTag } from '@/components/meeting/ThemeTag'
import { THEME_COLORS } from '@/components/meeting/themes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatClock, formatDate } from '@/lib/format'

/**
 * Résultat de recherche (Figma 09 › Result) : réunion, moment, intervenant, thème,
 * passage avec les mots trouvés surlignés, et deux raccourcis vers la relecture.
 */
export function SearchResultCard({ hit }: { hit: SearchHit }) {
  const { t, i18n } = useTranslation()
  const { meeting, block, speaker } = hit
  const time = formatClock(block.startSec)
  const titleId = `result-${meeting.id}-${block.id}`

  return (
    <article aria-labelledby={titleId} className="flex flex-col gap-2.5 rounded-card border border-border bg-surface p-4">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 id={titleId} className="text-body font-semibold text-text">
          {meeting.title}
        </h2>
        <span className="text-small text-text-muted">· {formatDate(meeting.startsAt, i18n.language)}</span>
        {hit.kind === 'exact' ? (
          <Badge variant="info" className="ml-auto">
            {t('search.exact')}
          </Badge>
        ) : (
          // Violet : correspondance trouvée par l'IA (recherche par le sens)
          <Badge variant="ai" className="ml-auto">
            <Sparkles aria-hidden />
            {t('search.similar')}
          </Badge>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-mono text-caption font-normal text-text-muted">{time}</span>
        {speaker && <SpeakerChip name={speaker.label} color={speaker.color} unknown={!speaker.participantId} />}
        {block.theme && <ThemeTag label={t(`themes.${block.theme}`)} color={THEME_COLORS[block.theme]} />}
      </div>

      <p className="max-w-[640px] text-body text-text">
        <Highlighted text={hit.text} ranges={hit.ranges} />
      </p>

      <div className="-ml-3 flex flex-wrap gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/meetings/${meeting.id}?t=${block.startSec}`}>
            <Play aria-hidden />
            {t('search.play', { time })}
          </Link>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/meetings/${meeting.id}/blocks/${block.id}?t=${block.startSec}`}>
            <ExternalLink aria-hidden />
            {t('search.openBlock')}
          </Link>
        </Button>
      </div>
    </article>
  )
}

/** Texte avec les passages trouvés en gras orangé (<mark>, sans fond jaune). */
function Highlighted({ text, ranges }: { text: string; ranges: Range[] }) {
  const parts: ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end]) => {
    if (start > cursor) parts.push(text.slice(cursor, start))
    parts.push(
      <mark key={start} className="bg-transparent font-semibold text-warning">
        {text.slice(start, end)}
      </mark>,
    )
    cursor = end
  })
  parts.push(text.slice(cursor))
  return <>{parts}</>
}
