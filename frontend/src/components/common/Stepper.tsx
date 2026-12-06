import { Check } from 'lucide-react'
import { Fragment } from 'react'
import { cn } from '@/lib/utils'

/**
 * Indicateur d'étapes (Figma › New meeting › Stepper) :
 * étape terminée = pastille verte cochée · étape courante = pastille bleue numérotée ·
 * étape à venir = pastille grise. Les traits entre étapes s'étirent.
 */
export function Stepper({ steps, current, label }: { steps: string[]; current: number; label: string }) {
  return (
    <ol aria-label={label} className="flex w-full items-center gap-2.5">
      {steps.map((name, i) => {
        const index = i + 1
        const done = index < current
        const active = index === current
        return (
          <Fragment key={name}>
            {i > 0 && <li aria-hidden className="h-0.5 min-w-3 flex-1 rounded-[1px] bg-info-bg" />}
            <li className="flex shrink-0 items-center gap-2" aria-current={active ? 'step' : undefined}>
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-caption',
                  done && 'bg-success-bg text-success',
                  active && 'bg-primary text-surface',
                  !done && !active && 'bg-neutral-bg text-text-muted',
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : index}
              </span>
              {/* Le nom de l'étape est masqué sur très petit écran, sauf l'étape courante */}
              <span
                className={cn(
                  'text-caption',
                  active ? 'text-text' : 'hidden text-text-muted sm:inline',
                )}
              >
                {name}
                {done && <span className="sr-only"> ✓</span>}
              </span>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}
