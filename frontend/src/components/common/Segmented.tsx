import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Boutons segmentés (Figma › Segmented) : un choix parmi 2 ou 3, l'option choisie en bleu.
 * Ce sont de vrais boutons radio masqués : flèches du clavier et lecteurs d'écran fonctionnent.
 * Utilisé par la recherche (09) et les synthèses (10).
 */
export function Segmented<T extends string>({
  name,
  legend,
  value,
  options,
  onChange,
  className,
}: {
  name: string
  /** Lu par les lecteurs d'écran (le groupe n'a pas de titre visible). */
  legend: string
  value: T
  options: { value: T; label: string; icon: LucideIcon }[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <fieldset className={cn('flex h-[34px] overflow-hidden rounded-field border border-border-strong', className)}>
      <legend className="sr-only">{legend}</legend>
      {options.map(({ value: v, label, icon: Icon }) => (
        <label
          key={v}
          className={cn(
            'flex flex-1 cursor-pointer items-center justify-center gap-1.5 border-l border-border-strong px-2 first:border-l-0',
            'has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-primary',
            value === v ? 'bg-primary text-caption text-surface' : 'bg-surface text-small text-text hover:bg-neutral-bg',
          )}
        >
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
            className="sr-only"
          />
          <Icon className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
