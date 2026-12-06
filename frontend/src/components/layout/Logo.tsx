import playWhite from '@/assets/logo-play.svg'
import playNavy from '@/assets/logo-play-navy.svg'
import { cn } from '@/lib/utils'

/**
 * Logo (Figma › Components › Logo) : carré 32 px + triangle « play » + nom en Inter Bold 18.
 * - default : carré bleu, triangle blanc (fond clair)
 * - light   : carré blanc, triangle bleu marine (fond sombre, ex. panneau du Sign in)
 */
export function Logo({ variant = 'default' }: { variant?: 'default' | 'light' }) {
  const light = variant === 'light'
  return (
    <span className="inline-flex items-center gap-2.5">
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-[8px]',
          light ? 'bg-surface' : 'bg-primary',
        )}
      >
        <img src={light ? playNavy : playWhite} alt="" width={14} height={14} />
      </span>
      <span className={cn('text-[18px] font-bold leading-6', light ? 'text-surface' : 'text-text')}>
        E-reunion
      </span>
    </span>
  )
}
