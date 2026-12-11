import { useCallback, useEffect, useRef, useState } from 'react'

const RATES = [1, 1.5, 2] as const

/**
 * Contrôle de lecture synchronisé avec la vraie balise HTML5 <video> lorsqu'une vidéo
 * existe côté backend, avec repli sur un minuteur si la réunion n'a pas encore de vidéo.
 */
export function usePlayback(
  initialDurationSec: number,
  startAt: number,
  {
    hasVideo = false,
    onDurationLoaded,
  }: { hasVideo?: boolean; onDurationLoaded?: (durationSec: number) => void } = {},
) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [time, setTime] = useState(startAt)
  const [videoDuration, setVideoDuration] = useState(0)
  const [playing, setPlayingState] = useState(false)
  const [rate, setRateState] = useState<(typeof RATES)[number]>(1)
  const [muted, setMutedState] = useState(false)

  const duration = Math.max(videoDuration, initialDurationSec)

  // Repli minuteur quand il n'y a pas encore de vidéo téléversée
  useEffect(() => {
    if (hasVideo || !playing) return
    const timer = window.setInterval(() => {
      setTime((t) => {
        const next = t + 0.25 * rate
        if (duration > 0 && next >= duration) {
          setPlayingState(false)
          return duration
        }
        return next
      })
    }, 250)
    return () => window.clearInterval(timer)
  }, [hasVideo, playing, rate, duration])

  const seek = useCallback(
    (sec: number) => {
      const clamped = duration > 0 ? Math.min(duration, Math.max(0, sec)) : Math.max(0, sec)
      setTime(clamped)
      const video = videoRef.current
      if (hasVideo && video) {
        video.currentTime = clamped
      }
    },
    [hasVideo, duration],
  )

  const setPlaying = useCallback(
    (next: boolean) => {
      const video = videoRef.current
      if (hasVideo && video) {
        if (next) {
          void video.play().catch(() => setPlayingState(false))
        } else {
          video.pause()
        }
      }
      setPlayingState(next)
    },
    [hasVideo],
  )

  const cycleRate = useCallback(() => {
    setRateState((r) => {
      const next = RATES[(RATES.indexOf(r) + 1) % RATES.length]!
      if (videoRef.current) videoRef.current.playbackRate = next
      return next
    })
  }, [])

  const setMuted = useCallback((next: boolean) => {
    setMutedState(next)
    if (videoRef.current) videoRef.current.muted = next
  }, [])

  const onLoadedMetadata = useCallback(() => {
    const video = videoRef.current
    if (!video || !Number.isFinite(video.duration)) return
    setVideoDuration(video.duration)
    onDurationLoaded?.(video.duration)
    if (startAt > 0 && startAt < video.duration) {
      video.currentTime = startAt
      setTime(startAt)
    }
    video.playbackRate = rate
    video.muted = muted
  }, [startAt, rate, muted, onDurationLoaded])

  const onTimeUpdate = useCallback(() => {
    if (videoRef.current) setTime(videoRef.current.currentTime)
  }, [])

  const onPlay = useCallback(() => setPlayingState(true), [])
  const onPause = useCallback(() => setPlayingState(false), [])
  const onEnded = useCallback(() => setPlayingState(false), [])

  return {
    videoRef,
    time,
    duration,
    playing,
    setPlaying,
    rate,
    cycleRate,
    muted,
    setMuted,
    seek,
    videoProps: {
      onLoadedMetadata,
      onTimeUpdate,
      onPlay,
      onPause,
      onEnded,
    },
  }
}
