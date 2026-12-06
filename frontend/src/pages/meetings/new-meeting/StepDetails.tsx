import { useTranslation } from 'react-i18next'
import { Field, Input, Textarea } from '@/components/ui/input'
import type { StepProps } from './form'

/** Étape 1 · Détails : titre, date, heure et ordre du jour. */
export function StepDetails({ form, update, errors }: StepProps) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-4">
      <Field id="nm-title" label={t('newMeeting.details.title')} error={errors.title}>
        <Input
          value={form.title}
          onChange={(e) => update({ title: e.target.value })}
          placeholder={t('newMeeting.details.titlePlaceholder')}
          autoFocus
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="nm-date" label={t('newMeeting.details.date')} error={errors.date}>
          <Input type="date" value={form.date} onChange={(e) => update({ date: e.target.value })} />
        </Field>
        <Field id="nm-time" label={t('newMeeting.details.time')} error={errors.time}>
          <Input type="time" value={form.time} onChange={(e) => update({ time: e.target.value })} />
        </Field>
      </div>
      <Field id="nm-agenda" label={t('newMeeting.details.agenda')} hint={t('newMeeting.details.agendaHint')}>
        <Textarea
          rows={4}
          value={form.agendaText}
          onChange={(e) => update({ agendaText: e.target.value })}
          placeholder={t('newMeeting.details.agendaPlaceholder')}
        />
      </Field>
    </div>
  )
}
