import { Captions, Maximize, Pause, Play, Upload, Video, Volume2, VolumeX } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getVideoUrl } from '@/api/client'
import { useUploadMeetingVideo } from '@/api/hooks/useMeetings'
import type { Meeting, MinuteBlock, ReviewData } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/use-toast'
import { formatClock } from '@/lib/format'
import { cn } from '@/lib/utils'
import { IMPORT_ACCEPT } from '../new-meeting/form'
import type { usePlayback } from './usePlayback'

/**
 * Lecteur vidéo réel HTML5 <video> (streaming Range via GET /meetings/:id/video?token=…),
 * commandes accessibles, raccourcis clavier, frise colorée par intervenant et téléversement vidéo.
 */
export function Player({
  meeting,
  review,
  playback,
}: {
  meeting: Meeting
  review: ReviewData
  playback: ReturnType<typeof usePlayback>
}) {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const toast = useToast()
  const uploadMutation = useUploadMeetingVideo()

  const rootRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [subtitles, setSubtitles] = useState(true)
  const [videoRev, setVideoRev] = useState(0)

  const { videoRef, time, duration: liveDuration, playing, setPlaying, rate, cycleRate, muted, setMuted, seek, videoProps } =
    playback
  const duration = liveDuration || review.durationSec || 1
  const hasVideo = Boolean(meeting.hasVideo ?? review.hasVideo)

  const speakerColor = new Map(review.speakers.map((s) => [s.id, s.color]))
  const currentBlock: MinuteBlock | undefined = review.blocks.find(
    (b) => time >= b.startSec && time <= (b.endSec ?? b.startSec),
  )

  const seekFromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    seek(((e.clientX - rect.left) / rect.width) * duration)
  }

  const onSliderKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowRight: 5,
      ArrowUp: 5,
      ArrowLeft: -5,
      ArrowDown: -5,
      PageUp: 60,
      PageDown: -60,
    }
    if (e.key in steps) seek(time + steps[e.key]!)
    else if (e.key === 'Home') seek(0)
    else if (e.key === 'End') seek(duration)
    else if (e.key === ' ') setPlaying(!playing)
    else return
    e.preventDefault()
  }

  const handleUpload = (file: File) => {
    uploadMutation.mutate(
      { id: meeting.id, file },
      {
        onSuccess: () => {
          setVideoRev((v) => v + 1)
          toast.success(isFr ? 'Vidéo téléversée.' : 'Video uploaded.')
        },
        onError: (err) =>
          toast.error(err instanceof Error ? err.message : isFr ? 'Échec du téléversement.' : 'Upload failed.'),
      },
    )
  }

  return (
    <div ref={rootRef} className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-card">
      <input
        ref={fileRef}
        type="file"
        accept={IMPORT_ACCEPT}
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) handleUpload(f)
        }}
      />

      {hasVideo ? (
        <div className="relative overflow-hidden rounded-lg bg-black">
          <video
            key={`${meeting.id}-${meeting.videoFilename ?? ''}-${videoRev}`}
            ref={videoRef}
            preload="metadata"
            src={getVideoUrl(meeting.id, videoRev)}
            onClick={() => setPlaying(!playing)}
            className="aspect-video w-full cursor-pointer bg-black"
            {...videoProps}
          >
            <track kind="captions" />
          </video>

          {subtitles && currentBlock && (
            <p className="pointer-events-none absolute inset-x-3 bottom-3 rounded-[4px] bg-black/75 px-2.5 py-1 text-small text-white">
              {currentBlock.summary || currentBlock.text}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border-strong bg-background px-4 py-10 text-center">
          <Video className="size-8 text-text-placeholder" aria-hidden />
          <div className="flex flex-col gap-0.5">
            <p className="text-body font-semibold text-text">
              {isFr ? 'Aucune vidéo associée à cette réunion' : 'No video attached to this meeting yet'}
            </p>
            <p className="text-small text-text-muted">
              {isFr
                ? 'Importez un enregistrement (mp4, webm, mov, mkv, ogg) pour le visionner et découper en blocs.'
                : 'Upload a recording (mp4, webm, mov, mkv, ogg) to watch and segment into blocks.'}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={uploadMutation.isPending}
            onClick={() => fileRef.current?.click()}
          >
            <Upload aria-hidden />
            {uploadMutation.isPending
              ? isFr
                ? 'Téléversement…'
                : 'Uploading…'
              : isFr
                ? 'Téléverser une vidéo'
                : 'Upload video'}
          </Button>
        </div>
      )}

      {/* Barre de progression interactive + frise des blocs colorée par intervenant */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={t('review.player.position')}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(time)}
        aria-valuetext={`${formatClock(time)} / ${formatClock(duration)}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          seekFromPointer(e)
        }}
        onPointerMove={(e) => e.buttons === 1 && seekFromPointer(e)}
        onKeyDown={onSliderKey}
        className="relative h-3.5 cursor-pointer touch-none overflow-hidden rounded-full bg-background"
      >
        {review.blocks.map((b) => (
          <span
            key={b.id}
            className={cn(
              'absolute inset-y-0 border-r border-surface opacity-45',
              solidBg[speakerColor.get(b.speakerId) ?? 'slate'],
            )}
            style={{
              left: `${(b.startSec / duration) * 100}%`,
              width: `${Math.max(0.5, (((b.endSec ?? b.startSec) - b.startSec) / duration) * 100)}%`,
            }}
          />
        ))}
        <span
          className="pointer-events-none absolute inset-y-0 left-0 bg-primary/80"
          style={{ width: `${Math.min(100, (time / duration) * 100)}%` }}
        />
      </div>

      {/* Contrôles du lecteur */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setPlaying(!playing)}
          aria-label={playing ? t('review.player.pause') : t('review.player.play')}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-surface hover:bg-primary-hover"
        >
          {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
        </button>
        <span className="font-mono text-caption font-normal text-text">
          {formatClock(time)} / {formatClock(duration)}
        </span>

        {hasVideo && (
          <Button
            variant="ghost"
            size="sm"
            disabled={uploadMutation.isPending}
            onClick={() => fileRef.current?.click()}
            className="text-text-muted"
          >
            <Upload aria-hidden />
            {uploadMutation.isPending
              ? isFr
                ? 'Envoi…'
                : 'Uploading…'
              : isFr
                ? 'Remplacer la vidéo'
                : 'Replace video'}
          </Button>
        )}

        <div className="ml-auto flex items-center gap-1 text-text-muted">
          <button
            type="button"
            onClick={cycleRate}
            aria-label={t('review.player.rate', { rate })}
            className="cursor-pointer rounded-field px-1.5 text-body font-semibold hover:bg-neutral-bg"
          >
            {rate}×
          </button>
          <PlayerIcon label={t('review.player.subtitles')} pressed={subtitles} onClick={() => setSubtitles(!subtitles)}>
            <Captions aria-hidden />
          </PlayerIcon>
          <PlayerIcon label={t('review.player.mute')} pressed={muted} onClick={() => setMuted(!muted)}>
            {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
          </PlayerIcon>
          <PlayerIcon
            label={t('review.player.fullscreen')}
            onClick={() =>
              void (document.fullscreenElement ? document.exitFullscreen() : rootRef.current?.requestFullscreen())
            }
          >
            <Maximize aria-hidden />
          </PlayerIcon>
        </div>
      </div>
    </div>
  )
}

function PlayerIcon({
  label,
  pressed,
  onClick,
  children,
}: {
  label: string
  pressed?: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        'flex size-8 cursor-pointer items-center justify-center rounded-field hover:bg-neutral-bg [&_svg]:size-[18px]',
        pressed && 'text-primary',
      )}
    >
      {children}
    </button>
  )
}
