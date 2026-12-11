import { AlertTriangle, Plus, Search, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { colorForKey, personKey } from '@/api/client'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import type { Participant } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { StepProps } from './form'

/**
 * Étape 2 · Participants : ajout libre (nom + fonction) ou sélection parmi les participants
 * déjà rencontrés dans les réunions enregistrées en base de données.
 */
export function StepParticipants({ form, update, errors }: StepProps) {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const known = useKnownParticipants()
  const [query, setQuery] = useState('')
  const [customName, setCustomName] = useState('')
  const [customRole, setCustomRole] = useState('')

  const selectedKeys = new Set(form.participants.map((p) => personKey(p.name)))
  const directory = known.data ?? []
  const visible = directory.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))

  const toggleFromDirectory = (p: Participant, checked: boolean) => {
    const key = personKey(p.name)
    if (checked) {
      if (selectedKeys.has(key)) return
      update({ participants: [...form.participants, p] })
    } else {
      update({ participants: form.participants.filter((x) => personKey(x.name) !== key) })
    }
  }

  const addCustom = (e: FormEvent) => {
    e.preventDefault()
    const name = customName.trim()
    if (!name) return
    const key = personKey(name)
    if (selectedKeys.has(key)) {
      setCustomName('')
      setCustomRole('')
      return
    }
    const created: Participant = {
      id: `new-${Date.now()}`,
      name,
      color: colorForKey(name),
      jobTitle: customRole.trim() || undefined,
    }
    update({ participants: [...form.participants, created] })
    setCustomName('')
    setCustomRole('')
  }

  const removeSelected = (name: string) => {
    const key = personKey(name)
    update({ participants: form.participants.filter((x) => personKey(x.name) !== key) })
  }

  return (
    <fieldset className="flex flex-col gap-4" aria-describedby={errors.participants ? 'nm-participants-error' : undefined}>
      <legend className="mb-1 text-body font-semibold text-text">
        {t('newMeeting.participants.legend')}{' '}
        <span className="font-normal text-text-muted">
          ({t('newMeeting.participants.selected', { count: form.participants.length })})
        </span>
      </legend>

      {/* Ajout libre d'un participant (nom + fonction) */}
      <form onSubmit={addCustom} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input
          aria-label={isFr ? 'Nom du participant' : 'Participant name'}
          placeholder={isFr ? 'Nom (ex. Alice Dupont)' : 'Name (e.g. Alice Dupont)'}
          value={customName}
          onChange={(e) => setCustomName(e.target.value)}
        />
        <Input
          aria-label={isFr ? 'Fonction (optionnel)' : 'Role / title (optional)'}
          placeholder={isFr ? 'Fonction (ex. Resp. Marketing)' : 'Role (e.g. Marketing Manager)'}
          value={customRole}
          onChange={(e) => setCustomRole(e.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={!customName.trim()}>
          <Plus aria-hidden />
          {isFr ? 'Ajouter' : 'Add'}
        </Button>
      </form>

      {/* Participants déjà ajoutés pour cette réunion */}
      {form.participants.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {form.participants.map((p) => (
            <li
              key={personKey(p.name)}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-3 pr-2"
            >
              <SpeakerChip name={p.name} color={p.color} />
              {p.jobTitle && <span className="text-caption text-text-muted">({p.jobTitle})</span>}
              <button
                type="button"
                onClick={() => removeSelected(p.name)}
                aria-label={`${t('common.close')} ${p.name}`}
                className="cursor-pointer rounded-full p-0.5 text-text-muted hover:bg-error-bg hover:text-error"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Suggestions issues des réunions existantes en base */}
      {directory.length > 0 && (
        <div className="flex flex-col gap-2">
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

          <ul className="flex max-h-52 flex-col overflow-y-auto rounded-card border border-border">
            {visible.map((p) => {
              const checked = selectedKeys.has(personKey(p.name))
              return (
                <li key={p.id} className="border-b border-border last:border-b-0">
                  <label
                    htmlFor={`nm-p-${p.id}`}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-background',
                      checked && 'bg-primary-light',
                    )}
                  >
                    <Checkbox
                      id={`nm-p-${p.id}`}
                      checked={checked}
                      onCheckedChange={(v) => toggleFromDirectory(p, v === true)}
                    />
                    <Avatar name={p.name} size="sm" colorClassName={solidBg[p.color]} />
                    <span className="text-body text-text">{p.name}</span>
                    {p.jobTitle && <span className="ml-auto truncate text-small text-text-muted">{p.jobTitle}</span>}
                  </label>
                </li>
              )
            })}
            {visible.length === 0 && (
              <li className="px-3 py-4 text-center text-small text-text-muted">{t('newMeeting.participants.none')}</li>
            )}
          </ul>
        </div>
      )}

      {errors.participants && (
        <p id="nm-participants-error" className="flex items-center gap-1.5 text-small text-error">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {errors.participants}
        </p>
      )}
    </fieldset>
  )
}
