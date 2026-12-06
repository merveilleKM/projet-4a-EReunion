import { cn, initials } from '@/lib/utils'

interface AvatarProps {
  name: string
  /** 32 px par défaut (compte utilisateur), 22 px pour les intervenants. */
  size?: 'sm' | 'md'
  /** Couleur de fond (classe Tailwind). Bleu marine par défaut. */
  colorClassName?: string
  className?: string
}

/** Avatar à initiales (Figma › Components › Avatar). Le nom est lu par les lecteurs d'écran. */
export function Avatar({ name, size = 'md', colorClassName = 'bg-navy', className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-surface',
        size === 'md' ? 'size-8 text-caption' : 'size-[22px] text-[10px] leading-4',
        colorClassName,
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
