import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { TermTakenError } from '@/api/glossary'
import { useDeleteTerm, useSaveTerm } from '@/api/hooks/useGlossary'
import type { GlossaryRow } from '@/api/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input, Textarea } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

type Errors = Partial<Record<'term' | 'definition', string>>

/**
 * Ajouter / modifier / confirmer une abréviation. Pas d'écran dédié dans le Figma :
 * boîte ouverte par « Ajouter un terme » ou par le crayon d'une ligne.
 * Enregistrer un terme proposé par l'IA le confirme. La suppression demande une confirmation.
 */
export function TermDialog({ row, onClose }: { row?: GlossaryRow; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const save = useSaveTerm()
  const remove = useDeleteTerm()
  const [term, setTerm] = useState(row?.term ?? '')
  const [definition, setDefinition] = useState(row?.definition ?? '')
  const [errors, setErrors] = useState<Errors>({})
  const [deleting, setDeleting] = useState(false)
  const busy = save.isPending || remove.isPending
  const mode = !row ? 'add' : row.status === 'to_confirm' ? 'confirm' : 'edit'

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!term.trim()) next.term = t('glossary.dialog.errors.term')
    if (!definition.trim()) next.definition = t('glossary.dialog.errors.definition')
    setErrors(next)
    const first = (['term', 'definition'] as const).find((k) => next[k])
    if (first) {
      document.getElementById(`glossary-${first}`)?.focus()
      return
    }
    save.mutate(
      { id: row?.id, term: term.trim(), definition: definition.trim() },
      {
        onSuccess: (g) => {
          toast.success(t(`glossary.dialog.${mode}.done`, { term: g.term }))
          onClose()
        },
        onError: (error) => {
          if (error instanceof TermTakenError) {
            setErrors({ term: t('glossary.dialog.errors.taken') })
            document.getElementById('glossary-term')?.focus()
          } else toast.error(t('glossary.error'))
        },
      },
    )
  }

  const confirmDelete = () =>
    row &&
    remove.mutate(
      { id: row.id },
      {
        onSuccess: () => {
          toast.success(t('glossary.delete.done', { term: row.term }))
          onClose()
        },
        onError: () => toast.error(t('glossary.error')),
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent closeLabel={t('common.close')} className="max-w-md">
        {deleting && row ? (
          <>
            <DialogHeader>
              <DialogTitle>{t('glossary.delete.title', { term: row.term })}</DialogTitle>
              <DialogDescription>{t('glossary.delete.text')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => setDeleting(false)} disabled={busy} autoFocus>
                {t('glossary.dialog.cancel')}
              </Button>
              <Button variant="danger" onClick={confirmDelete} disabled={busy}>
                {t('glossary.delete.confirm')}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <DialogHeader className="mb-0">
              <DialogTitle>{t(`glossary.dialog.${mode}.title`)}</DialogTitle>
              <DialogDescription className="text-small">{t(`glossary.dialog.${mode}.text`)}</DialogDescription>
            </DialogHeader>

            <Field id="glossary-term" label={t('glossary.dialog.term')} error={errors.term} hint={t('glossary.dialog.termHint')}>
              <Input
                value={term}
                onChange={(e) => {
                  setTerm(e.target.value)
                  setErrors((x) => ({ ...x, term: undefined }))
                }}
                className="font-mono"
                maxLength={30}
                autoComplete="off"
                autoFocus
              />
            </Field>
            <Field id="glossary-definition" label={t('glossary.dialog.definition')} error={errors.definition}>
              <Textarea
                value={definition}
                onChange={(e) => {
                  setDefinition(e.target.value)
                  setErrors((x) => ({ ...x, definition: undefined }))
                }}
                placeholder={t('glossary.dialog.definitionPlaceholder')}
                maxLength={200}
              />
            </Field>

            <DialogFooter className="mt-2 sm:items-center">
              {row && (
                <Button
                  variant="ghost"
                  className="text-error hover:bg-error-bg sm:mr-auto"
                  onClick={() => setDeleting(true)}
                  disabled={busy}
                >
                  <Trash2 aria-hidden />
                  {t('glossary.delete.confirm')}
                </Button>
              )}
              <Button variant="secondary" onClick={onClose} disabled={busy}>
                {t('glossary.dialog.cancel')}
              </Button>
              <Button type="submit" disabled={busy}>
                {t(`glossary.dialog.${mode}.submit`)}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
