import { ChevronRight, Mic } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { useMeeting, useStartRecording, useUpdateMeeting } from '@/api/hooks/useMeetings'
import type { CaptureSettings, Meeting, Participant } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { meetingHref } from '@/components/meeting/meeting-links'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { formatDate, formatTime } from '@/lib/format'
import { useMicLevel } from '@/lib/useMicLevel'
import { AudioCheckCard } from './AudioCheckCard'
import { EditMeetingDialog } from './EditMeetingDialog'
import { LiveOptionsCard } from './LiveOptionsCard'
import { AgendaCard, ConsentCard, DocumentsCard, ParticipantsCard } from './SidePanels'

/**
 * 04 · Ready to record — route /meetings/:id/ready (UC1 capture en direct, US1, Rédacteur).
 * Dernière vérification avant de lancer l'enregistrement : test du micro,
 * options de l'IA et consentement RGPD (obligatoire), puis passage à l'écran 05.
 */
export default function ReadyToRecordPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const { data: meeting, isPending, isError, refetch } = useMeeting(id)

  if (isPending) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true" aria-label={t('ready.loading')}>
        <div className="h-4 w-48 animate-pulse rounded bg-border" />
        <div className="h-9 w-72 animate-pulse rounded bg-border" />
        <div className="h-28 animate-pulse rounded-card bg-border/60" />
        <div className="h-64 animate-pulse rounded-card bg-border/60" />
      </div>
    )
  }

  if (isError || !meeting) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-h2 text-text">{isError ? t('ready.loadError') : t('ready.notFound.title')}</h1>
        {!isError && <p className="text-body text-text-muted">{t('ready.notFound.text')}</p>}
        <div className="flex gap-2">
          {isError && <Button onClick={() => void refetch()}>{t('meetings.retry')}</Button>}
          <Button variant="secondary" asChild>
            <Link to="/meetings">{t('ready.notFound.back')}</Link>
          </Button>
        </div>
      </div>
    )
  }

  // Une réunion déjà lancée ou terminée s'ouvre sur l'écran qui correspond à son état
  if (meeting.status !== 'scheduled') return <Navigate to={meetingHref(meeting)} replace />

  return <ReadyContent key={meeting.id} meeting={meeting} />
}

/** Réglages par défaut : ceux du Figma (toutes les options activées), puis ceux choisis à l'étape 03. */
const defaultCapture = (meeting: Meeting): CaptureSettings => ({
  audioSource: 'room',
  spokenLanguage: 'fr',
  minutesLanguage: 'fr',
  aiDraft: true,
  checkFigures: true,
  detectAbbreviations: true,
  liveSubtitles: true,
  ...meeting.capture,
})

/** Éléments dans lesquels la barre d'espace garde son rôle normal. */
const KEEP_SPACE = 'input, textarea, select, button, a, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"]'

function ReadyContent({ meeting }: { meeting: Meeting }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const mic = useMicLevel()
  const startMutation = useStartRecording()
  const updateMutation = useUpdateMeeting()

  const [capture, setCapture] = useState(() => defaultCapture(meeting))
  const [deviceId, setDeviceId] = useState('default')
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState(false)
  const [editing, setEditing] = useState(false)
  const consentRef = useRef<HTMLButtonElement>(null)

  const updateCapture = (patch: Partial<CaptureSettings>) => setCapture((c) => ({ ...c, ...patch }))

  const start = () => {
    if (startMutation.isPending) return
    // RGPD : impossible d'enregistrer sans avoir informé les participants
    if (!consent) {
      setConsentError(true)
      consentRef.current?.focus()
      consentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      return
    }
    mic.stop()
    startMutation.mutate(
      { id: meeting.id, capture, startedBy: user?.fullName ?? '' },
      {
        onSuccess: () => navigate(`/meetings/${meeting.id}/live`, { replace: true }),
        onError: () => toast.error(t('ready.startError')),
      },
    )
  }

  // Raccourci « Espace » du Figma. Le ref garde toujours la dernière version de start().
  const startRef = useRef(start)
  useEffect(() => {
    startRef.current = start
  })
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest(KEEP_SPACE)) return
      if (document.querySelector('[role="dialog"]')) return
      e.preventDefault()
      startRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const addParticipant = (p: Participant) =>
    updateMutation.mutate(
      { id: meeting.id, patch: { participants: [...meeting.participants, p] } },
      {
        onSuccess: () => toast.success(t('ready.participants.added', { name: p.name })),
        onError: () => toast.error(t('ready.edit.error')),
      },
    )

  const description = [
    meeting.title,
    formatDate(meeting.startsAt, i18n.language),
    t('ready.expected', { count: meeting.participants.length }),
    t('ready.agendaItems', { count: meeting.agenda?.length ?? meeting.agendaCount }),
  ].join(' · ')

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label={t('ready.breadcrumb')}>
        <ol className="flex items-center gap-1.5 text-small">
          <li>
            <Link to="/meetings" className="text-text-muted hover:text-text hover:underline">
              {t('pages.meetings.title')}
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3.5 text-text-muted" />
          </li>
          <li className="truncate text-text" aria-current="page">
            {meeting.title}
          </li>
        </ol>
      </nav>

      <PageHeader
        title={t('pages.ready.title')}
        description={description}
        badge={<Badge variant="neutral">{t('ready.scheduledAt', { time: formatTime(meeting.startsAt, i18n.language) })}</Badge>}
        actions={
          <>
            <Button variant="ghost" onClick={() => navigate('/meetings')}>
              {t('ready.cancel')}
            </Button>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              {t('ready.editMeeting')}
            </Button>
            <Button variant="record" onClick={start} disabled={startMutation.isPending}>
              <Mic aria-hidden />
              {t('ready.start')}
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Gros bouton d'enregistrement : même action que le bouton de l'en-tête */}
          <div className="flex flex-col items-start gap-5 rounded-card border border-border bg-surface px-6 py-5 shadow-card sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={start}
              disabled={startMutation.isPending}
              aria-label={t('ready.start')}
              className="group flex size-[84px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-error-bg disabled:cursor-wait"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-live transition-transform group-hover:scale-105 motion-reduce:transition-none">
                <Mic className="size-7 text-surface" aria-hidden />
              </span>
            </button>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-mono text-[28px] font-medium leading-9 text-text" aria-hidden>
                00:00:00
              </p>
              <p className="max-w-[520px] text-small text-text-muted">{t('ready.startHint')}</p>
            </div>
          </div>

          <AudioCheckCard
            mic={mic}
            deviceId={deviceId}
            onDeviceChange={setDeviceId}
            audioSource={capture.audioSource}
            onAudioSourceChange={(audioSource) => updateCapture({ audioSource })}
          />
          <LiveOptionsCard capture={capture} onChange={updateCapture} />
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <ConsentCard
            checked={consent}
            onCheckedChange={(v) => {
              setConsent(v)
              if (v) setConsentError(false)
            }}
            error={consentError ? t('ready.consent.error') : undefined}
            checkboxRef={consentRef}
          />
          <ParticipantsCard participants={meeting.participants} onAdd={addParticipant} adding={updateMutation.isPending} />
          <AgendaCard meeting={meeting} />
          <DocumentsCard documents={meeting.documents ?? []} />
        </div>
      </div>

      {editing && <EditMeetingDialog meeting={meeting} onClose={() => setEditing(false)} />}
    </div>
  )
}
