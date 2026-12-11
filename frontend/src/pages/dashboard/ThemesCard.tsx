import { useTranslation } from 'react-i18next'
import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import type { ThemeKey } from '@/api/types'
import { paletteVar, solidBg } from '@/components/meeting/colors'
import { THEME_COLORS } from '@/components/meeting/themes'
import { Card } from '@/components/ui/card'
import { formatDuration } from '@/lib/format'

/**
 * Ordre FIXE des parts : la couleur suit le thème, jamais son rang.
 * Ordre vérifié au validateur de palette : deux voisins restent distincts,
 * y compris pour les daltoniens (le bleu et le bleu ciel ne se touchent pas).
 */
const ORDER: ThemeKey[] = ['budget', 'marketing', 'planning', 'staffing', 'logistics', 'risks']
const SIZE = 150

interface Slice {
  theme: ThemeKey
  sec: number
  label: string
  percent: number
}

/** « Temps par thème » (Figma › Themes) : anneau + légende écrite avec les pourcentages. */
export function ThemesCard({ themes, totalSec }: { themes: { theme: ThemeKey; sec: number }[]; totalSec: number }) {
  const { t } = useTranslation()
  const sum = themes.reduce((s, x) => s + x.sec, 0)
  const slices: Slice[] = ORDER.flatMap((theme) => {
    const sec = themes.find((x) => x.theme === theme)?.sec ?? 0
    return sec > 0 ? [{ theme, sec, label: t(`themes.${theme}`), percent: Math.round((sec / sum) * 100) }] : []
  })
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  return (
    <Card className="flex min-w-0 flex-col gap-3.5 p-5">
      <h2 className="text-h3 text-text">{t('dashboard.themes.title')}</h2>
      {slices.length === 0 ? (
        <p className="text-small text-text-muted">{t('dashboard.themes.none')}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-6">
          {/* Le graphique est décoratif pour les lecteurs d'écran : la légende donne les mêmes valeurs */}
          <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }} aria-hidden>
            <PieChart width={SIZE} height={SIZE} accessibilityLayer={false}>
              <Pie
                data={slices}
                dataKey="sec"
                nameKey="label"
                innerRadius={48}
                outerRadius={SIZE / 2}
                startAngle={90}
                endAngle={-270}
                // Liseré de 2 px couleur du fond entre les parts
                stroke="var(--color-surface)"
                strokeWidth={2}
                isAnimationActive={!reduceMotion}
              >
                {slices.map((s) => (
                  <Cell key={s.theme} fill={paletteVar(THEME_COLORS[s.theme])} />
                ))}
              </Pie>
              <Tooltip
                cursor={false}
                content={({ active, payload }) => {
                  const slice = active ? (payload?.[0]?.payload as Slice | undefined) : undefined
                  return slice ? (
                    <div className="rounded-field border border-border bg-surface px-2.5 py-1.5 text-small text-text shadow-modal">
                      <span className="font-semibold">{slice.label}</span> · {formatDuration(slice.sec)} ({slice.percent} %)
                    </div>
                  ) : null
                }}
              />
            </PieChart>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-h3 text-text">{formatDuration(totalSec)}</span>
              <span className="text-small text-text-muted">{t('dashboard.themes.total')}</span>
            </div>
          </div>

          <ul className="flex flex-col gap-2" aria-label={t('dashboard.themes.legend', { total: formatDuration(totalSec) })}>
            {slices.map((s) => (
              <li key={s.theme} className="flex items-center gap-2">
                <span className={`size-2.5 shrink-0 rounded-full ${solidBg[THEME_COLORS[s.theme]]}`} aria-hidden />
                <span className="text-small text-text">{s.label}</span>
                <span className="font-mono text-[12px] leading-4 text-text-muted">
                  {s.percent}%<span className="sr-only"> · {formatDuration(s.sec)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  )
}
