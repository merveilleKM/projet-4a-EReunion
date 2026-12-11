import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { Speaker, ThemeKey } from '@/api/types'
import { THEME_KEYS } from '@/components/meeting/themes'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatClock, parseClock } from '@/lib/format'

const NONE = 'none'

/**
 * Ajout manuel d'une note ou d'un bloc horodaté (écrans 05 et 07).
 * Respecte la règle backend start_time < end_time et permet de choisir l'intervenant et le thème.
 */
export function AddBlockDialog({
  kind,
  atSec,
  speakers,
  onSubmit,
  onClose,
}: {
  kind: 'note' | 'block'
  atSec: number
  speakers?: Speaker[]
  onSubmit: (value: { text: string; theme?: ThemeKey; speakerId?: string; startSec: number; endSec: number }) => void
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const [startText, setStartText] = useState(() => formatClock(atSec))
  const [endText, setEndText] = useState(() => formatClock(atSec + 10))
  const [speakerId, setSpeakerId] = useState<string>(() => speakers?.[0]?.id ?? NONE)
  const [text, setText] = useState('')
  const [theme, setTheme] = useState<string>(NONE)
  const [error, setError] = useState<string>()
  const [timeError, setTimeError] = useState<string>()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const startSec = parseClock(startText)
    const endSec = parseClock(endText)
    if (startSec === null || endSec === null || endSec <= startSec) {
      setTimeError(
        isFr
          ? 'Indiquez des minutages valides avec fin > début (ex. 00:00:10 → 00:00:30).'
          : 'Enter valid timestamps with end strictly after start (e.g. 00:00:10 → 00:00:30).',
      )
      return
    }
    if (!text.trim()) {
      setError(t('live.add.required'))
      return
    }
    onSubmit({
      text: text.trim(),
      theme: theme === NONE ? undefined : (theme as ThemeKey),
      speakerId: speakerId === NONE ? undefined : speakerId,
      startSec,
      endSec,
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t('common.close')}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{t(`live.add.${kind}Title`)}</DialogTitle>
            <DialogDescription>{t('live.add.text', { time: formatClock(atSec) })}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3">
            <Field id="live-add-start" label={t('editBlock.start')}>
              <Input
                value={startText}
                onChange={(e) => {
                  setStartText(e.target.value)
                  setTimeError(undefined)
                }}
                className="font-mono text-[13px]"
              />
            </Field>
            <Field id="live-add-end" label={t('editBlock.end')} error={timeError}>
              <Input
                value={endText}
                onChange={(e) => {
                  setEndText(e.target.value)
                  setTimeError(undefined)
                }}
                className="font-mono text-[13px]"
              />
            </Field>
          </div>

          {speakers && speakers.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="live-add-speaker">{t('editBlock.speaker')}</Label>
              <Select value={speakerId} onValueChange={setSpeakerId}>
                <SelectTrigger id="live-add-speaker">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{isFr ? 'Non attribué' : 'Unassigned'}</SelectItem>
                  {speakers
                    .filter((s) => s.id !== 'unassigned')
                    .map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="live-add-theme">{t('live.add.theme')}</Label>
            <Select value={theme} onValueChange={setTheme}>
              <SelectTrigger id="live-add-theme">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{t('live.add.noTheme')}</SelectItem>
                {THEME_KEYS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {t(`themes.${k}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Field id="live-add-text" label={t('live.add.label')} error={error}>
            <Textarea
              rows={4}
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setError(undefined)
              }}
            />
          </Field>

          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              {t('live.add.cancel')}
            </Button>
            <Button type="submit">{t('live.add.save')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
