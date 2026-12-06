import { cn } from '@/lib/utils'
import type { PaletteColor } from './colors'
import { SpeakerChip } from './SpeakerChip'

/**
 * Ligne de transcription (Figma › Components › Transcript line).
 * interim = phrase encore en cours de reconnaissance : italique et grise.
 */
export function TranscriptLine({
  time,
  speaker,
  text,
  interim = false,
  className,
}: {
  time: string
  speaker: { name: string; color: PaletteColor }
  text: string
  interim?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex items-start gap-3', className)}>
      <span className="w-16 shrink-0 font-mono text-caption font-normal text-text-placeholder">
        {time}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <SpeakerChip name={speaker.name} color={speaker.color} />
        <p className={cn('text-body', interim ? 'italic text-text-muted' : 'text-text')}>{text}</p>
      </div>
    </div>
  )
}
