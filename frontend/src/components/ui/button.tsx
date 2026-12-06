import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Bouton (Figma › Components › Button).
 * Styles : primary (action principale, bleu), secondary, ghost, danger,
 * record (rouge, réservé à l'enregistrement en direct).
 * Hauteur 38 px (default) / 32 px (sm), rayon 6 px, opacité 45 % si désactivé.
 */
const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-field font-semibold transition-colors cursor-pointer disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-surface hover:bg-primary-hover',
        secondary: 'border border-border-strong bg-surface text-text hover:bg-neutral-bg',
        ghost: 'text-primary hover:bg-primary-light',
        danger: 'bg-error text-surface hover:brightness-90',
        record: 'bg-live text-surface hover:bg-error',
      },
      size: {
        default: 'h-[38px] px-4 text-body',
        sm: 'h-8 px-3 text-caption',
        icon: 'size-[38px]',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Rend l'enfant (ex. <Link>) avec le style du bouton au lieu d'un <button>. */
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        // type="button" par défaut pour éviter les envois de formulaire involontaires
        type={asChild ? undefined : (type ?? 'button')}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
