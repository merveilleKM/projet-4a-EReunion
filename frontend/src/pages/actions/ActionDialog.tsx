import { Flag, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ACTION_STATUSES, type ActionRow, type MeetingRef } from '@/api/actions'
import { useDeleteAction, useSaveAction } from '@/api/hooks/useActions'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import type { ActionStatus, MinuteBlock } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { decisionText } from '@/lib/decisions'
import { formatClock, formatShortDate } from '@/lib/format'

/** Ce que la boîte ouvre : une action existante, une action issue d'une décision, ou une action vide. */
export type ActionDialogTarget =
  | { kind: 'edit'; row: ActionRow }
  | { kind: 'fromDecision'; meeting: MeetingRef; block: MinuteBlock }
  | { kind: 'new' }

type Errors = Partial<Record<'text' | 'owner' | 'meeting', string>>

/**
 * Création / modification d'une action (UC6) : texte, responsable, échéance, état, réunion source.
 * Pas d'écran dédié dans le Figma : boîte de dialogue ouverte par « Nouvelle action »,
 * « Créer une action » (journal des décisions) ou un clic sur une action du tableau.
 */
export function ActionDialog({
  target,
  meetings,
  onClose,
}: {
  target: ActionDialogTarget
  meetings: MeetingRef[]
  onClose: () => void
}) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const save = useSaveAction()
  const remove = useDeleteAction()
  const knownParticipants = useKnownParticipants()
  const participantList = knownParticipants.data ?? []
  const row = target.kind === 'edit' ? target.row : undefined
  const decision = target.kind === 'fromDecision' ? target : undefined

  const [text, setText] = useState(row?.action.text ?? '')
  const [owner, setOwner] = useState(row?.owner?.participantId ?? '')
  const [due, setDue] = useState(row?.action.due ?? '')
  const [status, setStatus] = useState<ActionStatus>(row?.status ?? 'todo')
  const [meetingId, setMeetingId] = useState(row?.meeting.id ?? decision?.meeting.id ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const busy = save.isPending || remove.isPending

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!text.trim()) next.text = t('actions.dialog.errors.text')
    if (!owner) next.owner = t('actions.dialog.errors.owner')
    if (!meetingId) next.meeting = t('actions.dialog.errors.meeting')
    setErrors(next)
    const first = (['text', 'owner', 'meeting'] as const).find((k) => next[k])
    if (first) {
      document.getElementById(`action-${first}`)?.focus()
      return
    }
    const person = participantList.find((p) => p.id === owner)
    if (!person) return
    save.mutate(
      {
        meetingId,
        owner: person,
        action: {
          id: row?.action.id ?? `a-${Date.now()}`,
          blockId: row?.action.blockId ?? decision?.block.id,
          text: text.trim(),
          due: due || undefined,
          status,
        },
      },
      {
        onSuccess: () => {
          toast.success(row ? t('actions.dialog.saved') : t('actions.dialog.created'))
          onClose()
        },
        onError: () => toast.error(t('actions.dialog.error')),
      },
    )
  }

  const destroy = () =>
    row &&
    remove.mutate(
      { meetingId: row.meeting.id, actionId: row.action.id },
      {
        onSuccess: () => {
          toast.success(t('actions.dialog.deleted'))
          onClose()
        },
        onError: () => toast.error(t('actions.dialog.error')),
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t('common.close')}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader className="mb-0">
            <DialogTitle>{row ? t('actions.dialog.editTitle') : t('actions.dialog.newTitle')}</DialogTitle>
            <DialogDescription className="text-small">{t('actions.dialog.text')}</DialogDescription>
          </DialogHeader>

          {decision && (
            <p className="flex items-start gap-2 rounded-card bg-success-bg px-3 py-2.5 text-small text-text">
              <Flag className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span>
                {decisionText(decision.block)}
                <span className="block text-text-muted">
                  {decision.meeting.title} · {formatShortDate(decision.meeting.startsAt, i18n.language)} ·{' '}
                  {formatClock(decision.block.startSec)}
                </span>
              </span>
            </p>
          )}

          <Field id="action-text" label={t('actions.dialog.fields.text')} error={errors.text}>
            <Textarea
              rows={2}
              className="min-h-0"
              value={text}
              onChange={(e) => {
                setText(e.target.value)
                setErrors((x) => ({ ...x, text: undefined }))
              }}
              placeholder={t('actions.dialog.fields.textPlaceholder')}
              autoFocus
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="action-owner" label={t('actions.dialog.fields.owner')} error={errors.owner}>
              <SelectField
                value={owner}
                onChange={(v) => {
                  setOwner(v)
                  setErrors((x) => ({ ...x, owner: undefined }))
                }}
                placeholder={t('actions.dialog.fields.ownerPlaceholder')}
                options={participantList.map((p) => ({ value: p.id, label: p.name }))}
              />
            </Field>
            <Field id="action-due" label={t('actions.dialog.fields.due')}>
              <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="action-status" label={t('actions.dialog.fields.status')}>
              <SelectField
                value={status}
                onChange={(v) => setStatus(v as ActionStatus)}
                options={ACTION_STATUSES.map((s) => ({ value: s, label: t(`actions.status.${s}`) }))}
              />
            </Field>
            <Field
              id="action-meeting"
              label={t('actions.dialog.fields.meeting')}
              error={errors.meeting}
              hint={row || decision ? t('actions.dialog.fields.meetingLocked') : undefined}
            >
              <SelectField
                value={meetingId}
                onChange={(v) => {
                  setMeetingId(v)
                  setErrors((x) => ({ ...x, meeting: undefined }))
                }}
                disabled={Boolean(row || decision)}
                placeholder={t('actions.dialog.fields.meetingPlaceholder')}
                options={meetings.map((m) => ({ value: m.id, label: `${m.title} · ${formatShortDate(m.startsAt, i18n.language)}` }))}
              />
            </Field>
          </div>

          <DialogFooter className="mt-2 sm:items-center">
            {row && (
              <Button
                variant="ghost"
                className="text-error hover:bg-error-bg sm:mr-auto"
                onClick={destroy}
                disabled={busy}
              >
                <Trash2 aria-hidden />
                {t('actions.dialog.delete')}
              </Button>
            )}
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              {t('actions.dialog.cancel')}
            </Button>
            <Button type="submit" disabled={busy}>
              {row ? t('actions.dialog.save') : t('actions.dialog.create')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * Liste déroulante utilisable dans <Field> : Field injecte id / aria-* dans l'enfant,
 * qu'on transmet au déclencheur (c'est lui qui reçoit le focus).
 */
function SelectField({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  ...aria
}: {
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  placeholder?: string
  disabled?: boolean
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger {...aria} className="aria-invalid:border-error">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
