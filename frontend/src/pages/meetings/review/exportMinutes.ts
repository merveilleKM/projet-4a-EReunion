import type { TFunction } from 'i18next'
import type { Meeting, ReviewData } from '@/api/types'
import { formatClock, formatDate, formatDuration } from '@/lib/format'
import { plainText } from '@/lib/markdown'

/**
 * Export du compte rendu (bouton « Exporter ») en Markdown ou en texte brut,
 * généré dans le navigateur. Le backend pourra ajouter les exports PDF / Word.
 */
export type ExportFormat = 'md' | 'txt'

export function buildMinutes(meeting: Meeting, review: ReviewData, t: TFunction, lang: string, format: ExportFormat) {
  const md = format === 'md'
  const h1 = (s: string) => (md ? `# ${s}` : s.toUpperCase())
  const h2 = (s: string) => (md ? `## ${s}` : `\n${s}\n${'-'.repeat(s.length)}`)
  const speaker = new Map(review.speakers.map((s) => [s.id, s.label]))
  const sorted = [...review.blocks].sort((a, b) => a.startSec - b.startSec)

  const lines = [
    h1(meeting.title),
    '',
    `${formatDate(meeting.startsAt, lang)} · ${formatDuration(review.durationSec)} · ${review.speakers
      .filter((s) => s.talkSec > 0)
      .map((s) => s.label)
      .join(', ')}`,
    '',
    h2(t('review.export.blocks')),
    '',
    ...sorted.flatMap((b) => [
      `${md ? '**' : ''}${formatClock(b.startSec)} – ${speaker.get(b.speakerId) ?? '?'}${b.theme ? ` · ${t(`themes.${b.theme}`)}` : ''}${md ? '**' : ''}${
        b.status !== 'validated' ? ` (${t('live.minutes.states.aiReview')})` : ''
      }${b.decision ? ` — ${t('live.minutes.states.decision')}` : ''}`,
      ...(b.summary ? [md ? `_${b.summary}_` : b.summary] : []),
      md ? b.text : plainText(b.text),
      '',
    ]),
  ]
  if (review.actions.length > 0) {
    lines.push(h2(t('review.export.actions')), '')
    review.actions.forEach((a) =>
      lines.push(`- ${a.text} — ${speaker.get(a.ownerId) ?? '?'}${a.due ? ` (${formatDate(a.due, lang)})` : ''}`),
    )
  }
  return lines.join('\n')
}
