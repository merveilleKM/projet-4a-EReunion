import { cn, initials } from '@/lib/utils'

interface AvatarProps {
  name: string
  /** Photo de profil ; sans photo, les initiales sont affichées. */
  src?: string
  /** 32 px par défaut (compte utilisateur), 22 px pour les intervenants, 56 px dans les paramètres. */
  size?: 'sm' | 'md' | 'lg'
  /** Couleur de fond (classe Tailwind). Bleu marine par défaut. */
  colorClassName?: string
  className?: string
}

const SIZES = {
  sm: 'size-[22px] text-[10px] leading-4',
  md: 'size-8 text-caption',
  lg: 'size-14 text-h3',
}

/** Avatar à initiales (Figma › Components › Avatar). Le nom est lu par les lecteurs d'écran. */
export function Avatar({ name, src, size = 'md', colorClassName = 'bg-navy', className }: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-surface',
        SIZES[size],
        colorClassName,
        className,
      )}
    >
      {src ? <img src={src} alt="" className="size-full object-cover" /> : initials(name)}
    </span>
  )
}
