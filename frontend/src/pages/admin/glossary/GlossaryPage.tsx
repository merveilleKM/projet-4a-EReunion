import { BookA, Pencil, Plus, Search, Sparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { useGlossaryUsage } from '@/api/hooks/useGlossary'
import type { GlossaryRow } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { AbbreviationMeaning } from '@/components/meeting/AbbreviationText'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TooltipBox } from '@/components/ui/tooltip'
import { splitAbbreviations } from '@/lib/abbreviations'
import { cn } from '@/lib/utils'
import { TermDialog } from './TermDialog'

/** Recherche sans accents ni majuscules. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Au-delà, la colonne « Réunions » affiche seulement leur nombre (comme le Figma). */
const MAX_TITLES = 2

/**
 * 14 · Glossary — route /admin/glossary, réservée à l'administrateur.
 * Abréviations partagées par toutes les réunions : ajouter, corriger, confirmer
 * celles détectées par l'IA. Recherche et filtre gardés dans l'URL.
 */
export default function GlossaryPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const glossary = useGlossaryUsage()
  const [dialog, setDialog] = useState<{ row?: GlossaryRow } | null>(null)

  const q = params.get('q') ?? ''
  const onlyToConfirm = params.get('status') === 'to_confirm'

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: key === 'q' },
    )

  const all = glossary.data ?? []
  const toConfirm = all.filter((g) => g.status === 'to_confirm').length
  const needle = fold(q.trim())
  const rows = all.filter(
    (g) =>
      (!needle || fold(`${g.term} ${g.definition}`).includes(needle)) && (!onlyToConfirm || g.status === 'to_confirm'),
  )
  const preview = rows.find((g) => g.example && g.definition)
  const emptyText = all.length === 0 ? 'none' : onlyToConfirm && !needle ? 'allConfirmed' : 'text'

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.glossary.title')}
        description={t('glossary.description')}
        actions={
          <Button onClick={() => setDialog({})}>
            <Plus aria-hidden />
            {t('glossary.add')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-8 w-full items-center gap-2 rounded-field border border-border-strong bg-surface px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary sm:w-[280px]">
          <Search className="size-3.5 shrink-0 text-text-placeholder" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder={t('glossary.search')}
            aria-label={t('glossary.search')}
            className="min-w-0 flex-1 bg-transparent text-small text-text outline-none placeholder:text-text-placeholder"
          />
        </div>
        {/* Badge du Figma, rendu cliquable : n'affiche que les termes à confirmer */}
        {(toConfirm > 0 || onlyToConfirm) && (
          <button
            type="button"
            aria-pressed={onlyToConfirm}
            onClick={() => setParam('status', onlyToConfirm ? '' : 'to_confirm')}
            className="inline-flex cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Badge variant="ai" className={cn('hover:brightness-95', onlyToConfirm && 'ring-1 ring-ai')}>
              <Sparkles aria-hidden />
              {t('glossary.toConfirm', { count: toConfirm })}
            </Badge>
          </button>
        )}
        {glossary.data && (
          <p className="text-small text-text-muted md:ml-auto" role="status">
            {t('glossary.count', { count: rows.length })}
          </p>
        )}
      </div>

      {glossary.isError ? (
        <Empty title={t('glossary.loadError')}>
          <Button variant="secondary" onClick={() => void glossary.refetch()}>
            {t('meetings.retry')}
          </Button>
        </Empty>
      ) : !glossary.data ? (
        <div className="h-80 animate-pulse rounded-card bg-border/60" aria-busy="true" aria-label={t('glossary.loading')} />
      ) : rows.length === 0 ? (
        <Empty title={t('glossary.empty.title')} text={t(`glossary.empty.${emptyText}`)}>
          {all.length > 0 && (
            <Button variant="secondary" onClick={() => setParams({})}>
              {t('glossary.empty.showAll')}
            </Button>
          )}
        </Empty>
      ) : (
        // relative : garde les textes sr-only dans la zone qui défile (sinon la page déborde sur mobile)
        <div className="relative overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[900px] text-left">
            <caption className="sr-only">{t('glossary.caption')}</caption>
            <thead className="border-b border-border bg-background">
              <tr className="h-10 text-caption uppercase text-text-muted">
                <th scope="col" className="w-[150px] px-4">{t('glossary.columns.term')}</th>
                <th scope="col" className="px-4">{t('glossary.columns.meaning')}</th>
                <th scope="col" className="w-[250px] px-4">{t('glossary.columns.meetings')}</th>
                <th scope="col" className="w-[90px] px-4">{t('glossary.columns.uses')}</th>
                <th scope="col" className="w-[140px] px-4">{t('glossary.columns.status')}</th>
                <th scope="col" className="w-16 px-4">
                  <span className="sr-only">{t('glossary.columns.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.id} className="h-[60px] border-b border-border last:border-b-0">
                  <th scope="row" className="px-4 font-mono text-[13px] font-medium text-text">
                    {g.term}
                  </th>
                  <td className="px-4 py-2 text-body text-text">
                    {g.definition || <span className="text-text-muted">{t('review.noDefinition')}</span>}
                  </td>
                  <td className="px-4 py-2 text-small text-text-muted">
                    <Meetings meetings={g.meetings} />
                  </td>
                  <td className="px-4 font-mono text-caption font-normal text-text">{g.uses}</td>
                  <td className="px-4">
                    <Badge variant={g.status === 'confirmed' ? 'success' : 'ai'}>
                      {g.status === 'to_confirm' && <Sparkles aria-hidden />}
                      {t(`review.glossaryStatus.${g.status}`)}
                    </Badge>
                  </td>
                  <td className="px-4">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-text-muted"
                      onClick={() => setDialog({ row: g })}
                      aria-label={t(g.status === 'to_confirm' ? 'glossary.reviewLabel' : 'glossary.editLabel', { term: g.term })}
                    >
                      <Pencil aria-hidden />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {preview && <Preview term={preview.term} definition={preview.definition} example={preview.example!} />}
      {dialog && <TermDialog row={dialog.row} onClose={() => setDialog(null)} />}
    </div>
  )
}

/** Une ou deux réunions : leurs titres (liens vers la relecture). Plus : seulement le nombre. */
function Meetings({ meetings }: { meetings: GlossaryRow['meetings'] }) {
  const { t } = useTranslation()
  if (meetings.length === 0) return <>—</>
  if (meetings.length > MAX_TITLES)
    return <span title={meetings.map((m) => m.title).join('\n')}>{t('glossary.meetings', { count: meetings.length })}</span>
  return (
    <>
      {meetings.map((m, i) => (
        <span key={m.id}>
          {i > 0 && ' · '}
          <Link to={`/meetings/${m.id}`} className="hover:text-text hover:underline">
            {m.title}
          </Link>
        </span>
      ))}
    </>
  )
}

/** Aperçu du Figma : une vraie phrase d'un bloc, avec l'infobulle telle qu'on la voit au survol. */
function Preview({ term, definition, example }: { term: string; definition: string; example: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex w-fit max-w-full flex-wrap items-center gap-2.5 rounded-card border border-border bg-surface px-4 py-3">
      <span className="text-caption text-text-muted">{t('glossary.preview')}</span>
      <p className="text-body text-text">
        {t('glossary.quoteStart')}
        {splitAbbreviations(example, [term]).map((part, i) =>
          i % 2 === 0 ? (
            part
          ) : (
            <span key={i} className="underline underline-offset-2">
              {part}
            </span>
          ),
        )}
        {t('glossary.quoteEnd')}
      </p>
      <TooltipBox>
        <AbbreviationMeaning term={term} definition={definition} />
      </TooltipBox>
    </div>
  )
}

function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <BookA className="size-8 text-text-placeholder" aria-hidden />
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
