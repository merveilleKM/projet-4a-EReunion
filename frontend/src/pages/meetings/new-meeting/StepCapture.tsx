import { AlertTriangle, Calendar, Headphones, Mic, Monitor, Paperclip, Radio, Sparkles, Upload, Users } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AudioSource, MeetingSource } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { formatSize, IMPORT_ACCEPT, LANGUAGE_CODES, type StepProps } from './form'

/** Bouton radio rond de 18 px (natif, donc accessible : flèches du clavier, lecteur d'écran). */
const radioClasses =
  'mt-0.5 size-[18px] shrink-0 cursor-pointer appearance-none rounded-full border-2 border-border-strong bg-surface checked:border-[5px] checked:border-primary'

/** Carte d'option « Enregistrer en direct » / « Importer » (Figma › Option). */
function CaptureOption({
  value,
  form,
  update,
  title,
  description,
  badge,
  icon,
  children,
}: Pick<StepProps, 'form' | 'update'> & {
  value: MeetingSource
  title: string
  description: string
  badge?: ReactNode
  icon: ReactNode
  children?: ReactNode
}) {
  const selected = form.source === value
  const id = `nm-source-${value}`
  return (
    <div
      className={cn(
        'flex flex-col gap-3.5 rounded-card p-4',
        selected ? 'border-2 border-primary bg-primary-light p-[15px]' : 'border border-border',
      )}
    >
      <div className="flex items-start gap-3">
        <input
          type="radio"
          id={id}
          name="nm-source"
          value={value}
          checked={selected}
          onChange={() => update({ source: value })}
          aria-describedby={`${id}-desc`}
          className={radioClasses}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor={id} className="cursor-pointer text-body font-semibold text-text">
              {title}
            </label>
            {badge}
          </div>
          <p id={`${id}-desc`} className="text-small text-text-muted">
            {description}
          </p>
        </div>
        {icon}
      </div>
      {/* Les réglages ne s'affichent que pour l'option choisie */}
      {selected && children && <div className="flex flex-col gap-3 sm:pl-[30px]">{children}</div>}
    </div>
  )
}

const AUDIO_SOURCES: { value: AudioSource; icon: typeof Mic }[] = [
  { value: 'room', icon: Mic },
  { value: 'app', icon: Monitor },
  { value: 'both', icon: Headphones },
]

/** Étape 4 · Capture (seule étape dessinée dans le Figma) : direct ou import. */
export function StepCapture({ form, update, errors, onEdit }: StepProps & { onEdit: () => void }) {
  const { t, i18n } = useTranslation()
  const fileRef = useRef<HTMLInputElement>(null)
  const startsAt = `${form.date}T${form.time}`

  return (
    <div className="flex flex-col gap-5">
      {/* Récapitulatif des étapes 1 à 3 */}
      <div className="flex items-center gap-3 rounded-card border border-border bg-background px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold text-text">{form.title}</p>
          <p className="flex flex-wrap gap-x-3.5 gap-y-1 text-small text-text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-3.5" aria-hidden />
              {formatDate(startsAt, i18n.language)} · {form.time}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" aria-hidden />
              {t('newMeeting.capture.participants', { count: form.participantIds.length })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Paperclip className="size-3.5" aria-hidden />
              {t('newMeeting.capture.documents', { count: form.documents.length })}
            </span>
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          {t('newMeeting.capture.edit')}
        </Button>
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-h3 text-text">{t('newMeeting.capture.question')}</legend>

        <CaptureOption
          value="live"
          form={form}
          update={update}
          title={t('newMeeting.capture.live.title')}
          description={t('newMeeting.capture.live.text')}
          badge={<Badge variant="info">{t('newMeeting.capture.live.recommended')}</Badge>}
          icon={<Radio className="size-[22px] shrink-0 text-live" aria-hidden />}
        >
          {/* Source audio : boutons segmentés (radios natifs masqués) */}
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-body font-semibold text-text">{t('newMeeting.capture.audio.label')}</legend>
            <div className="flex overflow-hidden rounded-field border border-border-strong bg-surface">
              {AUDIO_SOURCES.map(({ value, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    'flex h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 border-l border-border-strong px-2 text-small first:border-l-0',
                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-primary',
                    form.audioSource === value ? 'bg-primary font-semibold text-surface' : 'text-text hover:bg-neutral-bg',
                  )}
                >
                  <input
                    type="radio"
                    name="nm-audio"
                    value={value}
                    checked={form.audioSource === value}
                    onChange={() => update({ audioSource: value })}
                    className="sr-only"
                  />
                  <Icon className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">{t(`newMeeting.capture.audio.${value}`)}</span>
                </label>
              ))}
            </div>
            <p className="text-small text-text-muted">{t('newMeeting.capture.audio.hint')}</p>
          </fieldset>

          <div className="grid gap-3 sm:grid-cols-2">
            {(['spokenLanguage', 'minutesLanguage'] as const).map((key) => (
              <div key={key} className="flex flex-col gap-1.5">
                <Label htmlFor={`nm-${key}`}>{t(`newMeeting.capture.${key}`)}</Label>
                <Select value={form[key]} onValueChange={(v) => update({ [key]: v })}>
                  <SelectTrigger id={`nm-${key}`}>
                    <SelectValue />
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
            ))}
          </div>

          {/* Violet = ce qui vient de l'IA (charte) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Switch id="nm-ai" checked={form.aiDraft} onCheckedChange={(v) => update({ aiDraft: v })} />
            <Label htmlFor="nm-ai" className="cursor-pointer">
              {t('newMeeting.capture.ai')}
            </Label>
            <Badge variant="ai">
              <Sparkles aria-hidden />
              {t('newMeeting.capture.aiBadge')}
            </Badge>
          </div>
        </CaptureOption>

        <CaptureOption
          value="import"
          form={form}
          update={update}
          title={t('newMeeting.capture.import.title')}
          description={t('newMeeting.capture.import.text')}
          icon={<Upload className="size-[22px] shrink-0 text-text-muted" aria-hidden />}
        >
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              aria-describedby={errors.importFile ? 'nm-import-error' : undefined}
            >
              <Upload aria-hidden />
              {form.importFile ? t('newMeeting.capture.import.change') : t('newMeeting.capture.import.choose')}
            </Button>
            {form.importFile && (
              <span className="text-small text-text">
                {form.importFile.name} · {formatSize(form.importFile.size, i18n.language)}
              </span>
            )}
            <input
              ref={fileRef}
              type="file"
              hidden
              accept={IMPORT_ACCEPT}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) update({ importFile: { name: f.name, size: f.size } })
                e.target.value = ''
              }}
            />
          </div>
          {errors.importFile && (
            <p id="nm-import-error" className="flex items-center gap-1.5 text-small text-error">
              <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
              {errors.importFile}
            </p>
          )}
        </CaptureOption>
      </fieldset>
    </div>
  )
}
