import { Mic, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { useMeeting, useStartRecording, useUpdateMeeting, useUploadMeetingVideo } from '@/api/hooks/useMeetings'
import { readSettings } from '@/api/settings'
import type { CaptureSettings, Meeting, Participant } from '@/api/types'
import { Breadcrumb } from '@/components/common/Breadcrumb'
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

/** Réglages par défaut : ceux du Figma, les paramètres de l'utilisateur (écran 15), puis ceux choisis à l'étape 03. */
const defaultCapture = (meeting: Meeting, aiDraft: boolean): CaptureSettings => ({
  audioSource: 'room',
  spokenLanguage: 'fr',
  minutesLanguage: 'fr',
  aiDraft,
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
  const uploadMutation = useUploadMeetingVideo()
  const videoInputRef = useRef<HTMLInputElement>(null)

  const settings = readSettings(user?.id)
  const [capture, setCapture] = useState(() => defaultCapture(meeting, settings.aiDraft))
  const [deviceId, setDeviceId] = useState('default')
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState(false)
  const [editing, setEditing] = useState(false)
  const consentRef = useRef<HTMLButtonElement>(null)

  const updateCapture = (patch: Partial<CaptureSettings>) => setCapture((c) => ({ ...c, ...patch }))

  const start = () => {
    if (startMutation.isPending) return
    // RGPD : il faut confirmer avoir informé les participants (sauf si l'utilisateur a coupé ce rappel, écran 15)
    if (settings.askConsent && !consent) {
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
      <Breadcrumb current={meeting.title} />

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
            <input
              ref={videoInputRef}
              type="file"
              accept=".mp4,.webm,.mov,.mkv,.ogg,video/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                uploadMutation.mutate(
                  { id: meeting.id, file },
                  {
                    onSuccess: () => {
                      toast.success(t('newMeeting.done.imported'))
                      navigate(`/meetings/${meeting.id}`, { replace: true })
                    },
                    onError: (err) =>
                      toast.error(err instanceof Error ? err.message : t('newMeeting.done.error')),
                  },
                )
              }}
            />
            <Button
              variant="secondary"
              disabled={uploadMutation.isPending}
              onClick={() => videoInputRef.current?.click()}
            >
              <Upload aria-hidden />
              {t('meetings.import')}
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
            required={settings.askConsent}
            keepMonths={settings.keepRecordingsMonths}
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
