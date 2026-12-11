import { Headphones, Mic, MicOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { AudioSource } from '@/api/types'
import { AudioSourcePicker } from '@/components/meeting/AudioSourcePicker'
import { Badge, type BadgeVariant } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import type { useMicLevel, MicStatus } from '@/lib/useMicLevel'

/** Hauteurs des 32 barres du Figma (onde « naturelle » plutôt qu'un escalier). */
const BAR_HEIGHTS = [
  10, 14, 20, 28, 22, 34, 38, 30, 26, 36, 38, 34, 30, 24, 32, 38, 28, 20, 26, 18, 14, 10, 16, 22, 30, 36, 26, 18, 24, 14,
  10, 8,
]

const STATUS_BADGE: Record<MicStatus, BadgeVariant> = {
  idle: 'neutral',
  requesting: 'neutral',
  listening: 'info',
  ok: 'success',
  denied: 'error',
  unsupported: 'warning',
}

const DEFAULT_DEVICE = 'default'

/** Carte « Test audio » : source, choix du micro et niveau d'entrée en direct. */
export function AudioCheckCard({
  mic,
  deviceId,
  onDeviceChange,
  audioSource,
  onAudioSourceChange,
}: {
  mic: ReturnType<typeof useMicLevel>
  deviceId: string
  onDeviceChange: (id: string) => void
  audioSource: AudioSource
  onAudioSourceChange: (value: AudioSource) => void
}) {
  const { t } = useTranslation()
  const { active } = mic
  const litBars = Math.round(mic.level * BAR_HEIGHTS.length)

  const changeDevice = (id: string) => {
    onDeviceChange(id)
    // Le test continue sur le micro choisi
    if (active) void mic.start(id === DEFAULT_DEVICE ? undefined : id)
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="ready-audio-title" className="text-h3 text-text">
          {t('ready.audio.title')}
        </h2>
        {/* aria-live : le résultat du test est annoncé aux lecteurs d'écran */}
        <span className="ml-auto" aria-live="polite">
          <Badge variant={STATUS_BADGE[mic.status]}>{t(`ready.audio.status.${mic.status}`)}</Badge>
        </span>
      </div>

      <AudioSourcePicker name="ready-audio" value={audioSource} onChange={onAudioSourceChange} />

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label htmlFor="ready-mic">{t('ready.audio.microphone')}</Label>
          <Select value={deviceId} onValueChange={changeDevice}>
            <SelectTrigger id="ready-mic">
              <span className="flex min-w-0 items-center gap-2">
                <Mic className="size-3.5 shrink-0 text-text-muted" aria-hidden />
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={DEFAULT_DEVICE}>{t('ready.audio.defaultMic')}</SelectItem>
              {mic.devices
                .filter((d) => d.deviceId !== DEFAULT_DEVICE)
                .map((d, i) => (
                  <SelectItem key={d.deviceId} value={d.deviceId}>
                    {d.label || t('ready.audio.micN', { n: i + 1 })}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5 sm:w-[280px]">
          <span className="text-body font-semibold text-text" id="ready-level-label">
            {t('ready.audio.level')}
          </span>
          <div
              role="meter"
              aria-labelledby="ready-level-label"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(mic.level * 100)}
              className="flex h-[38px] min-w-0 flex-1 items-end gap-[3px] overflow-hidden"
            >
              {BAR_HEIGHTS.map((h, i) => (
                <span
                  key={i}
                  className={cn('w-1.5 shrink-0 rounded-[3px]', i < litBars ? 'bg-success' : 'bg-border')}
                  style={{ height: i < litBars ? h : 8 }}
                />
              ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {active ? (
          <Button variant="secondary" size="sm" onClick={mic.stop}>
            <MicOff aria-hidden />
            {t('ready.audio.stopTest')}
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void mic.start(deviceId === DEFAULT_DEVICE ? undefined : deviceId)}
            disabled={mic.status === 'requesting' || mic.status === 'unsupported'}
          >
            <Mic aria-hidden />
            {t('ready.audio.test')}
          </Button>
        )}
        {(mic.status === 'denied' || mic.status === 'unsupported') && (
          <p className="text-small text-text-muted">{t(`ready.audio.help.${mic.status}`)}</p>
        )}
      </div>

      <p className="flex items-start gap-2 rounded-field bg-background px-3 py-2 text-small text-text-muted">
        <Headphones className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {t('ready.audio.tip')}
      </p>
    </Card>
  )
}
