import { useTranslation } from 'react-i18next'
import type { ThemeKey } from '@/api/types'
import { paletteVar, solidBg } from '@/components/meeting/colors'
import { THEME_COLORS, THEME_KEYS } from '@/components/meeting/themes'
import { Card } from '@/components/ui/card'

const MIN_PX = 13
const MAX_PX = 30
/** À partir de 19 px (gras), un texte est « grand » : 3:1 de contraste suffit. */
const LARGE_PX = 19

/**
 * « Mots les plus fréquents » (Figma › Word cloud) : taille = nombre d'occurrences,
 * couleur = thème du mot. Les petits mots prennent une teinte plus foncée de la même
 * couleur pour rester lisibles (contraste AA), et une légende des thèmes est affichée.
 */
export function WordsCard({ words }: { words: { word: string; count: number; theme: ThemeKey }[] }) {
  const { t } = useTranslation()
  const counts = words.map((w) => Math.sqrt(w.count))
  const [low, high] = [Math.min(...counts), Math.max(...counts)]
  const size = (count: number) =>
    Math.round(high === low ? (MIN_PX + MAX_PX) / 2 : MIN_PX + ((Math.sqrt(count) - low) / (high - low)) * (MAX_PX - MIN_PX))
  const themes = THEME_KEYS.filter((k) => words.some((w) => w.theme === k))

  return (
    <Card className="flex min-w-0 flex-col gap-3 p-5">
      <h2 className="text-h3 text-text">{t('dashboard.words.title')}</h2>
      {words.length === 0 ? (
        <p className="text-small text-text-muted">{t('dashboard.words.none')}</p>
      ) : (
        <>
          <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5" aria-label={t('dashboard.words.title')}>
            {words.map((w) => {
              const px = size(w.count)
              const color = paletteVar(THEME_COLORS[w.theme])
              const label = t('dashboard.words.detail', { word: w.word, count: w.count, theme: t(`themes.${w.theme}`) })
              return (
                <li
                  key={w.word}
                  title={label}
                  className="font-semibold leading-normal"
                  style={{
                    fontSize: px,
                    color: px >= LARGE_PX ? color : `color-mix(in oklab, ${color} 72%, var(--color-text))`,
                  }}
                >
                  {w.word}
                  <span className="sr-only">
                    {' '}
                    · {t('dashboard.words.occurrences', { count: w.count })}
                  </span>
                </li>
              )
            })}
          </ul>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-caption font-normal text-text-muted" aria-label={t('dashboard.words.legend')}>
            {themes.map((k) => (
              <li key={k} className="flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${solidBg[THEME_COLORS[k]]}`} aria-hidden />
                {t(`themes.${k}`)}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}
