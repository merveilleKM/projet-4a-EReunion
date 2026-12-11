import { Check, CheckCircle2, Lock, Pause, Play, UserPlus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import { useAssignSpeaker } from '@/api/hooks/useReview'
import type { Participant, ReviewData } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { useReviewOutlet } from './review-outlet'

/** Ce que l'écran 08 transmet en ouvrant cette modale, et ce qu'il reçoit au retour. */
export interface AssignReturnState {
  /** Bloc à rouvrir après l'attribution (modale ouverte depuis le tiroir 08). */
  returnTo?: string
  /** Message affiché dans le tiroir : « SPEAKER_04 a été attribué à Karim Benali ». */
  assigned?: { label: string; name: string }
}

type Choice = { kind: 'participant'; id: string } | { kind: 'merge'; id: string } | null

const mmss = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

/**
 * 16 · Assign speaker — route /meetings/:id/speakers/:speakerId (UC3).
 * « Qui est SPEAKER_04 ? » : on écoute un extrait, puis on attribue la voix à un participant
 * (ou on la fusionne avec un autre intervenant détecté). Tous ses blocs changent en une fois.
 */
export default function AssignSpeakerDialog() {
  const { speakerId = '' } = useParams()
  const { meeting, review } = useReviewOutlet()
  const speaker = review.speakers.find((s) => s.id === speakerId)

  // Voix inconnue (ou déjà fusionnée) : retour à la relecture
  if (!speaker) return <Navigate to=".." replace />

  return (
    <AssignContent
      key={speaker.id}
      speakerId={speaker.id}
      review={review}
      meetingId={meeting.id}
      meetingParticipants={meeting.participants}
      readOnly={meeting.status === 'validated'}
    />
  )
}

function AssignContent({
  speakerId,
  review,
  meetingId,
  meetingParticipants,
  readOnly,
}: {
  speakerId: string
  review: ReviewData
  meetingId: string
  meetingParticipants: Participant[]
  readOnly: boolean
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const assign = useAssignSpeaker()
  const returnTo = (location.state as AssignReturnState | null)?.returnTo

  const speaker = review.speakers.find((s) => s.id === speakerId)!
  const blockCount = review.blocks.filter((b) => b.speakerId === speakerId).length
  // Participants proposés : ceux de la réunion + ceux ajoutés depuis l'annuaire réel
  const known = useKnownParticipants()
  const [added, setAdded] = useState<Participant[]>([])
  const candidates = [...meetingParticipants, ...added]
  const directory = (known.data ?? []).filter((p) => !candidates.some((c) => c.name.toLowerCase() === p.name.toLowerCase()))
  const others = review.speakers.filter((s) => s.id !== speakerId)

  // Voix déjà identifiée (correction) : son participant est présélectionné
  const [choice, setChoice] = useState<Choice>(
    speaker.participantId ? { kind: 'participant', id: speaker.participantId } : null,
  )

  const back = (state?: AssignReturnState) =>
    navigate(returnTo ? `../blocks/${returnTo}` : '..', { state })

  const submit = () => {
    if (!choice) return
    const participant = choice.kind === 'participant' ? candidates.find((p) => p.id === choice.id) : undefined
    const name = participant?.name ?? others.find((s) => s.id === choice.id)?.label ?? ''
    assign.mutate(
      { meetingId, speakerId, participant, mergeInto: choice.kind === 'merge' ? choice.id : undefined },
      {
        onSuccess: () => {
          toast.success(t('assignSpeaker.done', { label: speaker.label, name }))
          back({ assigned: { label: speaker.label, name } })
        },
        onError: () => toast.error(t('assignSpeaker.error')),
      },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && back()}>
      <DialogContent closeLabel={t('common.close')} className="max-w-[480px] overflow-hidden p-0">
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto p-6">
          <div className="pr-8">
            <DialogTitle>{t('assignSpeaker.title', { label: speaker.label })}</DialogTitle>
            <DialogDescription className="mt-0.5 text-small">
              {t('assignSpeaker.subtitle', { count: blockCount, time: mmss(speaker.talkSec) })}
            </DialogDescription>
          </div>

          <VoiceSample review={review} speakerId={speakerId} />

          {readOnly && (
            <p className="flex items-center gap-2 rounded-card bg-neutral-bg px-3 py-2.5 text-small text-text-muted">
              <Lock className="size-4 shrink-0" aria-hidden />
              {t('editBlock.readOnly')}
            </p>
          )}

          <fieldset disabled={readOnly || assign.isPending} className="flex min-w-0 flex-col gap-4">
            <fieldset className="flex min-w-0 flex-col gap-2.5">
              <legend className="mb-2.5 text-body font-semibold text-text">{t('assignSpeaker.participants')}</legend>
              {candidates.map((p) => {
                const checked = choice?.kind === 'participant' && choice.id === p.id
                return (
                  <label
                    key={p.id}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-card border px-3 py-2.5',
                      'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                      checked ? 'border-primary bg-primary-light' : 'border-border bg-surface hover:bg-background',
                    )}
                  >
                    <input
                      type="radio"
                      name="assign-participant"
                      value={p.id}
                      checked={checked}
                      onChange={() => setChoice({ kind: 'participant', id: p.id })}
                      className="peer sr-only"
                    />
                    {/* Rond du bouton radio (le vrai bouton est masqué mais reste accessible) */}
                    <span
                      className={cn(
                        'flex size-[18px] shrink-0 items-center justify-center rounded-full border bg-surface',
                        checked ? 'border-primary' : 'border-border-strong',
                      )}
                      aria-hidden
                    >
                      {checked && <span className="size-2.5 rounded-full bg-primary" />}
                    </span>
                    <SpeakerChip name={p.name} color={p.color} className="min-w-0" />
                    {p.jobTitle && <span className="ml-auto truncate text-small text-text-muted">{p.jobTitle}</span>}
                  </label>
                )
              })}
            </fieldset>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="self-start" disabled={directory.length === 0}>
                  <UserPlus aria-hidden />
                  {t('assignSpeaker.newParticipant')}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-72 overflow-y-auto">
                {directory.map((p) => (
                  <DropdownMenuItem
                    key={p.id}
                    onSelect={() => {
                      setAdded((list) => [...list, p])
                      setChoice({ kind: 'participant', id: p.id })
                    }}
                  >
                    <Avatar name={p.name} size="sm" colorClassName={solidBg[p.color]} />
                    {p.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {others.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="assign-merge">{t('assignSpeaker.merge')}</Label>
                <Select
                  value={choice?.kind === 'merge' ? choice.id : ''}
                  onValueChange={(id) => setChoice({ kind: 'merge', id })}
                >
                  <SelectTrigger id="assign-merge">
                    <SelectValue placeholder={t('assignSpeaker.mergePlaceholder')} />
                  </SelectTrigger>
                  <SelectContent>
                    {others.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        <SpeakerChip name={s.label} color={s.color} unknown={!s.participantId} />
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </fieldset>

          <p className="flex items-center gap-2 text-small text-text-muted">
            <CheckCircle2 className="size-3.5 shrink-0 text-success" aria-hidden />
            {t('assignSpeaker.allBlocks', { count: blockCount, label: speaker.label })}
          </p>
        </div>

        <footer className="flex justify-end gap-3 border-t border-border px-6 py-4">
          <Button variant="secondary" onClick={() => back()} disabled={assign.isPending}>
            {t('assignSpeaker.cancel')}
          </Button>
          {!readOnly && (
            <Button onClick={submit} disabled={!choice || assign.isPending}>
              <Check aria-hidden />
              {t('assignSpeaker.assign')}
            </Button>
          )}
        </footer>
      </DialogContent>
    </Dialog>
  )
}

/** Hauteurs des barres de l'onde, reprises du Figma. */
const BARS = [6, 12, 18, 10, 20, 14, 8, 16, 22, 12, 6, 14, 18, 10, 8, 12, 16, 6]
const SAMPLE_SEC = 10

/**
 * Extrait de 10 s de la voix (simulé, pas encore de média) : l'onde se remplit
 * et la première phrase de l'intervenant s'affiche pour aider à le reconnaître.
 */
function VoiceSample({ review, speakerId }: { review: ReviewData; speakerId: string }) {
  const { t } = useTranslation()
  const [playing, setPlaying] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const quote =
    review.lines.find((l) => l.speakerId === speakerId)?.text ?? review.blocks.find((b) => b.speakerId === speakerId)?.text

  // Heure (fictive) de début de l'extrait, recalculée à chaque reprise après une pause
  const startedAt = useRef(0)

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => {
      const e = (Date.now() - startedAt.current) / 1000
      setElapsed(Math.min(e, SAMPLE_SEC))
      if (e >= SAMPLE_SEC) setPlaying(false)
    }, 100)
    return () => clearInterval(timer)
  }, [playing])

  const toggle = () => {
    if (!playing) {
      const from = elapsed >= SAMPLE_SEC ? 0 : elapsed
      startedAt.current = Date.now() - from * 1000
      setElapsed(from)
    }
    setPlaying(!playing)
  }

  return (
    <div className="flex flex-col gap-2 rounded-card bg-background px-3 py-2.5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? t('assignSpeaker.sample.pause') : t('assignSpeaker.sample.play')}
          className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-surface hover:bg-primary-hover"
        >
          {playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
        </button>
        <div className="flex h-6 items-center gap-0.5" aria-hidden>
          {BARS.map((h, i) => (
            <span
              key={i}
              className={cn('w-[3px] rounded-[2px]', i / BARS.length < elapsed / SAMPLE_SEC ? 'bg-primary' : 'bg-speaker-slate')}
              style={{ height: h }}
            />
          ))}
        </div>
        <span className="ml-auto text-small text-text-muted">
          {elapsed > 0 ? `00:${String(Math.floor(elapsed)).padStart(2, '0')} / 00:${SAMPLE_SEC}` : t('assignSpeaker.sample.label')}
        </span>
      </div>
      {elapsed > 0 && quote && (
        <p className="text-small italic text-text" aria-live="polite">
          {t('assignSpeaker.sample.quote', { text: quote })}
        </p>
      )}
    </div>
  )
}
