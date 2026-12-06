import { ArrowLeft, ChevronRight, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useCreateMeeting } from '@/api/hooks/useMeetings'
import { people } from '@/api/mock/participants'
import type { NewMeetingInput } from '@/api/types'
import { Stepper } from '@/components/common/Stepper'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/use-toast'
import {
  agendaItems,
  IMPORT_MAX_BYTES,
  initialForm,
  type FormErrors,
  type NewMeetingForm,
} from './new-meeting/form'
import { StepCapture } from './new-meeting/StepCapture'
import { StepDetails } from './new-meeting/StepDetails'
import { StepDocuments } from './new-meeting/StepDocuments'
import { StepParticipants } from './new-meeting/StepParticipants'

/**
 * 03 · New meeting — route /meetings/new (UC1, déclenche UC10 en cas d'import).
 * Modale en 4 étapes : Détails → Participants → Documents → Capture.
 * Seule l'étape Capture est dessinée dans le Figma ; les 3 autres reprennent
 * le même design system et les informations du récapitulatif de l'étape 4.
 * /meetings/new?mode=import présélectionne l'import d'un enregistrement.
 */

const STEP_KEYS = ['details', 'participants', 'documents', 'capture'] as const
const allPeople = Object.values(people)

export default function NewMeetingDialog() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const createMutation = useCreateMeeting()
  const bodyRef = useRef<HTMLDivElement>(null)

  const [step, setStep] = useState(1)
  const [form, setForm] = useState<NewMeetingForm>(() =>
    initialForm(params.get('mode') === 'import' ? 'import' : 'live'),
  )
  const [errors, setErrors] = useState<FormErrors>({})

  const close = () => navigate('..')

  /** Met à jour le formulaire et efface l'erreur du champ modifié. */
  const update = (patch: Partial<NewMeetingForm>) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      if ('title' in patch) delete next.title
      if ('date' in patch) delete next.date
      if ('time' in patch) delete next.time
      if ('participantIds' in patch) delete next.participants
      if ('importFile' in patch || 'source' in patch) delete next.importFile
      return next
    })
  }

  /** Règles de validation de chaque étape. */
  const validate = (s: number, scheduleOnly = false): FormErrors => {
    const e: FormErrors = {}
    if (s === 1) {
      if (!form.title.trim()) e.title = t('newMeeting.errors.title')
      if (!form.date) e.date = t('newMeeting.errors.date')
      if (!form.time) e.time = t('newMeeting.errors.time')
    }
    if (s === 2 && form.participantIds.length === 0) e.participants = t('newMeeting.errors.participants')
    if (s === 4 && form.source === 'import' && !scheduleOnly) {
      if (!form.importFile) e.importFile = t('newMeeting.errors.importFile')
      else if (form.importFile.size > IMPORT_MAX_BYTES) e.importFile = t('newMeeting.errors.importSize')
    }
    return e
  }

  const goTo = (s: number) => {
    setStep(s)
    bodyRef.current?.scrollTo({ top: 0 })
  }

  const next = () => {
    const e = validate(step)
    setErrors(e)
    if (Object.keys(e).length === 0) goTo(step + 1)
  }

  const submit = (scheduleOnly: boolean) => {
    const e = validate(4, scheduleOnly)
    setErrors(e)
    if (Object.keys(e).length > 0) return

    const input: NewMeetingInput = {
      title: form.title.trim(),
      startsAt: `${form.date}T${form.time}:00`,
      agenda: agendaItems(form),
      participants: allPeople.filter((p) => form.participantIds.includes(p.id)),
      documentNames: form.documents.map((d) => d.name),
      source: form.source,
      capture: {
        audioSource: form.audioSource,
        spokenLanguage: form.spokenLanguage,
        minutesLanguage: form.minutesLanguage,
        aiDraft: form.aiDraft,
      },
      scheduleOnly,
    }

    createMutation.mutate(input, {
      onSuccess: (meeting) => {
        if (scheduleOnly) {
          toast.success(t('newMeeting.done.scheduled'))
          navigate('/meetings')
        } else if (form.source === 'import') {
          // UC10 : le traitement IA démarre aussitôt après l'import
          toast.success(t('newMeeting.done.imported'))
          navigate(`/meetings/${meeting.id}/finalizing`)
        } else {
          navigate(`/meetings/${meeting.id}/ready`)
        }
      },
      onError: () => toast.error(t('newMeeting.done.error')),
    })
  }

  const stepKey = STEP_KEYS[step - 1]!
  const stepProps = { form, update, errors }
  const busy = createMutation.isPending

  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent hideClose className="max-w-[640px] overflow-hidden p-0">
        {/* En-tête : titre, étape courante, bouton fermer, indicateur d'étapes */}
        <div className="flex flex-col gap-5 px-6 pt-6">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <DialogTitle>{t('pages.newMeeting.title')}</DialogTitle>
              <DialogDescription className="text-small">
                {t('newMeeting.stepOf', { step, total: 4 })} — {t(`newMeeting.steps.${stepKey}.hint`)}
              </DialogDescription>
            </div>
            <DialogClose
              className="cursor-pointer rounded-field p-0.5 text-text-muted hover:bg-neutral-bg hover:text-text"
              aria-label={t('common.close')}
            >
              <X className="size-5" aria-hidden />
            </DialogClose>
          </div>
          <Stepper
            label={t('newMeeting.stepsLabel')}
            current={step}
            steps={STEP_KEYS.map((k) => t(`newMeeting.steps.${k}.name`))}
          />
        </div>

        {/* Corps : seule partie qui défile si l'écran est petit */}
        <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-5">
          {step === 1 && <StepDetails {...stepProps} />}
          {step === 2 && <StepParticipants {...stepProps} />}
          {step === 3 && <StepDocuments {...stepProps} />}
          {step === 4 && <StepCapture {...stepProps} onEdit={() => goTo(1)} />}
        </div>

        {/* Pied : retour à gauche, actions à droite */}
        <div className="flex flex-wrap items-center gap-3 border-t border-border px-6 py-4">
          <Button variant="secondary" onClick={() => (step === 1 ? close() : goTo(step - 1))} disabled={busy}>
            {step > 1 && <ArrowLeft aria-hidden />}
            {step === 1 ? t('newMeeting.cancel') : t('newMeeting.back')}
          </Button>
          <div className="ml-auto flex flex-wrap justify-end gap-3">
            {step < 4 ? (
              <Button onClick={next}>
                {t('newMeeting.continue')}
                <ChevronRight aria-hidden />
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => submit(true)} disabled={busy}>
                  {t('newMeeting.saveScheduled')}
                </Button>
                <Button onClick={() => submit(false)} disabled={busy}>
                  {form.source === 'import' ? <Upload aria-hidden /> : <ChevronRight aria-hidden />}
                  {form.source === 'import' ? t('newMeeting.startImport') : t('newMeeting.toAudioCheck')}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
