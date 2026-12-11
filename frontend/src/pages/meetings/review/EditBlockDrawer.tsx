import { Check, CheckCircle2, FileText, Lock, Plus, RotateCcw, Send, Sparkles, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { useDeleteBlock, useSaveBlock } from '@/api/hooks/useReview'
import type { BlockComment, BlockReference, MinuteBlock, ThemeKey } from '@/api/types'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { ThemeTag } from '@/components/meeting/ThemeTag'
import { THEME_COLORS, THEME_KEYS } from '@/components/meeting/themes'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useToast } from '@/components/ui/use-toast'
import { formatClock, formatDateTime, parseClock } from '@/lib/format'
import type { AssignReturnState } from './AssignSpeakerDialog'
import { BlockTextEditor } from './BlockTextEditor'
import { useReviewOutlet, type ReviewOutletContext } from './review-outlet'

const NO_THEME = 'none'

/**
 * 08 · Edit block — route /meetings/:id/blocks/:blockId (UC2, US3).
 * Tiroir à droite de l'écran 07 : on corrige un bloc proposé par l'IA (horaires,
 * intervenant, thème, résumé, texte, références, commentaires) puis on l'enregistre ou le valide.
 * Toutes les modifications restent un brouillon jusqu'à « Enregistrer » / « Valider le bloc ».
 */
export default function EditBlockDrawer() {
  const { blockId = '' } = useParams()
  const context = useReviewOutlet()
  const block = context.review.blocks.find((b) => b.id === blockId)

  // Lien vers un bloc inexistant (ou bloc qui vient d'être supprimé) : retour à la relecture
  if (!block) return <Navigate to=".." replace />

  return <DrawerContent key={block.id} block={block} {...context} />
}

interface Draft {
  start: string
  end: string
  speakerId: string
  theme: string
  summary: string
  text: string
  references: BlockReference[]
  comments: BlockComment[]
}

type Errors = Partial<Record<'start' | 'end' | 'text', string>>

function DrawerContent({ block, meeting, review, playbackTime }: ReviewOutletContext & { block: MinuteBlock }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const { user } = useAuth()
  // Retour de l'écran 16 : la voix vient d'être attribuée
  const assigned = (location.state as AssignReturnState | null)?.assigned
  const saveBlock = useSaveBlock()
  const deleteBlock = useDeleteBlock()

  const [initial] = useState<Draft>(() => ({
    start: formatClock(block.startSec),
    end: formatClock(block.endSec ?? block.startSec),
    speakerId: block.speakerId,
    theme: block.theme ?? NO_THEME,
    summary: block.summary ?? '',
    text: block.text,
    references: review.references.filter((r) => r.blockId === block.id),
    comments: review.comments.filter((c) => c.blockId === block.id),
  }))
  const [draft, setDraft] = useState(initial)
  const [errors, setErrors] = useState<Errors>({})
  const [confirm, setConfirm] = useState<'delete' | 'discard' | null>(null)
  const [abbrevMessage, setAbbrevMessage] = useState('')

  const readOnly = meeting.status === 'validated'
  const busy = saveBlock.isPending || deleteBlock.isPending
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const sorted = [...review.blocks].sort((a, b) => a.startSec - b.startSec)
  const speaker = review.speakers.find((s) => s.id === draft.speakerId)

  const update = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }))
    // L'erreur d'un champ disparaît dès qu'on le corrige
    setErrors((e) => {
      const next = { ...e }
      for (const key of Object.keys(patch)) delete next[key as keyof Errors]
      return next
    })
  }

  const close = () => navigate('..')
  const requestClose = () => (dirty && !readOnly ? setConfirm('discard') : close())

  /** Vérifie le brouillon ; renvoie le bloc prêt à enregistrer ou null (erreurs affichées). */
  const check = (): { startSec: number; endSec: number } | null => {
    const startSec = parseClock(draft.start)
    const endSec = parseClock(draft.end)
    const next: Errors = {}
    if (startSec === null) next.start = t('editBlock.errors.time')
    if (endSec === null) next.end = t('editBlock.errors.time')
    else if (startSec !== null && endSec <= startSec) next.end = t('editBlock.errors.order')
    else if (review.hasVideo && review.durationSec > 0 && endSec > review.durationSec)
      next.end = t('editBlock.errors.duration', { time: formatClock(review.durationSec) })
    if (!draft.text.trim()) next.text = t('editBlock.errors.text')
    setErrors(next)
    const first = (['start', 'end', 'text'] as const).find((k) => next[k])
    if (first) {
      document.getElementById(`edit-block-${first}`)?.focus()
      return null
    }
    return { startSec: startSec!, endSec: endSec! }
  }

  const submit = (validate: boolean) => {
    const times = check()
    if (!times) return
    saveBlock.mutate(
      {
        meetingId: meeting.id,
        block: {
          ...block,
          ...times,
          speakerId: draft.speakerId,
          theme: draft.theme === NO_THEME ? undefined : (draft.theme as ThemeKey),
          summary: draft.summary.trim() || undefined,
          text: draft.text.trim(),
          status: validate ? 'validated' : block.status,
        },
        references: draft.references,
        comments: draft.comments,
      },
      {
        onSuccess: () => {
          toast.success(validate ? t('editBlock.validated') : t('editBlock.saved'))
          close()
        },
        onError: () => toast.error(t('editBlock.error')),
      },
    )
  }

  const remove = () =>
    deleteBlock.mutate(
      { meetingId: meeting.id, blockId: block.id },
      {
        // Le bloc n'existe plus : EditBlockDrawer renvoie vers la relecture
        onSuccess: () => toast.success(t('editBlock.deleted')),
        onError: () => {
          setConfirm(null)
          toast.error(t('editBlock.error'))
        },
      },
    )

  const addComment = (text: string) =>
    update({
      comments: [
        ...draft.comments,
        { id: `c-${Date.now()}`, blockId: block.id, author: user?.fullName ?? '—', at: new Date().toISOString(), text },
      ],
    })

  return (
    <>
      {/* Échap, clic à côté ou croix : confirmation s'il y a des modifications non enregistrées */}
      <Sheet open onOpenChange={(open) => !open && requestClose()}>
        <SheetContent
          closeLabel={t('common.close')}
          aria-describedby="edit-block-description"
        >
          <header className="border-b border-border py-5 pl-6 pr-14">
            <SheetTitle className="text-h2 text-text">{t('editBlock.title')}</SheetTitle>
            <SheetDescription id="edit-block-description" className="mt-0.5 truncate text-small text-text-muted">
              {t('editBlock.subtitle', {
                title: meeting.title,
                index: sorted.findIndex((b) => b.id === block.id) + 1,
                total: sorted.length,
              })}
            </SheetDescription>
          </header>

          <fieldset disabled={readOnly || busy} className="flex min-h-0 min-w-0 flex-1 flex-col gap-[18px] overflow-y-auto px-6 py-5">
            <StatusBanner status={block.status} readOnly={readOnly} onValidate={() => submit(true)} />

            {/* Horaires : saisie hh:mm:ss, « Maintenant » prend la position du lecteur */}
            <div className="flex items-start gap-3">
              <Field id="edit-block-start" label={t('editBlock.start')} error={errors.start} className="min-w-0 flex-1">
                <Input
                  value={draft.start}
                  onChange={(e) => update({ start: e.target.value })}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="00:00:00"
                  className="font-mono text-[13px] font-medium"
                />
              </Field>
              <Field id="edit-block-end" label={t('editBlock.end')} error={errors.end} className="min-w-0 flex-1">
                <Input
                  value={draft.end}
                  onChange={(e) => update({ end: e.target.value })}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="00:00:00"
                  className="font-mono text-[13px] font-medium"
                />
              </Field>
              <Button
                variant="secondary"
                className="mt-7"
                onClick={() => update({ end: formatClock(playbackTime) })}
                title={t('editBlock.nowHint', { time: formatClock(playbackTime) })}
                aria-label={t('editBlock.nowHint', { time: formatClock(playbackTime) })}
              >
                <RotateCcw aria-hidden />
                {t('editBlock.now')}
              </Button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor="edit-block-speaker">{t('editBlock.speaker')}</Label>
                  <Select value={draft.speakerId} onValueChange={(speakerId) => update({ speakerId })}>
                    <SelectTrigger id="edit-block-speaker">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {review.speakers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          <SpeakerChip name={s.label} color={s.color} unknown={!s.participantId} />
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Label htmlFor="edit-block-theme">{t('editBlock.theme')}</Label>
                  <Select value={draft.theme} onValueChange={(theme) => update({ theme })}>
                    <SelectTrigger id="edit-block-theme">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_THEME}>{t('editBlock.noTheme')}</SelectItem>
                      {THEME_KEYS.map((k) => (
                        <SelectItem key={k} value={k}>
                          <ThemeTag label={t(`themes.${k}`)} color={THEME_COLORS[k]} />
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {assigned && (
                <p role="status" className="text-small text-success">
                  {t('editBlock.assigned', assigned)}
                </p>
              )}
              {speaker && !speaker.participantId && (
                // Voix non identifiée : l'écran 16 l'attribue à un participant pour tous ses blocs
                <p className="text-small text-text-muted">
                  {t('editBlock.unknownSpeaker', { label: speaker.label })}{' '}
                  <Link
                    to={`../speakers/${speaker.id}`}
                    state={{ returnTo: block.id } satisfies AssignReturnState}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t('editBlock.assignSpeaker')}
                  </Link>
                </p>
              )}
            </div>

            <Field id="edit-block-summary" label={t('editBlock.summary')}>
              <Input
                value={draft.summary}
                onChange={(e) => update({ summary: e.target.value })}
                placeholder={t('editBlock.summaryPlaceholder')}
                maxLength={160}
              />
            </Field>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-block-text">{t('editBlock.text')}</Label>
              <BlockTextEditor
                id="edit-block-text"
                value={draft.text}
                onChange={(text) => update({ text })}
                glossary={review.glossary}
                onAbbreviations={(count) =>
                  setAbbrevMessage(count > 0 ? t('editBlock.abbrevDone', { count }) : t('editBlock.abbrevNone'))
                }
                invalid={Boolean(errors.text)}
                describedBy={errors.text ? 'edit-block-text-error' : undefined}
              />
              {errors.text && (
                <p id="edit-block-text-error" className="text-small text-error">
                  {errors.text}
                </p>
              )}
              <p role="status" className="text-small text-text-muted empty:hidden">
                {abbrevMessage}
              </p>
            </div>

            <ReferencesSection
              references={draft.references}
              documents={[...(meeting.documents ?? []).map((d) => d.name), ...review.references.map((r) => r.document)]}
              onChange={(references) => update({ references })}
              newReference={(document, location) => ({ id: `r-${Date.now()}`, blockId: block.id, document, location })}
            />

            <section aria-labelledby="edit-block-comments" className="flex flex-col gap-2">
              <h3 id="edit-block-comments" className="text-body font-semibold text-text">
                {t('editBlock.comments.title', { count: draft.comments.length })}
              </h3>
              {draft.comments.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {draft.comments.map((c) => (
                    <li key={c.id} className="flex items-start gap-2.5">
                      <Avatar name={c.author} />
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <p className="text-caption text-text-muted">
                          {c.author} · {formatDateTime(c.at, i18n.language)}
                        </p>
                        <p className="whitespace-pre-line text-small text-text">{c.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {!readOnly && <CommentInput onSubmit={addComment} />}
            </section>
          </fieldset>

          <footer className="flex flex-wrap items-center gap-3 border-t border-border px-6 py-4">
            {readOnly ? (
              <Button variant="secondary" className="ml-auto" onClick={close}>
                {t('common.close')}
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  className="-ml-2 text-error hover:bg-error-bg"
                  onClick={() => setConfirm('delete')}
                  disabled={busy}
                >
                  <Trash2 aria-hidden />
                  {t('editBlock.delete')}
                </Button>
                <Button variant="secondary" className="ml-auto" onClick={requestClose} disabled={busy}>
                  {t('editBlock.cancel')}
                </Button>
                <Button onClick={() => (dirty ? submit(false) : close())} disabled={busy}>
                  {t('editBlock.save')}
                </Button>
              </>
            )}
          </footer>
        </SheetContent>
      </Sheet>

      <Dialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
        <DialogContent closeLabel={t('common.close')}>
          <DialogHeader>
            <DialogTitle>{t(`editBlock.${confirm ?? 'discard'}Dialog.title`)}</DialogTitle>
            <DialogDescription>{t(`editBlock.${confirm ?? 'discard'}Dialog.text`)}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirm(null)} disabled={busy}>
              {t(`editBlock.${confirm ?? 'discard'}Dialog.cancel`)}
            </Button>
            <Button variant="danger" onClick={confirm === 'delete' ? remove : close} disabled={busy}>
              {confirm === 'delete' && <Trash2 aria-hidden />}
              {t(`editBlock.${confirm ?? 'discard'}Dialog.confirm`)}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

/** Bandeau du haut : proposition de l'IA (violet) à valider, bloc déjà relu, ou réunion verrouillée. */
function StatusBanner({
  status,
  readOnly,
  onValidate,
}: {
  status: MinuteBlock['status']
  readOnly: boolean
  onValidate: () => void
}) {
  const { t } = useTranslation()
  if (readOnly) {
    return (
      <p className="flex items-center gap-2.5 rounded-card bg-neutral-bg px-3 py-2.5 text-small text-text-muted">
        <Lock className="size-4 shrink-0" aria-hidden />
        {t('editBlock.readOnly')}
      </p>
    )
  }
  if (status === 'validated') {
    return (
      <p className="flex items-center gap-2.5 rounded-card bg-success-bg px-3 py-2.5 text-small text-success">
        <CheckCircle2 className="size-4 shrink-0" aria-hidden />
        {t('editBlock.validatedBanner')}
      </p>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-card bg-ai-bg px-3 py-2.5">
      <Sparkles className="size-4 shrink-0 text-ai" aria-hidden />
      <p className="min-w-0 flex-1 text-small text-ai">{t('editBlock.aiBanner')}</p>
      <Button size="sm" onClick={onValidate}>
        <Check aria-hidden />
        {t('editBlock.validate')}
      </Button>
    </div>
  )
}

/** Références du bloc (UC4) : document + emplacement, ajout dans un petit formulaire en ligne. */
function ReferencesSection({
  references,
  documents,
  onChange,
  newReference,
}: {
  references: BlockReference[]
  documents: string[]
  onChange: (references: BlockReference[]) => void
  newReference: (document: string, location: string) => BlockReference
}) {
  const { t } = useTranslation()
  const [adding, setAdding] = useState(false)
  const [document, setDocument] = useState('')
  const [location, setLocation] = useState('')
  const [error, setError] = useState<string>()

  const reset = () => {
    setAdding(false)
    setDocument('')
    setLocation('')
    setError(undefined)
  }

  const add = () => {
    if (!document.trim()) {
      setError(t('editBlock.references.required'))
      return
    }
    onChange([...references, newReference(document.trim(), location.trim())])
    reset()
  }

  return (
    <section aria-labelledby="edit-block-references" className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <h3 id="edit-block-references" className="mr-auto text-body font-semibold text-text">
          {t('editBlock.references.title', { count: references.length })}
        </h3>
        {!adding && (
          <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
            <Plus aria-hidden />
            {t('editBlock.references.add')}
          </Button>
        )}
      </div>

      {references.length > 0 && (
        <ul className="flex flex-col gap-2">
          {references.map((r) => (
            <li key={r.id} className="flex items-center gap-2.5 rounded-field border border-border px-3 py-2">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-field bg-success-bg text-success">
                <FileText className="size-3.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 truncate text-small text-text">
                {r.document}
                {r.location && ` · ${r.location}`}
              </span>
              <button
                type="button"
                onClick={() => onChange(references.filter((x) => x.id !== r.id))}
                aria-label={t('editBlock.references.remove', { name: r.document })}
                className="cursor-pointer rounded-field p-1 text-text-muted hover:bg-neutral-bg hover:text-text disabled:hidden"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        // Pas de <form> ici : on est déjà dans le formulaire du tiroir
        <div
          className="flex flex-col gap-3 rounded-field border border-border bg-background p-3"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Field id="edit-block-ref-document" label={t('editBlock.references.document')} error={error}>
              <Input
                list="edit-block-documents"
                value={document}
                onChange={(e) => {
                  setDocument(e.target.value)
                  setError(undefined)
                }}
                autoFocus
              />
            </Field>
            <Field id="edit-block-ref-location" label={t('editBlock.references.location')}>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t('editBlock.references.locationPlaceholder')}
              />
            </Field>
          </div>
          <datalist id="edit-block-documents">
            {[...new Set(documents)].map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={reset}>
              {t('editBlock.references.cancel')}
            </Button>
            <Button size="sm" onClick={add}>
              {t('editBlock.references.confirm')}
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}

/** Champ « Écrire un commentaire… » : Entrée ou le bouton d'envoi ajoute le commentaire. */
function CommentInput({ onSubmit }: { onSubmit: (text: string) => void }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')

  const send = (e?: FormEvent) => {
    e?.preventDefault()
    if (!text.trim()) return
    onSubmit(text.trim())
    setText('')
  }

  return (
    <div className="flex items-center gap-2">
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') send(e)
        }}
        placeholder={t('editBlock.comments.placeholder')}
        aria-label={t('editBlock.comments.placeholder')}
      />
      <Button variant="secondary" size="icon" onClick={() => send()} disabled={!text.trim()} aria-label={t('editBlock.comments.send')}>
        <Send aria-hidden />
      </Button>
    </div>
  )
}
