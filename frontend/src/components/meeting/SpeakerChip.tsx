import { Avatar } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { solidBg, type PaletteColor } from './colors'

interface SpeakerChipProps {
  name: string
  color?: PaletteColor
  /** Intervenant non identifié : pastille grise + lien « Assign to participant ». */
  unknown?: boolean
  onAssign?: () => void
  assignLabel?: string
  className?: string
}

/**
 * Pastille d'intervenant (Figma › Components › Speaker chip) : initiales blanches
 * sur la couleur de l'intervenant + nom. Le nom est toujours écrit en texte :
 * la couleur seule ne suffit pas (accessibilité).
 */
export function SpeakerChip({
  name,
  color = 'blue',
  unknown = false,
  onAssign,
  assignLabel = 'Assign to participant',
  className,
}: SpeakerChipProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <Avatar name={name} size="sm" colorClassName={unknown ? solidBg.slate : solidBg[color]} />
      <span className="text-body font-semibold text-text">{name}</span>
      {unknown && onAssign && (
        <button
          type="button"
          onClick={onAssign}
          className="cursor-pointer text-caption text-primary hover:underline"
        >
          {assignLabel}
        </button>
      )}
    </span>
  )
}
