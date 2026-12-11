import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import type { ReactNode } from 'react'

/** Boîte sombre des infobulles (Figma › Glossary › Abbreviation tooltip) : texte blanc, rayon 8 px. */
export function TooltipBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex max-w-sm flex-col gap-0.5 rounded-lg bg-text px-3 py-2 text-left text-surface shadow-dropdown">
      {children}
    </div>
  )
}

/** Infobulle affichée au survol ou au focus de `children` (un seul élément). */
export function Tooltip({ content, children }: { content: ReactNode; children: ReactNode }) {
  return (
    <TooltipPrimitive.Provider delayDuration={200}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content sideOffset={6} collisionPadding={12} className="z-50">
            <TooltipBox>{content}</TooltipBox>
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  )
}
