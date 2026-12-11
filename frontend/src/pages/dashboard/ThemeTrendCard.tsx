import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { TrendPoint } from '@/api/dashboard'
import type { ThemeKey } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { THEME_COLORS } from '@/components/meeting/themes'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDuration, formatShortDate } from '@/lib/format'

/** Hauteur de la plus haute colonne, en px (Figma : 120). */
const BAR_MAX = 120

/**
 * « “Budget” au fil des réunions » (Figma › Theme trend) : une colonne par réunion,
 * dans l'ordre chronologique, valeur au-dessus et date en dessous.
 * Chaque colonne est un lien vers la réunion.
 */
export function ThemeTrendCard({
  theme,
  themes,
  points,
  onThemeChange,
}: {
  theme: ThemeKey | undefined
  themes: ThemeKey[]
  points: TrendPoint[]
  onThemeChange: (theme: ThemeKey) => void
}) {
  const { t, i18n } = useTranslation()
  const max = Math.max(1, ...points.map((p) => p.sec))
  const label = theme ? t(`themes.${theme}`) : ''

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="trend-title" className="mr-auto text-h3 text-text">
          {t('dashboard.trend.title', { theme: label })}
        </h2>
        {themes.length > 0 && (
          <Select value={theme} onValueChange={(v) => onThemeChange(v as ThemeKey)}>
            <SelectTrigger className="h-8 w-[140px] text-small" aria-label={t('dashboard.trend.theme')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {themes.map((k) => (
                <SelectItem key={k} value={k}>
                  {t(`themes.${k}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {!theme || points.length === 0 ? (
        <p className="text-small text-text-muted">{t('dashboard.trend.none')}</p>
      ) : (
        <div className="overflow-x-auto">
          <ul className="flex min-h-[150px] items-end gap-[18px]" aria-labelledby="trend-title">
            {points.map((p) => {
              const date = formatShortDate(p.meeting.startsAt, i18n.language)
              return (
                <li key={p.meeting.id}>
                  <Link
                    to={`/meetings/${p.meeting.id}`}
                    title={`${p.meeting.title} · ${date}`}
                    aria-label={t('dashboard.trend.point', { meeting: p.meeting.title, date, value: formatDuration(p.sec) })}
                    className="group flex flex-col items-center gap-1.5 rounded-field"
                  >
                    <span className="font-mono text-[12px] leading-4 text-text-muted">{formatDuration(p.sec)}</span>
                    <span
                      className={`block w-11 rounded-[4px] transition-opacity group-hover:opacity-80 ${solidBg[THEME_COLORS[theme]]}`}
                      style={{ height: Math.max(4, Math.round((p.sec / max) * BAR_MAX)) }}
                    />
                    <span className="whitespace-nowrap text-caption text-text-muted group-hover:text-primary">{date}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </Card>
  )
}
