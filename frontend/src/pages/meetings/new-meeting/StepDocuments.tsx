import { FileText, Paperclip, X } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { formatSize } from '@/lib/format'
import type { StepProps } from './form'

/**
 * Étape 3 · Documents de référence (facultatif) : ordre du jour, présentation…
 * Ils pourront être liés aux blocs du compte rendu (UC4 · références).
 */
export function StepDocuments({ form, update }: StepProps) {
  const { t, i18n } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }))
    // On évite les doublons (même nom)
    const names = new Set(form.documents.map((d) => d.name))
    update({ documents: [...form.documents, ...picked.filter((f) => !names.has(f.name))] })
    e.target.value = '' // permet de re-choisir le même fichier après suppression
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-body text-text-muted">{t('newMeeting.documents.intro')}</p>

      {/* Zone de dépôt : un vrai bouton (accessible au clavier) qui ouvre le sélecteur */}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-background px-4 py-8 text-center hover:border-primary hover:bg-primary-light"
      >
        <Paperclip className="size-5 text-text-muted" aria-hidden />
        <span className="text-body font-semibold text-primary">{t('newMeeting.documents.add')}</span>
        <span className="text-small text-text-muted">{t('newMeeting.documents.formats')}</span>
      </button>
      <input ref={inputRef} type="file" multiple hidden onChange={onPick} accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" />

      {form.documents.length > 0 && (
        <ul className="flex flex-col rounded-card border border-border">
          {form.documents.map((d) => (
            <li key={d.name} className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0">
              <FileText className="size-4 shrink-0 text-text-muted" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-body text-text">{d.name}</span>
              <span className="text-small text-text-muted">{formatSize(d.size, i18n.language)}</span>
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-text-muted"
                aria-label={t('newMeeting.documents.remove', { name: d.name })}
                onClick={() => update({ documents: form.documents.filter((x) => x.name !== d.name) })}
              >
                <X aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
