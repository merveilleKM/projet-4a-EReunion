import { Link2, MessageSquare, Sparkles } from 'lucide-react'
import type * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { AbbreviationText } from './AbbreviationText'
import type { PaletteColor } from './colors'
import { SpeakerChip } from './SpeakerChip'
import { ThemeTag } from './ThemeTag'

/**
 * États d'un bloc (Figma › Components › Block card) :
 * - validated : relu par un humain (badge vert)
 * - ai-review : proposé par l'IA, à relire (bordure + badge violets)
 * - live      : en cours de rédaction pendant l'enregistrement (fond violet, bordure pointillée)
 */
export type BlockState = 'validated' | 'ai-review' | 'live'

export interface BlockCardProps {
  time: string
  speaker: { name: string; color: PaletteColor }
  theme?: { label: string; color: PaletteColor }
  text: string
  commentCount?: number
  referenceCount?: number
  state: BlockState
  /** Bloc en cours de lecture dans la vidéo : fond bleu clair + bordure bleue 2 px. */
  active?: boolean
  /** Libellés traduits des badges d'état. */
  labels: Record<BlockState, string>
  /** Remplace le badge d'état (ex. « Décision marquée », « Note »). */
  badge?: React.ReactNode
  onClick?: () => void
  className?: string
}

const stateClasses: Record<BlockState, string> = {
  validated: 'border border-border bg-surface',
  'ai-review': 'border border-ai-bg bg-surface',
  live: 'border border-dashed border-ai bg-ai-bg',
}

export function BlockCard({
  time,
  speaker,
  theme,
  text,
  commentCount = 0,
  referenceCount = 0,
  state,
  active = false,
  labels,
  badge,
  onClick,
  className,
}: BlockCardProps) {
  // Cliquable -> rendu en <button> pour être utilisable au clavier
  const Comp: React.ElementType = onClick ? 'button' : 'article'

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-current={active || undefined}
      className={cn(
        'flex w-full flex-col gap-2 rounded-card p-3.5 text-left',
        active ? 'border-2 border-primary bg-primary-light p-[13px]' : stateClasses[state],
        onClick && 'cursor-pointer transition-shadow hover:shadow-dropdown',
        className,
      )}
    >
      <div className="flex w-full flex-wrap items-center gap-2.5">
        <span className="font-mono text-caption font-normal text-text-muted">{time}</span>
        <SpeakerChip name={speaker.name} color={speaker.color} />
        {theme && <ThemeTag label={theme.label} color={theme.color} className="ml-auto" />}
      </div>

      <p className="text-body text-text">
        <AbbreviationText text={text} focusable={!onClick} />
      </p>

      <div className="flex w-full items-center gap-3.5 text-caption text-text-muted [&>:last-child]:ml-auto">
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="size-3.5" aria-hidden />
          {commentCount}
        </span>
        <span className="inline-flex items-center gap-1">
          <Link2 className="size-3.5" aria-hidden />
          {referenceCount}
        </span>
        {badge ?? (
          <Badge variant={state === 'validated' ? 'success' : 'ai'} className="ml-auto">
            {state !== 'validated' && <Sparkles aria-hidden />}
            {labels[state]}
          </Badge>
        )}
      </div>
    </Comp>
  )
}
