import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Badge de statut (Figma › Components › Badge) : fond clair + texte foncé,
 * toujours avec un texte. "ai" = violet (réservé à l'IA), "live" = rouge plein.
 */
const badgeVariants = cva(
  'inline-flex h-[22px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 text-caption [&_svg]:size-3',
  {
    variants: {
      variant: {
        success: 'bg-success-bg text-success',
        warning: 'bg-warning-bg text-warning',
        error: 'bg-error-bg text-error',
        info: 'bg-info-bg text-info',
        ai: 'bg-ai-bg text-ai',
        neutral: 'bg-neutral-bg text-neutral',
        live: 'bg-live text-surface',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
)

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
