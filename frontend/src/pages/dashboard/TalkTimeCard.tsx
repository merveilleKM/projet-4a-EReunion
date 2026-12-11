import { BarChart3, Clock, Flag } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TalkRow } from '@/api/dashboard'
import { Segmented } from '@/components/common/Segmented'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { solidBg } from '@/components/meeting/colors'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatDuration } from '@/lib/format'

type Metric = 'total' | 'average' | 'max'
const VALUE: Record<Metric, keyof TalkRow> = { total: 'totalSec', average: 'avgSec', max: 'maxSec' }
/** Personnes affichées avant « Voir tout ». */
const PREVIEW = 5

/**
 * « Temps de parole par intervenant » : barres horizontales en HTML.
 * Chaque barre a sa valeur écrite à droite et le nom de la personne à gauche :
 * la couleur n'est jamais la seule information (charte).
 */
export function TalkTimeCard({ rows }: { rows: TalkRow[] }) {
  const { t } = useTranslation()
  const [metric, setMetric] = useState<Metric>('total')
  const [all, setAll] = useState(false)

  const value = (r: TalkRow) => r[VALUE[metric]] as number
  const sorted = [...rows].sort((a, b) => value(b) - value(a))
  const shown = all ? sorted : sorted.slice(0, PREVIEW)
  const max = Math.max(1, ...rows.map(value))

  return (
    <Card className="flex min-w-0 flex-col gap-3.5 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-h3 text-text">{t('dashboard.talk.title')}</h2>
        <Segmented
          name="talk-metric"
          legend={t('dashboard.talk.metric')}
          value={metric}
          onChange={setMetric}
          className="w-full sm:w-[240px]"
          options={[
            { value: 'total', label: t('dashboard.talk.total'), icon: BarChart3 },
            { value: 'average', label: t('dashboard.talk.average'), icon: Clock },
            { value: 'max', label: t('dashboard.talk.max'), icon: Flag },
          ]}
        />
      </div>
      <p className="sr-only" aria-live="polite">
        {t(`dashboard.talk.help.${metric}`)}
      </p>

      {rows.length === 0 ? (
        <p className="text-small text-text-muted">{t('dashboard.talk.none')}</p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {shown.map((r) => (
            <li
              key={r.participant.id}
              className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_auto] items-center gap-3"
              title={t('dashboard.talk.detail', {
                name: r.participant.name,
                total: formatDuration(r.totalSec),
                average: formatDuration(r.avgSec),
                max: formatDuration(r.maxSec),
                count: r.meetings,
              })}
            >
              <SpeakerChip name={r.participant.name} color={r.participant.color} className="min-w-0 [&>span:last-child]:truncate" />
              <span className="h-3.5" aria-hidden>
                <span
                  className={`block h-full rounded-[4px] ${solidBg[r.participant.color]}`}
                  style={{ width: `${(value(r) / max) * 100}%` }}
                />
              </span>
              <span className="text-right font-mono text-[12px] leading-4 text-text-muted">{formatDuration(value(r))}</span>
            </li>
          ))}
        </ul>
      )}

      {rows.length > PREVIEW && (
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setAll(!all)} aria-expanded={all}>
          {all ? t('dashboard.seeLess') : t('dashboard.talk.seeAll', { count: rows.length })}
        </Button>
      )}
    </Card>
  )
}
