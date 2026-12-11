import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, ArrowLeft, Bell, Check, CircleCheck, Clock, Loader, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { meetingsKey, useMeeting, useRetryProcessing } from '@/api/hooks/useMeetings'
import type { Meeting } from '@/api/types'
import { meetingHref } from '@/components/meeting/meeting-links'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useToast } from '@/components/ui/use-toast'
import { formatDate, formatDuration } from '@/lib/format'
import { cn } from '@/lib/utils'

/**
 * 06 · Finalizing — route /meetings/:id/finalizing (UC10, statut PROCESSING).
 * Après l'arrêt (ou l'import), l'IA fait une passe finale sur tout l'audio.
 * L'écran interroge l'API toutes les 1,5 s et affiche l'étape en cours ;
 * on peut le quitter ou commencer la relecture sans attendre.
 */
export default function FinalizingPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const { data: meeting, isPending, isError, refetch } = useMeeting(id, { pollWhileProcessing: true })

  useEffect(() => {
    document.title = `${t('pages.finalizing.title')} · E-Réunion`
  }, [t])

  if (isPending) {
    return (
      <div className="flex justify-center py-10" aria-busy="true" aria-label={t('finalizing.loading')}>
        <div className="h-[480px] w-full max-w-[640px] animate-pulse rounded-card bg-border/60" />
      </div>
    )
  }

  if (isError || !meeting) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-h2 text-text">{isError ? t('finalizing.loadError') : t('ready.notFound.title')}</h1>
        <div className="flex gap-2">
          {isError && <Button onClick={() => void refetch()}>{t('meetings.retry')}</Button>}
          <Button variant="secondary" asChild>
            <Link to="/meetings">{t('ready.notFound.back')}</Link>
          </Button>
        </div>
      </div>
    )
  }

  // Réunion pas encore enregistrée, ou déjà validée : on l'ouvre au bon endroit
  if (meeting.status === 'scheduled' || meeting.status === 'recording' || meeting.status === 'validated') {
    return <Navigate to={meetingHref(meeting)} replace />
  }

  return (
    <div className="flex justify-center py-2 sm:py-10">
      <FinalizingCard meeting={meeting} />
    </div>
  )
}

type StepKey = 'audio' | 'transcript' | 'speakers' | 'blocks' | 'figures'
type StepState = 'done' | 'active' | 'pending'

/** Étapes du traitement et % d'avancement à partir duquel chacune est terminée. */
function stepsFor(meeting: Meeting): { key: StepKey; until: number }[] {
  const withFigures = (meeting.documents?.length ?? 0) > 0 && meeting.capture?.checkFigures !== false
  return [
    { key: 'audio', until: 10 },
    { key: 'transcript', until: 45 },
    { key: 'speakers', until: 70 },
    { key: 'blocks', until: withFigures ? 90 : 100 },
    ...(withFigures ? [{ key: 'figures' as const, until: 100 }] : []),
  ]
}

const STEP_ICON: Record<StepState, { box: string; icon: typeof Check }> = {
  done: { box: 'bg-success-bg text-success', icon: Check },
  active: { box: 'bg-info-bg text-info', icon: Loader },
  pending: { box: 'bg-neutral-bg text-neutral', icon: Clock },
}

function FinalizingCard({ meeting }: { meeting: Meeting }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const retry = useRetryProcessing()

  const failed = meeting.status === 'failed'
  const done = meeting.status === 'to_review'
  const progress = done ? 100 : failed ? 0 : (meeting.progress ?? 0)
  const steps = stepsFor(meeting)

  // Fin du traitement pendant qu'on regarde l'écran : on prévient et on rafraîchit la liste
  const wasProcessing = useRef(meeting.status === 'finalizing')
  useEffect(() => {
    if (wasProcessing.current && done) {
      toast.success(t('finalizing.readyToast'))
      void queryClient.invalidateQueries({ queryKey: meetingsKey, exact: true })
    }
    wasProcessing.current = meeting.status === 'finalizing'
  }, [done, meeting.status, queryClient, t, toast])

  const stateOf = (index: number): StepState => {
    const step = steps[index]!
    const from = index === 0 ? 0 : steps[index - 1]!.until
    if (progress >= step.until) return 'done'
    return progress >= from && !failed ? 'active' : 'pending'
  }
  const activeStep = steps.find((_, i) => stateOf(i) === 'active')

  const subtitle = [
    meeting.title,
    formatDate(meeting.startsAt, i18n.language),
    t('live.speakers', { count: meeting.participants.length }),
    meeting.blocksDrafted ? t('finalizing.blocksDrafted', { count: meeting.blocksDrafted }) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const title = failed
    ? t('finalizing.failedTitle')
    : done
      ? t('finalizing.doneTitle')
      : meeting.source === 'import'
        ? t('finalizing.importedTitle')
        : t('finalizing.savedTitle', { duration: formatDuration(meeting.durationSec ?? 0) })

  return (
    <Card className="flex w-full max-w-[640px] flex-col gap-5 p-6 sm:p-8">
      <div className="flex items-center gap-3.5">
        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-field',
            failed ? 'bg-error-bg text-error' : 'bg-success-bg text-success',
          )}
        >
          {failed ? <AlertTriangle className="size-6" aria-hidden /> : <CircleCheck className="size-6" aria-hidden />}
        </span>
        <div className="min-w-0">
          <h1 className="text-h2 text-text">{title}</h1>
          <p className="text-small text-text-muted">{subtitle}</p>
        </div>
      </div>

      {failed ? (
        <p role="alert" className="rounded-field bg-error-bg px-3 py-2 text-small text-error">
          {t('finalizing.failedText')}
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span id="finalizing-label" className="text-body font-semibold text-text">
              {done ? t('finalizing.doneLabel') : t('finalizing.inProgress')}
            </span>
            <span className="ml-auto font-mono text-[13px] font-medium leading-[18px] text-info">{progress}%</span>
          </div>
          <div
            role="progressbar"
            aria-labelledby="finalizing-label"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            className="h-2 overflow-hidden rounded-full bg-info-bg"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-700 motion-reduce:transition-none"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <ol className="flex flex-col gap-4">
        {steps.map((step, i) => {
          const state = stateOf(i)
          const { box, icon: Icon } = STEP_ICON[state]
          return (
            <li key={step.key} className="flex items-center gap-3">
              <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-field', box)}>
                <Icon
                  className={cn('size-3', state === 'active' && 'motion-safe:animate-spin')}
                  strokeWidth={3}
                  aria-hidden
                />
              </span>
              <div className={cn('min-w-0', state === 'pending' ? 'text-text-muted' : 'text-text')}>
                <p className="text-body font-semibold">
                  {t(`finalizing.steps.${step.key}.title`)}
                  <span className="sr-only"> — {t(`finalizing.state.${state}`)}</span>
                </p>
                <p className="text-small text-text-muted">
                  {step.key === 'figures'
                    ? t('finalizing.steps.figures.text', { count: meeting.documents?.length ?? 0 })
                    : t(`finalizing.steps.${step.key}.${step.key === 'audio' && meeting.source === 'import' ? 'textImport' : 'text'}`)}
                  {state === 'active' && ` · ${progress}%`}
                </p>
              </div>
            </li>
          )
        })}
      </ol>

      {/* Annonce discrète de l'étape en cours pour les lecteurs d'écran */}
      <p className="sr-only" aria-live="polite">
        {done ? t('finalizing.readyToast') : activeStep ? t(`finalizing.steps.${activeStep.key}.title`) : ''}
      </p>

      {!done && !failed && (
        <p className="flex items-start gap-2 rounded-field bg-background px-3 py-2 text-small text-text-muted">
          <Bell className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {t('finalizing.leaveHint')}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => navigate('/meetings')}>
          <ArrowLeft aria-hidden />
          {t('finalizing.back')}
        </Button>
        {failed ? (
          <Button
            className="ml-auto"
            disabled={retry.isPending}
            onClick={() =>
              retry.mutate(meeting.id, { onError: () => toast.error(t('finalizing.retryError')) })
            }
          >
            <RotateCcw aria-hidden />
            {t('finalizing.retry')}
          </Button>
        ) : (
          <Button className="ml-auto" onClick={() => navigate(`/meetings/${meeting.id}`)}>
            <Check aria-hidden />
            {done ? t('finalizing.review') : t('finalizing.reviewNow')}
          </Button>
        )}
      </div>
    </Card>
  )
}
