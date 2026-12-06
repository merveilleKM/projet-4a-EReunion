import { AlertTriangle, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { people } from '@/api/mock/participants'
import { solidBg } from '@/components/meeting/colors'
import { Avatar } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type { StepProps } from './form'

const directory = Object.values(people)

/**
 * Étape 2 · Participants : on coche les personnes invitées.
 * Leurs noms serviront à identifier les intervenants (UC3).
 */
export function StepParticipants({ form, update, errors }: StepProps) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const visible = directory.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  const toggle = (id: string, checked: boolean) =>
    update({
      participantIds: checked ? [...form.participantIds, id] : form.participantIds.filter((x) => x !== id),
    })

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={errors.participants ? 'nm-participants-error' : undefined}>
      <legend className="mb-3 text-body font-semibold text-text">
        {t('newMeeting.participants.legend')}{' '}
        <span className="font-normal text-text-muted">
          ({t('newMeeting.participants.selected', { count: form.participantIds.length })})
        </span>
      </legend>

      <div className="flex h-[38px] items-center gap-2 rounded-field border border-border-strong bg-surface px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary">
        <Search className="size-4 shrink-0 text-text-placeholder" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('newMeeting.participants.search')}
          aria-label={t('newMeeting.participants.search')}
          className="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-text-placeholder"
        />
      </div>

      <ul className="flex max-h-64 flex-col overflow-y-auto rounded-card border border-border">
        {visible.map((p) => {
          const checked = form.participantIds.includes(p.id)
          return (
            <li key={p.id} className="border-b border-border last:border-b-0">
              <label
                htmlFor={`nm-p-${p.id}`}
                className={cn('flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-background', checked && 'bg-primary-light')}
              >
                <Checkbox id={`nm-p-${p.id}`} checked={checked} onCheckedChange={(v) => toggle(p.id, v === true)} />
                <Avatar name={p.name} size="sm" colorClassName={solidBg[p.color]} />
                <span className="text-body text-text">{p.name}</span>
              </label>
            </li>
          )
        })}
        {visible.length === 0 && (
          <li className="px-3 py-4 text-center text-small text-text-muted">{t('newMeeting.participants.none')}</li>
        )}
      </ul>

      {errors.participants && (
        <p id="nm-participants-error" className="flex items-center gap-1.5 text-small text-error">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {errors.participants}
        </p>
      )}
    </fieldset>
  )
}
