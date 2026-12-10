import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { DialogOverlay } from './dialog'

/**
 * Tiroir latéral (panneau qui glisse depuis la droite), construit sur la modale Radix :
 * mêmes garanties d'accessibilité (focus piégé, Échap). Utilisé pour Edit block (08).
 */
export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close
export const SheetTitle = DialogPrimitive.Title
export const SheetDescription = DialogPrimitive.Description

interface SheetContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  closeLabel?: string
  /** Côté d'apparition : droite (tiroir d'édition) ou gauche (menu mobile). */
  side?: 'left' | 'right'
}

export const SheetContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  SheetContentProps
>(({ className, children, closeLabel = 'Close', side = 'right', ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogOverlay className="bg-text/20" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed inset-y-0 z-50 flex w-full max-w-[520px] flex-col border-border bg-surface shadow-modal',
        side === 'right' ? 'right-0 border-l' : 'left-0 border-r',
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close
        className="absolute right-4 top-4 cursor-pointer rounded-field p-1 text-text-muted hover:bg-neutral-bg hover:text-text"
        aria-label={closeLabel}
      >
        <X className="size-5" aria-hidden />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
SheetContent.displayName = 'SheetContent'
