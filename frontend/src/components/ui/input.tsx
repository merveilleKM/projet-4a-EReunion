import { AlertTriangle } from 'lucide-react'
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Label } from './label'

/**
 * Champ texte nu (Figma › Components › Input › Field).
 * Bordure 1 px gris, focus = bordure bleue 2 px, erreur = bordure rouge.
 * aria-invalid="true" active automatiquement le style d'erreur.
 */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        'h-[38px] w-full min-w-0 rounded-field border border-border-strong bg-surface px-3 text-body text-text',
        'placeholder:text-text-placeholder',
        // Focus : bordure 2 px simulée par un ring interne (pas de saut de mise en page)
        'focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary',
        'aria-invalid:border-error aria-invalid:focus-visible:ring-error',
        'disabled:cursor-not-allowed disabled:bg-neutral-bg',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'min-h-24 w-full rounded-field border border-border-strong bg-surface px-3 py-2 text-body text-text',
      'placeholder:text-text-placeholder',
      'focus-visible:border-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary',
      'aria-invalid:border-error disabled:cursor-not-allowed disabled:bg-neutral-bg',
      className,
    )}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

interface FieldProps {
  /** id du champ : relie le <label> et le message d'erreur au champ (accessibilité). */
  id: string
  label: React.ReactNode
  error?: string
  hint?: string
  className?: string
  /** Le champ lui-même (Input, Textarea, Select…). */
  children: React.ReactElement<Record<string, unknown>>
}

/**
 * Champ complet : libellé visible au-dessus + champ + message d'aide ou d'erreur.
 * Injecte id, aria-invalid et aria-describedby dans le champ enfant.
 */
export function Field({ id, label, error, hint, className, children }: FieldProps) {
  const messageId = error || hint ? `${id}-message` : undefined
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {React.cloneElement(children, {
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': messageId,
      })}
      {error ? (
        <p id={messageId} className="flex items-center gap-1.5 text-small text-error">
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
