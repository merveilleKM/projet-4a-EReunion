import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useUpdateMeeting } from '@/api/hooks/useMeetings'
import type { Meeting } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

/**
 * « Modifier la réunion » (écran 04) : titre, date, heure et ordre du jour.
 * Mêmes champs et mêmes règles que l'étape 1 de la modale Nouvelle réunion.
 */
export function EditMeetingDialog({ meeting, onClose }: { meeting: Meeting; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const mutation = useUpdateMeeting()
  const [title, setTitle] = useState(meeting.title)
  const [date, setDate] = useState(meeting.startsAt.slice(0, 10))
  const [time, setTime] = useState(meeting.startsAt.slice(11, 16))
  const [agendaText, setAgendaText] = useState((meeting.agenda ?? []).join('\n'))
  const [errors, setErrors] = useState<{ title?: string; date?: string; time?: string }>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = {
      title: title.trim() ? undefined : t('newMeeting.errors.title'),
      date: date ? undefined : t('newMeeting.errors.date'),
      time: time ? undefined : t('newMeeting.errors.time'),
    }
    setErrors(next)
    if (next.title || next.date || next.time) return

    const agenda = agendaText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    mutation.mutate(
      { id: meeting.id, patch: { title: title.trim(), startsAt: `${date}T${time}:00`, agenda } },
      {
        onSuccess: () => {
          toast.success(t('ready.edit.saved'))
          onClose()
        },
        onError: () => toast.error(t('ready.edit.error')),
      },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t('common.close')}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{t('ready.edit.title')}</DialogTitle>
            <DialogDescription>{t('ready.edit.text')}</DialogDescription>
          </DialogHeader>

          <Field id="edit-title" label={t('newMeeting.details.title')} error={errors.title}>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="edit-date" label={t('newMeeting.details.date')} error={errors.date}>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field id="edit-time" label={t('newMeeting.details.time')} error={errors.time}>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          <Field id="edit-agenda" label={t('newMeeting.details.agenda')} hint={t('newMeeting.details.agendaHint')}>
            <Textarea rows={4} value={agendaText} onChange={(e) => setAgendaText(e.target.value)} />
          </Field>

          <DialogFooter>
            <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
              {t('ready.edit.cancel')}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {t('ready.edit.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
