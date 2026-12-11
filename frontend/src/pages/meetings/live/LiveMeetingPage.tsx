import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { colorForKey, personKey } from '@/api/client'
import { useLiveSession } from '@/api/hooks/useLiveSession'
import { useMeeting, useStopRecording } from '@/api/hooks/useMeetings'
import { saveBlock } from '@/api/review'
import type { CaptureSettings, LiveSession, Meeting, Speaker, ThemeKey } from '@/api/types'
import { meetingHref } from '@/components/meeting/meeting-links'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/use-toast'
import { formatClock, formatDuration } from '@/lib/format'
import { useElapsed } from '@/lib/useElapsed'
import { AddBlockDialog } from '@/components/meeting/AddBlockDialog'
import { LiveBar } from './LiveBar'
import { MinutesPanel } from './MinutesPanel'
import { SpeakersPanel } from './SpeakersPanel'
import { TranscriptPanel } from './TranscriptPanel'
import { useLiveFeed } from './useLiveFeed'

/**
 * 05 · Live meeting — route /meetings/:id/live (UC1 + UC10).
 * Pendant l'enregistrement : transcription au fil de l'eau, intervenants détectés
 * et blocs du compte rendu rédigés par l'IA (à relire ensuite).
 * Les données arrivent d'un flux simulé (voir useLiveFeed).
 */
export default function LiveMeetingPage() {
  const { t } = useTranslation()
  const { id = '' } = useParams()
  const meeting = useMeeting(id)
  const session = useLiveSession(id)

  if (meeting.isPending || (meeting.data?.status === 'recording' && session.isPending)) {
    return (
      <div className="flex flex-col gap-5" aria-busy="true" aria-label={t('live.loading')}>
        <div className="h-[72px] animate-pulse rounded-card bg-border/60" />
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="h-96 animate-pulse rounded-card bg-border/60" />
          <div className="h-96 animate-pulse rounded-card bg-border/60" />
        </div>
      </div>
    )
  }

  if (meeting.isError || session.isError || !meeting.data) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-h2 text-text">{meeting.data === null ? t('ready.notFound.title') : t('live.loadError')}</h1>
        <Button variant="secondary" asChild>
          <Link to="/meetings">{t('ready.notFound.back')}</Link>
        </Button>
      </div>
    )
  }

  // Seule une réunion en cours d'enregistrement s'affiche ici
  if (meeting.data.status !== 'recording') return <Navigate to={meetingHref(meeting.data)} replace />

  return <LiveContent key={id} meeting={meeting.data} initial={session.data!} />
}

const DEFAULT_CAPTURE: CaptureSettings = {
  audioSource: 'room',
  spokenLanguage: 'fr',
  minutesLanguage: 'fr',
  aiDraft: true,
  checkFigures: true,
  detectAbbreviations: true,
  liveSubtitles: false,
}

function LiveContent({ meeting, initial }: { meeting: Meeting; initial: LiveSession }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const stopMutation = useStopRecording()

  const capture = { ...DEFAULT_CAPTURE, ...meeting.capture }
  const elapsed = useElapsed(meeting.startsAt)
  const { state, dispatch, clock, paused } = useLiveFeed({
    meetingId: meeting.id,
    initial,
    elapsed,
    aiDraft: capture.aiDraft,
  })

  const [subtitles, setSubtitles] = useState(capture.liveSubtitles ?? false)
  const [adding, setAdding] = useState<{ kind: 'note' | 'block'; atSec: number } | null>(null)
  const [confirmStop, setConfirmStop] = useState(false)
  useEffect(() => {
    document.title = `${t('pages.live.title')} · E-Réunion`
  }, [t])

  const detectedCount = state.speakers.filter((s) => s.talkSec > 0).length

  const togglePause = () => {
    dispatch({ type: paused ? 'resume' : 'pause', elapsed })
    toast.success(paused ? t('live.resumed') : t('live.pausedToast'))
  }

  /** « Marquer une décision » s'applique au bloc le plus récent. */
  const markDecision = () => {
    const latest = state.blocks.reduce<(typeof state.blocks)[number] | undefined>(
      (acc, b) => (!acc || b.startSec > acc.startSec ? b : acc),
      undefined,
    )
    if (!latest) {
      toast.error(t('live.noBlock'))
      return
    }
    dispatch({ type: 'toggleDecision', blockId: latest.id })
    toast.success(
      latest.decision ? t('live.decisionRemoved') : t('live.decisionMarked', { time: formatClock(latest.startSec) }),
    )
  }

  /** Le rédacteur devient « intervenant » de ses notes (sans temps de parole). */
  const authorSpeaker = (): Speaker => {
    const name = user?.fullName ?? '—'
    const existing = meeting.participants.find((p) => personKey(p.name) === personKey(name))
    return {
      id: existing?.id ?? 'unassigned',
      label: name,
      color: existing?.color ?? colorForKey(name),
      participantId: personKey(name),
      talkSec: 0,
    }
  }

  const addBlock = ({
    text,
    theme,
    speakerId,
    startSec,
    endSec,
  }: {
    text: string
    theme?: ThemeKey
    speakerId?: string
    startSec: number
    endSec: number
  }) => {
    if (!adding) return
    const speaker = authorSpeaker()
    dispatch({
      type: 'addBlock',
      speaker,
      block: {
        id: `b-manual-${Date.now()}`,
        startSec,
        endSec,
        speakerId: speakerId ?? speaker.id,
        theme,
        text,
        comments: 0,
        references: 0,
        status: 'validated',
        note: adding.kind === 'note',
      },
    })
    toast.success(adding.kind === 'note' ? t('live.add.noteAdded') : t('live.add.blockAdded'))
    setAdding(null)
  }

  const stop = async () => {
    try {
      // Sauvegarde en base PostgreSQL les blocs saisis pendant la session en direct
      for (const b of state.blocks) {
        await saveBlock({ meetingId: meeting.id, block: b })
      }
      await stopMutation.mutateAsync({
        id: meeting.id,
        durationSec: clock,
        blocksDrafted: state.blocks.length,
        blocksToReview: state.blocks.filter((b) => b.status !== 'validated').length,
      })
      navigate(`/meetings/${meeting.id}`, { replace: true })
    } catch {
      toast.error(t('live.stopDialog.error'))
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="sr-only">{t('pages.live.title')}</h1>

      <LiveBar
        title={meeting.title}
        clock={clock}
        paused={paused}
        capture={capture}
        speakerCount={detectedCount}
        onTogglePause={togglePause}
        onMarkDecision={markDecision}
        onAddNote={() => setAdding({ kind: 'note', atSec: Math.floor(clock) })}
        onStop={() => setConfirmStop(true)}
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <TranscriptPanel
            lines={state.lines}
            speakers={state.speakers}
            subtitles={subtitles}
            onSubtitlesChange={setSubtitles}
          />
          <SpeakersPanel
            speakers={state.speakers}
            participants={meeting.participants}
            onAssign={(speaker, participant) => {
              dispatch({ type: 'assign', speakerId: speaker.id, participant })
              toast.success(t('live.speakersPanel.assigned', { label: speaker.label, name: participant.name }))
            }}
          />
        </div>
        <MinutesPanel
          blocks={state.blocks}
          speakers={state.speakers}
          alerts={state.alerts}
          capture={capture}
          onAddBlock={() => setAdding({ kind: 'block', atSec: Math.floor(clock) })}
        />
      </div>

      {adding && (
        <AddBlockDialog kind={adding.kind} atSec={adding.atSec} onSubmit={addBlock} onClose={() => setAdding(null)} />
      )}

      <Dialog open={confirmStop} onOpenChange={setConfirmStop}>
        <DialogContent closeLabel={t('common.close')}>
          <DialogHeader>
            <DialogTitle>{t('live.stopDialog.title')}</DialogTitle>
            <DialogDescription>
              {t('live.stopDialog.text', { duration: formatDuration(clock), blocks: state.blocks.length })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmStop(false)} disabled={stopMutation.isPending}>
              {t('live.stopDialog.cancel')}
            </Button>
            <Button variant="danger" onClick={stop} disabled={stopMutation.isPending}>
              {t('live.stopDialog.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
