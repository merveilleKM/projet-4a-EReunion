import { Headphones, Mic, Monitor } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AudioSource } from '@/api/types'
import { cn } from '@/lib/utils'

const AUDIO_SOURCES: { value: AudioSource; icon: typeof Mic }[] = [
  { value: 'room', icon: Mic },
  { value: 'app', icon: Monitor },
  { value: 'both', icon: Headphones },
]

/**
 * Choix de la source audio en boutons segmentés (Figma › Segmented).
 * Ce sont de vrais boutons radio masqués : flèches du clavier et lecteurs d'écran fonctionnent.
 * Utilisé par la modale Nouvelle réunion (03) et l'écran Prêt à enregistrer (04).
 */
export function AudioSourcePicker({
  name,
  value,
  onChange,
  hint,
}: {
  name: string
  value: AudioSource
  onChange: (value: AudioSource) => void
  hint?: string
}) {
  const { t } = useTranslation()
  return (
    <fieldset className="flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-body font-semibold text-text">{t('newMeeting.capture.audio.label')}</legend>
      <div className="flex flex-col overflow-hidden rounded-field border border-border-strong bg-surface sm:flex-row">
        {AUDIO_SOURCES.map(({ value: v, icon: Icon }) => (
          <label
            key={v}
            className={cn(
              'relative flex h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 border-t border-border-strong px-2 text-small first:border-t-0 sm:min-w-0 sm:flex-1 sm:border-t-0 sm:border-l sm:first:border-l-0',
              'has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-primary',
              value === v ? 'bg-primary font-semibold text-surface' : 'text-text hover:bg-neutral-bg',
            )}
          >
            <input
              type="radio"
              name={name}
              value={v}
              checked={value === v}
              onChange={() => onChange(v)}
              className="sr-only"
            />
            <Icon className="size-3.5 shrink-0" aria-hidden />
            <span className="truncate">{t(`newMeeting.capture.audio.${v}`)}</span>
          </label>
        ))}
      </div>
      {hint && <p className="text-small text-text-muted">{hint}</p>}
    </fieldset>
  )
}
