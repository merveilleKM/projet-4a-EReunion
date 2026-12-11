import { Link2, List } from 'lucide-react'
import { useRef, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { GlossaryTerm } from '@/api/types'
import { expandAbbreviations } from '@/lib/markdown'
import { cn } from '@/lib/utils'

/**
 * Éditeur du texte d'un bloc (Figma 08 › Text › Editor) : un champ texte et sa barre d'outils.
 * Les boutons écrivent du Markdown autour de la sélection (gras, italique, liste, lien)
 * ou développent les abréviations du glossaire. Pas de bibliothèque d'éditeur riche :
 * le texte reste du texte simple, facile à exporter et à relire.
 */
export function BlockTextEditor({
  id,
  value,
  onChange,
  glossary,
  onAbbreviations,
  invalid,
  describedBy,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  glossary: GlossaryTerm[]
  /** Nombre d'abréviations développées, pour prévenir l'utilisateur. */
  onAbbreviations: (count: number) => void
  invalid?: boolean
  describedBy?: string
}) {
  const { t } = useTranslation()
  const ref = useRef<HTMLTextAreaElement>(null)

  /** Remplace la sélection et resélectionne la partie utile (ex. l'URL d'un lien). */
  const edit = (transform: (selected: string) => { text: string; select?: [number, number] }) => {
    const el = ref.current
    if (!el) return
    const { selectionStart: start, selectionEnd: end } = el
    const { text, select } = transform(value.slice(start, end))
    onChange(value.slice(0, start) + text + value.slice(end))
    requestAnimationFrame(() => {
      el.focus()
      const [from, to] = select ?? [text.length, text.length]
      el.setSelectionRange(start + from, start + to)
    })
  }

  const wrap = (mark: string, placeholder: string) =>
    edit((sel) => {
      const inner = sel || placeholder
      return { text: `${mark}${inner}${mark}`, select: [mark.length, mark.length + inner.length] }
    })

  const list = () =>
    edit((sel) => {
      const lines = (sel || t('editBlock.editor.item')).split('\n')
      const isList = lines.every((l) => l.startsWith('- '))
      const text = lines.map((l) => (isList ? l.slice(2) : `- ${l}`)).join('\n')
      return { text, select: [0, text.length] }
    })

  const link = () =>
    edit((sel) => {
      const label = sel || t('editBlock.editor.linkText')
      const text = `[${label}](https://)`
      return { text, select: [label.length + 3, text.length - 1] }
    })

  const abbreviations = () => {
    const el = ref.current
    const hasSelection = el && el.selectionStart !== el.selectionEnd
    if (hasSelection) {
      let count = 0
      edit((sel) => {
        const result = expandAbbreviations(sel, glossary)
        count = result.count
        return { text: result.text }
      })
      onAbbreviations(count)
    } else {
      const result = expandAbbreviations(value, glossary)
      onChange(result.text)
      onAbbreviations(result.count)
    }
  }

  return (
    <div
      className={cn(
        'overflow-hidden rounded-field border border-border-strong bg-surface',
        'focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary',
        invalid && 'border-error focus-within:ring-error',
      )}
    >
      <div
        role="toolbar"
        aria-label={t('editBlock.editor.toolbar')}
        aria-controls={id}
        className="flex items-center gap-1 border-b border-border bg-background px-2 py-1"
      >
        <ToolButton label={t('editBlock.editor.bold')} onClick={() => wrap('**', t('editBlock.editor.boldText'))}>
          <span className="font-semibold">B</span>
        </ToolButton>
        <ToolButton label={t('editBlock.editor.italic')} onClick={() => wrap('_', t('editBlock.editor.italicText'))}>
          <span className="font-serif italic">I</span>
        </ToolButton>
        <ToolButton label={t('editBlock.editor.list')} onClick={list}>
          <List className="size-4" aria-hidden />
        </ToolButton>
        <ToolButton label={t('editBlock.editor.link')} onClick={link}>
          <Link2 className="size-4" aria-hidden />
        </ToolButton>
        <ToolButton label={t('editBlock.editor.abbrevHint')} onClick={abbreviations} className="w-auto px-2 text-caption text-primary">
          {t('editBlock.editor.abbrev')}
        </ToolButton>
      </div>
      <textarea
        ref={ref}
        id={id}
        rows={4}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="block min-h-24 w-full resize-y bg-transparent px-3 py-2.5 text-body text-text outline-none placeholder:text-text-placeholder disabled:cursor-not-allowed disabled:bg-neutral-bg"
      />
    </div>
  )
}

function ToolButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string
  onClick: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      // Garde la sélection du texte au clic (sinon le champ perd le focus avant l'action)
      onMouseDown={(e) => e.preventDefault()}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-field text-body text-text-muted hover:bg-neutral-bg hover:text-text disabled:cursor-not-allowed disabled:opacity-45',
        className,
      )}
    >
      {children}
    </button>
  )
}
