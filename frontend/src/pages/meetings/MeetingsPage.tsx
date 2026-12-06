import {
  ExternalLink,
  LayoutGrid,
  List,
  MoreHorizontal,
  Plus,
  Radio,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { useDeleteMeeting, useMeetings } from '@/api/hooks/useMeetings'
import type { Meeting, MeetingSource, MeetingStatus } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { Pagination } from '@/components/common/Pagination'
import { meetingHref } from '@/components/meeting/meeting-links'
import { MeetingStatusBadge } from '@/components/meeting/MeetingStatusBadge'
import { ParticipantAvatars } from '@/components/meeting/ParticipantAvatars'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { formatClock, formatDate, formatDuration, formatTime } from '@/lib/format'
import { useElapsed } from '@/lib/useElapsed'
import { cn } from '@/lib/utils'

/**
 * 02 · Meetings — route /meetings (UC1 : enregistrer ou importer une réunion).
 * Liste paginée des réunions avec bandeau « en direct », filtres et deux vues (liste / grille).
 * Les filtres sont stockés dans l'URL : un lien filtré peut être partagé.
 */

const PAGE_SIZE = 7
const STATUSES: MeetingStatus[] = ['recording', 'scheduled', 'finalizing', 'to_review', 'validated', 'failed']
const PERIODS = { all: null, '1m': 1, '3m': 3, '6m': 6, '12m': 12 } as const
type Period = keyof typeof PERIODS

/** Date de début de la période choisie (ex. il y a 3 mois), ou null pour « toutes les dates ». */
function periodStart(period: Period): Date | null {
  const months = PERIODS[period]
  if (!months) return null
  const d = new Date()
  d.setMonth(d.getMonth() - months)
  return d
}

/** Durée : chronomètre qui avance pour la réunion en cours, sinon durée finale ou « — ». */
function DurationCell({ meeting }: { meeting: Meeting }) {
  const elapsed = useElapsed(meeting.status === 'recording' ? meeting.startsAt : undefined)
  const text =
    meeting.status === 'recording'
      ? formatClock(elapsed)
      : meeting.durationSec != null
        ? formatDuration(meeting.durationSec)
        : '—'
  return <span className="font-mono text-caption font-normal text-text">{text}</span>
}

function SourceCell({ source }: { source: MeetingSource }) {
  const { t } = useTranslation()
  const Icon = source === 'live' ? Radio : Upload
  return (
    <span className="inline-flex items-center gap-2 text-small text-text-muted">
      <Icon className="size-4 shrink-0" aria-hidden />
      {t(`meetings.source.${source}`)}
    </span>
  )
}

/** Menu « … » d'une ligne : ouvrir ou supprimer. */
function RowMenu({ meeting, onDelete }: { meeting: Meeting; onDelete: (m: Meeting) => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('meetings.actionsFor', { title: meeting.title })}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex size-8 cursor-pointer items-center justify-center rounded-field text-text hover:bg-neutral-bg"
      >
        <MoreHorizontal className="size-[18px]" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => navigate(meetingHref(meeting))}>
          <ExternalLink aria-hidden />
          {t('meetings.open')}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => onDelete(meeting)}
          disabled={meeting.status === 'recording'}
          className="text-error data-[highlighted]:bg-error-bg"
        >
          <Trash2 aria-hidden />
          {t('meetings.delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Bandeau rouge « LIVE » : une réunion est en cours d'enregistrement. */
function LiveBanner({ meeting }: { meeting: Meeting }) {
  const { t } = useTranslation()
  const elapsed = useElapsed(meeting.startsAt)
  return (
    <section
      aria-label={t('meetings.live.label')}
      className="flex flex-wrap items-center gap-4 rounded-card border border-live/35 bg-error-bg px-5 py-3.5"
    >
      <Badge variant="live">
        <span className="size-1.5 animate-pulse rounded-full bg-surface" aria-hidden />
        LIVE
      </Badge>
      <div className="min-w-0 flex-1">
        <p className="text-body font-semibold text-text">
          {t('meetings.live.title', { title: meeting.title })}
        </p>
        <p className="text-small text-text-muted">
          <span className="font-mono">{formatClock(elapsed)}</span>
          {' · '}
          {t('meetings.live.details', {
            speakers: meeting.participants.length,
            blocks: meeting.blocksDrafted ?? 0,
            by: meeting.startedBy,
          })}
        </p>
      </div>
      <Button asChild>
        <Link to={`/meetings/${meeting.id}/live`}>
          <Radio aria-hidden />
          {t('meetings.live.open')}
        </Link>
      </Button>
    </section>
  )
}

export default function MeetingsPage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const { data: meetings = [], isPending, isError, refetch } = useMeetings()
  const deleteMutation = useDeleteMeeting()
  const [toDelete, setToDelete] = useState<Meeting | null>(null)

  // Lecture des filtres depuis l'URL (valeurs par défaut si absents)
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'all'
  const period = (params.get('period') ?? 'all') as Period
  const source = params.get('source') ?? 'all'
  const view = params.get('view') === 'grid' ? 'grid' : 'list'
  const page = Math.max(1, Number(params.get('page')) || 1)

  /** Modifie un filtre dans l'URL ; tout changement de filtre ramène à la page 1. */
  const setParam = (key: string, value: string, defaultValue: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === defaultValue) next.delete(key)
        else next.set(key, value)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: key === 'q' }, // pas une entrée d'historique par lettre tapée
    )
  }

  // Filtrage côté navigateur (avec le backend, ces filtres partiront en paramètres de l'API)
  const filtered = useMemo(() => {
    const text = q.trim().toLowerCase()
    const since = periodStart(period)
    return meetings.filter(
      (m) =>
        (!text ||
          m.title.toLowerCase().includes(text) ||
          m.participants.some((p) => p.name.toLowerCase().includes(text))) &&
        (status === 'all' || m.status === status) &&
        (source === 'all' || m.source === source) &&
        (!since || new Date(m.startsAt) >= since),
    )
  }, [meetings, q, status, source, period])

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount)
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const live = meetings.find((m) => m.status === 'recording')

  const confirmDelete = () => {
    if (!toDelete) return
    deleteMutation.mutate(toDelete.id, {
      onSuccess: () => toast.success(t('meetings.deleted')),
      onError: () => toast.error(t('meetings.deleteFailed')),
      onSettled: () => setToDelete(null),
    })
  }

  const lang = i18n.language

  return (
    <div className="flex flex-col gap-6 px-4 py-7 md:px-8">
      <PageHeader
        title={t('pages.meetings.title')}
        description={t('pages.meetings.description')}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link to="new?mode=import">
                <Upload aria-hidden />
                {t('meetings.import')}
              </Link>
            </Button>
            <Button asChild>
              <Link to="new">
                <Plus aria-hidden />
                {t('meetings.new')}
              </Link>
            </Button>
          </>
        }
      />

      {live && <LiveBanner meeting={live} />}

      {/* Filtres */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-8 w-full items-center gap-2 rounded-field border border-border-strong bg-surface px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary sm:w-[280px]">
          <Search className="size-3.5 shrink-0 text-text-placeholder" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setParam('q', e.target.value, '')}
            placeholder={t('meetings.filters.text')}
            aria-label={t('meetings.filters.text')}
            className="min-w-0 flex-1 bg-transparent text-small text-text outline-none placeholder:text-text-placeholder"
          />
        </div>

        <Select value={status} onValueChange={(v) => setParam('status', v, 'all')}>
          <SelectTrigger className="h-8 w-40 text-small" aria-label={t('meetings.filters.status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('meetings.filters.allStatuses')}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`meetings.statusName.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={period} onValueChange={(v) => setParam('period', v, 'all')}>
          <SelectTrigger className="h-8 w-40 text-small" aria-label={t('meetings.filters.period')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(PERIODS).map((p) => (
              <SelectItem key={p} value={p}>
                {t(`meetings.filters.periods.${p}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={source} onValueChange={(v) => setParam('source', v, 'all')}>
          <SelectTrigger className="h-8 w-[170px] text-small" aria-label={t('meetings.filters.source')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('meetings.filters.allSources')}</SelectItem>
            <SelectItem value="live">{t('meetings.source.live')}</SelectItem>
            <SelectItem value="import">{t('meetings.source.import')}</SelectItem>
          </SelectContent>
        </Select>

        {/* Bascule liste / grille (la vue liste devient des cartes sur mobile) */}
        <div role="group" aria-label={t('meetings.view.label')} className="ml-auto hidden overflow-hidden rounded-field border border-border-strong md:flex">
          {(['list', 'grid'] as const).map((v) => {
            const Icon = v === 'list' ? List : LayoutGrid
            return (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                aria-label={t(`meetings.view.${v}`)}
                onClick={() => setParam('view', v, 'list')}
                className={cn(
                  'flex h-8 w-9 cursor-pointer items-center justify-center',
                  view === v ? 'bg-primary-light text-primary' : 'bg-surface text-text-muted hover:bg-neutral-bg',
                )}
              >
                <Icon className="size-4" aria-hidden />
              </button>
            )
          })}
        </div>
      </div>

      {/* Contenu : chargement, erreur, vide, ou liste */}
      {isPending ? (
        <Card className="flex flex-col" aria-busy="true" aria-label={t('meetings.loading')}>
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex h-16 items-center gap-6 border-b border-border px-4 last:border-b-0">
              <div className="h-4 w-1/3 animate-pulse rounded bg-neutral-bg" />
              <div className="h-4 w-24 animate-pulse rounded bg-neutral-bg" />
              <div className="h-4 w-16 animate-pulse rounded bg-neutral-bg" />
            </div>
          ))}
        </Card>
      ) : isError ? (
        <Card role="alert" className="flex flex-col items-start gap-3 p-6">
          <p className="text-body text-error">{t('meetings.loadError')}</p>
          <Button variant="secondary" size="sm" onClick={() => void refetch()}>
            {t('meetings.retry')}
          </Button>
        </Card>
      ) : filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <p className="text-h3 text-text">{t('meetings.empty.title')}</p>
          <p className="text-body text-text-muted">{t('meetings.empty.text')}</p>
          <Button variant="secondary" size="sm" className="mt-2" onClick={() => setParams({})}>
            {t('meetings.empty.reset')}
          </Button>
        </Card>
      ) : (
        <>
          {/* Vue liste : tableau (écrans moyens et grands) */}
          {view === 'list' && (
            <Card className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <caption className="sr-only">{t('pages.meetings.title')}</caption>
                <thead className="bg-background">
                  <tr className="h-10 border-b border-border text-caption uppercase text-text-muted">
                    <th scope="col" className="px-4 font-semibold">{t('meetings.columns.meeting')}</th>
                    <th scope="col" className="w-[140px] font-semibold">{t('meetings.columns.date')}</th>
                    <th scope="col" className="w-[100px] font-semibold">{t('meetings.columns.duration')}</th>
                    <th scope="col" className="w-[150px] font-semibold">{t('meetings.columns.participants')}</th>
                    <th scope="col" className="w-[150px] font-semibold">{t('meetings.columns.source')}</th>
                    <th scope="col" className="w-[190px] font-semibold">{t('meetings.columns.status')}</th>
                    <th scope="col" className="w-14"><span className="sr-only">{t('meetings.columns.actions')}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => navigate(meetingHref(m))}
                      className="h-16 cursor-pointer border-b border-border bg-surface transition-colors last:border-b-0 hover:bg-background"
                    >
                      <td className="px-4">
                        {/* Le lien rend la ligne accessible au clavier (Tab + Entrée) */}
                        <Link
                          to={meetingHref(m)}
                          onClick={(e) => e.stopPropagation()}
                          className="text-body font-semibold text-text hover:text-primary"
                        >
                          {m.title}
                        </Link>
                        <p className="text-small text-text-muted">
                          {t('meetings.agenda', { count: m.agendaCount })}
                        </p>
                      </td>
                      <td>
                        <p className="text-body font-semibold text-text">{formatDate(m.startsAt, lang)}</p>
                        <p className="text-small text-text-muted">{formatTime(m.startsAt, lang)}</p>
                      </td>
                      <td><DurationCell meeting={m} /></td>
                      <td><ParticipantAvatars participants={m.participants} /></td>
                      <td><SourceCell source={m.source} /></td>
                      <td><MeetingStatusBadge meeting={m} /></td>
                      <td><RowMenu meeting={m} onDelete={setToDelete} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {/* Vue grille (et vue liste sur mobile) : une carte par réunion */}
          <ul
            className={cn(
              'grid gap-4 sm:grid-cols-2 xl:grid-cols-3',
              view === 'list' && 'md:hidden',
            )}
          >
            {pageItems.map((m) => (
              <li key={m.id}>
                <Card className="relative flex h-full flex-col gap-3 p-4 transition-shadow hover:shadow-dropdown">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {/* Lien « étiré » sur toute la carte */}
                      <Link
                        to={meetingHref(m)}
                        className="text-body font-semibold text-text after:absolute after:inset-0 after:content-[''] hover:text-primary"
                      >
                        {m.title}
                      </Link>
                      <p className="text-small text-text-muted">
                        {formatDate(m.startsAt, lang)} · {formatTime(m.startsAt, lang)} ·{' '}
                        {t('meetings.agenda', { count: m.agendaCount })}
                      </p>
                    </div>
                    <RowMenu meeting={m} onDelete={setToDelete} />
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <MeetingStatusBadge meeting={m} />
                    <DurationCell meeting={m} />
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <ParticipantAvatars participants={m.participants} />
                    <SourceCell source={m.source} />
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-small text-text-muted" aria-live="polite">
              {t('meetings.showing', {
                from: (currentPage - 1) * PAGE_SIZE + 1,
                to: (currentPage - 1) * PAGE_SIZE + pageItems.length,
                count: filtered.length,
              })}
            </p>
            <Pagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={(n) => setParam('page', String(n), '1')}
            />
          </div>
        </>
      )}

      {/* Confirmation avant suppression (action irréversible) */}
      <Dialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <DialogContent closeLabel={t('common.close')}>
          <DialogHeader>
            <DialogTitle>{t('meetings.deleteDialog.title')}</DialogTitle>
            <DialogDescription>
              {t('meetings.deleteDialog.text', { title: toDelete?.title })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setToDelete(null)}>
              {t('meetings.deleteDialog.cancel')}
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deleteMutation.isPending}>
              <Trash2 aria-hidden />
              {t('meetings.deleteDialog.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modale « Nouvelle réunion » (/meetings/new) affichée par-dessus la liste */}
      <Outlet />
    </div>
  )
}
