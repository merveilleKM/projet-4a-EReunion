import { Check, CheckCircle2, Pencil, Sparkles, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { Synthesis, SynthesisItem } from '@/api/types'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Textarea } from '@/components/ui/input'
import { formatClock, formatDate, formatShortDate } from '@/lib/format'

type Sections = Pick<Synthesis, 'keyPoints' | 'decisions' | 'questions'>
const SECTIONS = ['keyPoints', 'decisions', 'questions'] as const

/**
 * Synthèse (Figma 10 › Synthesis) : points clés, décisions, questions ouvertes,
 * chaque point avec un lien vers le moment de la réunion d'où il vient.
 * Brouillon de l'IA (violet) → modifiable → validé par un humain (vert).
 */
export function SynthesisCard({
  title,
  meta,
  synthesis,
  saving,
  validating,
  onSave,
  onValidate,
}: {
  title: string
  meta: string
  synthesis: Synthesis
  saving: boolean
  validating: boolean
  onSave: (sections: Sections) => void
  onValidate: () => void
}) {
  const { t, i18n } = useTranslation()
  const [draft, setDraft] = useState<Sections | null>(null)
  const editing = draft !== null

  const save = () => {
    if (!draft) return
    // Les points vidés sont retirés
    const clean = (items: SynthesisItem[]) =>
      items.map((i) => ({ ...i, text: i.text.trim() })).filter((i) => i.text)
    onSave({ keyPoints: clean(draft.keyPoints), decisions: clean(draft.decisions), questions: clean(draft.questions) })
    setDraft(null)
  }

  const updateItem = (section: keyof Sections, id: string, text: string | null) =>
    setDraft((d) =>
      d && {
        ...d,
        [section]:
          text === null ? d[section].filter((i) => i.id !== id) : d[section].map((i) => (i.id === id ? { ...i, text } : i)),
      },
    )

  return (
    <Card role="region" aria-labelledby="synthesis-title" className="flex min-w-0 flex-col gap-[18px] p-6">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="synthesis-title" className="text-h2 text-text">
              {title}
            </h2>
            {synthesis.status === 'validated' ? (
              <Badge variant="success">
                <CheckCircle2 aria-hidden />
                {t('syntheses.validatedBy', {
                  name: synthesis.validatedBy,
                  date: formatDate(synthesis.validatedAt!, i18n.language),
                })}
              </Badge>
            ) : (
              // Violet : texte écrit par l'IA, pas encore relu
              <Badge variant="ai">
                <Sparkles aria-hidden />
                {synthesis.edited ? t('syntheses.draftEdited') : t('syntheses.draft')}
              </Badge>
            )}
          </div>
          <p className="text-small text-text-muted">{meta}</p>
        </div>

        <div className="ml-auto flex gap-2">
          {editing ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => setDraft(null)} disabled={saving}>
                {t('syntheses.cancel')}
              </Button>
              <Button size="sm" onClick={save} disabled={saving}>
                {t('syntheses.save')}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setDraft({ keyPoints: synthesis.keyPoints, decisions: synthesis.decisions, questions: synthesis.questions })}
                disabled={validating}
              >
                <Pencil aria-hidden />
                {t('syntheses.edit')}
              </Button>
              {synthesis.status === 'draft' && (
                <Button size="sm" onClick={onValidate} disabled={validating}>
                  <Check aria-hidden />
                  {t('syntheses.validate')}
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {editing && <p className="text-small text-text-muted">{t('syntheses.editHint')}</p>}

      {SECTIONS.map((section) => {
        const items = (draft ?? synthesis)[section]
        return (
          <section key={section} aria-labelledby={`synthesis-${section}`} className="flex flex-col gap-2.5">
            <h3 id={`synthesis-${section}`} className="text-h3 text-text">
              {t(`syntheses.sections.${section}`)}
            </h3>
            {items.length === 0 ? (
              <p className="text-small text-text-muted">{t('syntheses.emptySection')}</p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {items.map((item) => (
                  <Point key={item.id} item={item}>
                    {editing ? (
                      <div className="flex items-start gap-2">
                        <Textarea
                          value={item.text}
                          onChange={(e) => updateItem(section, item.id, e.target.value)}
                          rows={2}
                          className="min-h-0"
                          aria-label={t('syntheses.itemLabel', { section: t(`syntheses.sections.${section}`) })}
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-text-muted hover:bg-error-bg hover:text-error"
                          onClick={() => updateItem(section, item.id, null)}
                          aria-label={t('syntheses.removeItem', { text: item.text })}
                        >
                          <X aria-hidden />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-body text-text">{item.text}</p>
                    )}
                  </Point>
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </Card>
  )
}

/** Un point : puce, texte, puis le ou les moments sources (lien vers la relecture). */
function Point({ item, children }: { item: SynthesisItem; children: ReactNode }) {
  const { t, i18n } = useTranslation()
  return (
    <li className="flex gap-2.5">
      <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-text" aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {children}
        <p className="flex flex-wrap gap-x-3">
          {item.sources.map((s) => {
            const label = `${formatShortDate(s.startsAt, i18n.language)} · ${formatClock(s.startSec)}`
            return (
              <Link
                key={s.blockId}
                to={`/meetings/${s.meetingId}?t=${s.startSec}`}
                className="font-mono text-caption font-normal text-primary hover:underline"
                aria-label={t('syntheses.listen', { title: s.meetingTitle, moment: label })}
              >
                ▶ {label}
              </Link>
            )
          })}
        </p>
      </div>
    </li>
  )
}
