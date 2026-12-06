import type * as React from 'react'
import { cn } from '@/lib/utils'

/** Carte blanche : bordure grise, rayon 10 px, ombre "card". Base des panneaux et listes. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-card border border-border bg-surface shadow-card', className)}
      {...props}
    />
  )
}
