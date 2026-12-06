import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Test du micro (écran 04) avec les API du navigateur :
 * getUserMedia demande l'autorisation, un AnalyserNode mesure le volume.
 * Rien n'est enregistré ni envoyé : le son est seulement mesuré, puis coupé.
 *
 * status :
 * - idle        : test pas encore lancé
 * - requesting  : le navigateur demande l'autorisation
 * - listening   : micro ouvert, on attend du son
 *                 (si le test est arrêté avant, on reste sur ce statut : « pas de son entendu »)
 * - ok          : du son a été entendu
 * - denied      : autorisation refusée ou aucun micro
 * - unsupported : navigateur sans accès au micro (ou page non sécurisée)
 */
export type MicStatus = 'idle' | 'requesting' | 'listening' | 'ok' | 'denied' | 'unsupported'

/** Volume (0 à 1) au-dessus duquel on considère qu'on entend quelqu'un. */
const SIGNAL_THRESHOLD = 0.08

export function useMicLevel() {
  const [status, setStatus] = useState<MicStatus>('idle')
  const [level, setLevel] = useState(0)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
  /** true tant que le micro est ouvert (le statut « ok » reste affiché après l'arrêt). */
  const [active, setActive] = useState(false)
  const cleanupRef = useRef<(() => void) | null>(null)

  const stop = useCallback(() => {
    cleanupRef.current?.()
    cleanupRef.current = null
    setActive(false)
    setLevel(0)
  }, [])

  const start = useCallback(
    async (deviceId?: string) => {
      stop()
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unsupported')
        return
      }
      setStatus('requesting')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: deviceId ? { deviceId: { exact: deviceId } } : true,
        })
        // Les noms des micros ne sont visibles qu'après l'autorisation
        const all = await navigator.mediaDevices.enumerateDevices()
        setDevices(all.filter((d) => d.kind === 'audioinput' && d.deviceId))

        const ctx = new AudioContext()
        const analyser = ctx.createAnalyser()
        analyser.fftSize = 512
        ctx.createMediaStreamSource(stream).connect(analyser)
        const samples = new Uint8Array(analyser.fftSize)

        let frame = 0
        let heard = false
        const tick = () => {
          analyser.getByteTimeDomainData(samples)
          // Volume moyen (RMS) du signal, ramené entre 0 et 1
          let sum = 0
          for (const s of samples) sum += ((s - 128) / 128) ** 2
          const rms = Math.min(1, Math.sqrt(sum / samples.length) * 4)
          setLevel(Math.round(rms * 32) / 32) // 32 crans = 32 barres : moins de rendus inutiles
          if (!heard && rms > SIGNAL_THRESHOLD) {
            heard = true
            setStatus('ok')
          }
          frame = requestAnimationFrame(tick)
        }
        setStatus('listening')
        setActive(true)
        tick()

        cleanupRef.current = () => {
          cancelAnimationFrame(frame)
          stream.getTracks().forEach((track) => track.stop())
          void ctx.close()
        }
      } catch {
        setStatus('denied')
      }
    },
    [stop],
  )

  // Le micro est toujours libéré en quittant l'écran
  useEffect(() => stop, [stop])

  return { status, level, devices, active, start, stop }
}
