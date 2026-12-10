import { cn } from '@/lib/utils'
import { tintClasses, type PaletteColor } from './colors'

/** Étiquette de thème (Figma › Components › Theme tag) : fond couleur à 13 % + texte de la même couleur. */
export function ThemeTag({
  label,
  color = 'teal',
  className,
}: {
  label: string
  color?: PaletteColor
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-caption',
        tintClasses[color],
        className,
      )}
    >
      {label}
    </span>
  )
}
