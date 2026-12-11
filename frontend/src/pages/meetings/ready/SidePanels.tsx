import { AlertTriangle, FileText, Plus, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { colorForKey, personKey } from '@/api/client'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import type { Meeting, MeetingDocument, Participant } from '@/api/types'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Avatar } from '@/components/ui/avatar'
import { solidBg } from '@/components/meeting/colors'
import { formatSize } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * Consentement RGPD : la case doit être cochée avant de lancer l'enregistrement.
 * `required` = false (paramètres, écran 15) : la carte reste un simple rappel, sans case à cocher.
 * Fond ambre (warning) comme dans le Figma : c'est une étape obligatoire, pas une erreur.
 */
export function ConsentCard({
  required,
  keepMonths,
  checked,
  onCheckedChange,
  error,
  checkboxRef,
}: {
  required: boolean
  keepMonths: number
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  error?: string
  checkboxRef: Ref<HTMLButtonElement>
}) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 rounded-card border bg-warning-bg p-5',
        error ? 'border-error' : 'border-warning/30',
      )}
    >
      <h2 className="flex items-center gap-2.5 text-h3 text-text">
        <ShieldCheck className="size-5 shrink-0 text-warning" aria-hidden />
        {t('ready.consent.title')}
      </h2>
      <p id="ready-consent-desc" className="text-small text-text-muted">
        {t('ready.consent.text')} {t('ready.consent.keepFor', { count: keepMonths })}
      </p>
      {required && (
        <div className="flex items-center gap-2">
          <Checkbox
            ref={checkboxRef}
            id="ready-consent"
            checked={checked}
            onCheckedChange={(v) => onCheckedChange(v === true)}
            aria-describedby={error ? 'ready-consent-desc ready-consent-error' : 'ready-consent-desc'}
            aria-invalid={error ? true : undefined}
          />
          <label htmlFor="ready-consent" className="cursor-pointer text-body font-semibold text-text">
            {t('ready.consent.check')}
          </label>
        </div>
      )}
      {error && (
        <p id="ready-consent-error" role="alert" className="flex items-center gap-1.5 text-small text-error">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  )
}

/** Participants attendus, avec ajout libre (nom + fonction) ou depuis l'annuaire réel. */
export function ParticipantsCard({
  participants,
  onAdd,
  adding,
}: {
  participants: Participant[]
  onAdd: (p: Participant) => void
  adding: boolean
}) {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const known = useKnownParticipants()
  const [name, setName] = useState('')
  const [role, setRole] = useState('')

  const invitedKeys = new Set(participants.map((p) => personKey(p.name)))
  const others = (known.data ?? []).filter((p) => !invitedKeys.has(personKey(p.name)))

  const handleAddCustom = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd({
      id: `new-${Date.now()}`,
      name: trimmed,
      color: colorForKey(trimmed),
      jobTitle: role.trim() || undefined,
    })
    setName('')
    setRole('')
  }

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-h3 text-text">{t('ready.participants.title', { count: participants.length })}</h2>
          <p className="text-small text-text-muted">{t('ready.participants.text')}</p>
        </div>
        {others.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" disabled={adding} aria-label={t('ready.participants.addLabel')}>
                <Plus aria-hidden />
                {t('ready.participants.add')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="max-h-72 overflow-y-auto">
              {others.map((p) => (
                <DropdownMenuItem key={p.id} onSelect={() => onAdd(p)}>
                  <Avatar name={p.name} size="sm" colorClassName={solidBg[p.color]} />
                  {p.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {participants.length === 0 ? (
        <p className="text-small text-text-muted">{t('ready.participants.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {participants.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <SpeakerChip name={p.name} color={p.color} />
              {p.jobTitle && <span className="ml-auto truncate text-small text-text-muted">{p.jobTitle}</span>}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAddCustom} className="flex flex-col gap-2 border-t border-border pt-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Input
            aria-label={isFr ? 'Nom du participant' : 'Participant name'}
            placeholder={isFr ? 'Nom' : 'Name'}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            aria-label={isFr ? 'Fonction' : 'Role'}
            placeholder={isFr ? 'Fonction (optionnel)' : 'Role (optional)'}
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </div>
        <Button type="submit" variant="secondary" size="sm" disabled={adding || !name.trim()}>
          <Plus aria-hidden />
          {t('ready.participants.add')}
        </Button>
      </form>
    </Card>
  )
}

/** Ordre du jour numéroté (numéros en police mono, comme le Figma). */
export function AgendaCard({ meeting }: { meeting: Meeting }) {
  const { t } = useTranslation()
  const items = meeting.agenda ?? []
  return (
    <Card className="flex flex-col gap-2 p-5">
      <h2 className="text-h3 text-text">{t('ready.agenda.title')}</h2>
      {items.length === 0 ? (
        <p className="text-small text-text-muted">{t('ready.agenda.empty')}</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map((item, i) => (
            <li key={i} className="flex items-baseline gap-2.5">
              <span className="font-mono text-[12px] leading-4 text-text-muted" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-body text-text">{item}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}

/** Type de fichier -> libellé et couleur de la pastille (vert = tableur, rouge = PDF…). */
function fileKind(name: string) {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (['xls', 'xlsx', 'csv'].includes(ext)) return { key: 'excel', box: 'bg-success-bg text-success' }
  if (ext === 'pdf') return { key: 'pdf', box: 'bg-error-bg text-error' }
  if (['ppt', 'pptx'].includes(ext)) return { key: 'powerpoint', box: 'bg-warning-bg text-warning' }
  if (['doc', 'docx'].includes(ext)) return { key: 'word', box: 'bg-info-bg text-info' }
  return { key: 'other', box: 'bg-neutral-bg text-neutral' }
}

export function DocumentsCard({ documents }: { documents: MeetingDocument[] }) {
  const { t, i18n } = useTranslation()
  return (
    <Card className="flex flex-col gap-3 p-5">
      <h2 className="text-h3 text-text">{t('ready.documents.title')}</h2>
      {documents.length === 0 ? (
        <p className="text-small text-text-muted">{t('ready.documents.empty')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {documents.map((d) => {
            const kind = fileKind(d.name)
            return (
              <li key={d.name} className="flex items-center gap-2.5">
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-field', kind.box)}>
                  <FileText className="size-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-body font-semibold text-text">{d.name}</span>
                  <span className="block text-small text-text-muted">
                    {t(`ready.documents.types.${kind.key}`)} · {formatSize(d.size, i18n.language)}
                  </span>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}
