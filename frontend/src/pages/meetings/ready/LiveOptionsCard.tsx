import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CaptureSettings } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { LANGUAGE_CODES } from '../new-meeting/form'

type ToggleKey = 'aiDraft' | 'checkFigures' | 'detectAbbreviations' | 'liveSubtitles'

/** Les 4 réglages du Figma ; `ai` = badge violet (fonction assurée par l'IA). */
const OPTIONS: { key: ToggleKey; i18n: string; ai: boolean }[] = [
  { key: 'aiDraft', i18n: 'draft', ai: true },
  { key: 'checkFigures', i18n: 'figures', ai: true },
  { key: 'detectAbbreviations', i18n: 'abbreviations', ai: true },
  { key: 'liveSubtitles', i18n: 'subtitles', ai: false },
]

/** Carte « Transcription en direct » : langue parlée et options de l'IA. */
export function LiveOptionsCard({
  capture,
  onChange,
}: {
  capture: CaptureSettings
  onChange: (patch: Partial<CaptureSettings>) => void
}) {
  const { t } = useTranslation()
  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-h3 text-text">{t('ready.options.title')}</h2>
        <Select value={capture.spokenLanguage} onValueChange={(spokenLanguage) => onChange({ spokenLanguage })}>
          <SelectTrigger className="ml-auto h-8 w-[200px] text-small">
            {/* Le texte visible « Parlé : Français » sert de nom accessible */}
            <span className="flex min-w-0 gap-1">
              <span>{t('ready.options.spoken')}</span>
              <SelectValue />
            </span>
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_CODES.map((code) => (
              <SelectItem key={code} value={code}>
                {t(`languages.${code}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {OPTIONS.map(({ key, i18n, ai }) => {
          const id = `ready-${key}`
          return (
            <div key={key} className="flex items-start gap-3">
              <Switch
                id={id}
                checked={capture[key] ?? false}
                onCheckedChange={(checked) => onChange({ [key]: checked })}
                aria-describedby={`${id}-desc`}
                className="mt-0.5"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <label htmlFor={id} className="cursor-pointer text-body font-semibold text-text">
                    {t(`ready.options.${i18n}.title`)}
                  </label>
                  {ai && (
                    <Badge variant="ai">
                      <Sparkles aria-hidden />
                      {t('ready.options.aiBadge')}
                    </Badge>
                  )}
                </div>
                <p id={`${id}-desc`} className="text-small text-text-muted">
                  {t(`ready.options.${i18n}.text`)}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Violet = IA (charte) : rien de ce qu'elle produit n'est validé automatiquement */}
      <p className="flex items-start gap-2 rounded-field bg-ai-bg px-3 py-2 text-small text-ai">
        <Sparkles className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t('ready.options.aiNote')}
      </p>
    </Card>
  )
}
