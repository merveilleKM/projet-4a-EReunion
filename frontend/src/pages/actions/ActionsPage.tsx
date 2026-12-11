import { Check, ChevronDown, Download, ExternalLink, Flag, ListChecks, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { ACTION_STATUSES, daysLate, type ActionRow, type DecisionRow } from '@/api/actions'
import { useActionsOverview, useSaveAction } from '@/api/hooks/useActions'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import { PageHeader } from '@/components/common/PageHeader'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { decisionText } from '@/lib/decisions'
import { download } from '@/lib/download'
import { formatClock, formatDate, formatShortDate } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ActionDialog, type ActionDialogTarget } from './ActionDialog'

const FILTERS = ['all', 'todo', 'in_progress', 'overdue', 'done'] as const
type Filter = (typeof FILTERS)[number]
const ALL = 'all'
/** Décisions affichées avant « Voir tout ». */
const DECISIONS_PREVIEW = 2

/** « En retard » s'ajoute à l'état : une action en retard compte aussi dans « À faire » ou « En cours ». */
const matches = (row: ActionRow, filter: Filter) =>
  filter === 'all' || (filter === 'overdue' ? row.overdue : row.status === filter)

/**
 * 11 · Actions & decisions — route /actions (UC6, US6).
 * Toutes les actions décidées en réunion, avec un responsable et une échéance,
 * et le journal des dernières décisions validées (dont on peut tirer une action).
 */
export default function ActionsPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const overview = useActionsOverview()
  const knownParticipants = useKnownParticipants()
  const [dialog, setDialog] = useState<ActionDialogTarget | null>(null)

  const filter = FILTERS.find((f) => f === params.get('status')) ?? 'all'
  const owner = params.get('owner') ?? ALL
  const meetingId = params.get('meeting') ?? ALL

  const setParam = (key: string, value: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === ALL) next.delete(key)
      else next.set(key, value)
      return next
    })

  const rows = (overview.data?.actions ?? []).filter(
    (r) => (owner === ALL || r.owner?.participantId === owner) && (meetingId === ALL || r.meeting.id === meetingId),
  )
  const visible = rows.filter((r) => matches(r, filter))
  const count = (f: Filter) => rows.filter((r) => matches(r, f)).length

  /** Export CSV (Excel FR : séparateur « ; », BOM pour les accents) des actions affichées. */
  const exportCsv = () => {
    const cell = (v: string) => `"${v.replace(/"/g, '""')}"`
    const header = ['action', 'owner', 'meeting', 'moment', 'due', 'status'].map((k) => t(`actions.columns.${k}`))
    const lines = visible.map((r) =>
      [
        r.action.text,
        r.owner?.label ?? '',
        r.meeting.title,
        r.block ? formatClock(r.block.startSec) : '',
        r.action.due ?? '',
        r.overdue ? t('actions.status.overdue') : t(`actions.status.${r.status}`),
      ]
        .map(cell)
        .join(';'),
    )
    download('actions.csv', `﻿${[header.map(cell).join(';'), ...lines].join('\r\n')}`, 'text/csv')
    toast.success(t('actions.exported', { count: visible.length }))
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.actions.title')}
        description={t('actions.description')}
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv} disabled={visible.length === 0}>
              <Download aria-hidden />
              {t('actions.export')}
            </Button>
            <Button onClick={() => setDialog({ kind: 'new' })} disabled={!overview.data}>
              <Plus aria-hidden />
              {t('actions.new')}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t('actions.filters.status')} className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setParam('status', f)}
              className={cn(
                'inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-caption',
                filter === f
                  ? 'border-primary bg-primary-light text-primary'
                  : 'border-border bg-surface text-text-muted hover:bg-neutral-bg',
              )}
            >
              {f === 'all' ? t('actions.filters.all') : t(`actions.status.${f}`)}
              <span className="font-normal">{overview.data ? count(f) : ''}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 md:ml-auto">
          <Select value={owner} onValueChange={(v) => setParam('owner', v)}>
            <SelectTrigger className="h-8 w-[190px] text-small" aria-label={t('actions.filters.owner')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('actions.filters.everyone')}</SelectItem>
              {(knownParticipants.data ?? []).map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={meetingId} onValueChange={(v) => setParam('meeting', v)}>
            <SelectTrigger className="h-8 w-[200px] text-small" aria-label={t('actions.filters.meeting')}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('actions.filters.allMeetings')}</SelectItem>
              {(overview.data?.meetings ?? []).map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.title} · {formatShortDate(m.startsAt, i18n.language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {overview.isError ? (
        <Empty title={t('actions.loadError')}>
          <Button variant="secondary" onClick={() => void overview.refetch()}>
            {t('meetings.retry')}
          </Button>
        </Empty>
      ) : !overview.data ? (
        <div className="h-80 animate-pulse rounded-card bg-border/60" aria-busy="true" aria-label={t('actions.loading')} />
      ) : visible.length === 0 ? (
        <Empty title={t('actions.empty.title')} text={t('actions.empty.text')} />
      ) : (
        <ActionsTable rows={visible} onOpen={(row) => setDialog({ kind: 'edit', row })} />
      )}

      {overview.data && (
        <DecisionsLog
          decisions={overview.data.decisions}
          onCreateAction={(d) => setDialog({ kind: 'fromDecision', meeting: d.meeting, block: d.block })}
        />
      )}

      {dialog && overview.data && (
        <ActionDialog target={dialog} meetings={overview.data.meetings} onClose={() => setDialog(null)} />
      )}
    </div>
  )
}

/** Tableau des actions (Figma › Table). Défilement horizontal sur petit écran. */
function ActionsTable({ rows, onOpen }: { rows: ActionRow[]; onOpen: (row: ActionRow) => void }) {
  const { t, i18n } = useTranslation()
  return (
    <div className="overflow-x-auto rounded-card border border-border bg-surface">
      <table className="w-full min-w-[860px] text-left">
        <caption className="sr-only">{t('actions.caption', { count: rows.length })}</caption>
        <thead className="border-b border-border bg-background">
          <tr className="h-10 text-caption uppercase text-text-muted">
            <th scope="col" className="px-4">{t('actions.columns.action')}</th>
            <th scope="col" className="px-4">{t('actions.columns.owner')}</th>
            <th scope="col" className="px-4">{t('actions.columns.source')}</th>
            <th scope="col" className="px-4">{t('actions.columns.due')}</th>
            <th scope="col" className="px-4">{t('actions.columns.status')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { action, meeting, block, owner } = row
            const moment = block ? `${shortTitle(meeting.title)} · ${formatClock(block.startSec)}` : shortTitle(meeting.title)
            return (
              <tr key={`${meeting.id}-${action.id}`} className="h-[60px] border-b border-border last:border-b-0">
                <td className="max-w-[400px] px-4">
                  {/* Le texte ouvre la modification de l'action */}
                  <button
                    type="button"
                    onClick={() => onOpen(row)}
                    className={cn(
                      'cursor-pointer text-left text-body font-semibold hover:text-primary hover:underline',
                      row.status === 'done' ? 'text-text-muted' : 'text-text',
                    )}
                  >
                    {action.text}
                  </button>
                </td>
                <td className="px-4">
                  {owner ? <SpeakerChip name={owner.label} color={owner.color} /> : <span className="text-text-muted">—</span>}
                </td>
                <td className="px-4">
                  <Link
                    to={block ? `/meetings/${meeting.id}/blocks/${block.id}?t=${block.startSec}` : `/meetings/${meeting.id}`}
                    className="inline-flex max-w-[250px] items-center gap-1.5 text-small text-primary hover:underline"
                    title={meeting.title}
                  >
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    <span className="truncate">{moment}</span>
                  </Link>
                </td>
                <td className={cn('whitespace-nowrap px-4 text-body', row.overdue ? 'text-error' : 'text-text')}>
                  {action.due ? formatDate(action.due, i18n.language) : '—'}
                </td>
                <td className="px-4">
                  <StatusMenu row={row} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** « Weekly steering committee » → « Weekly steering » comme dans le Figma (titres longs raccourcis). */
const shortTitle = (title: string) => (title.length > 24 ? title.split(/\s+/).slice(0, 2).join(' ') : title)

/** Badge d'état cliquable : change l'état sans ouvrir la boîte de dialogue. */
function StatusMenu({ row }: { row: ActionRow }) {
  const { t } = useTranslation()
  const toast = useToast()
  const save = useSaveAction()
  const late = daysLate(row.action.due)

  const badge = row.overdue ? (
    <Badge variant="error">{t('actions.overdueBy', { count: late })}</Badge>
  ) : (
    <Badge variant={row.status === 'done' ? 'success' : row.status === 'in_progress' ? 'info' : 'neutral'}>
      {t(`actions.status.${row.status}`)}
    </Badge>
  )

  const change = (status: (typeof ACTION_STATUSES)[number]) => {
    if (!row.owner || status === row.status) return
    save.mutate(
      {
        meetingId: row.meeting.id,
        owner: { id: row.owner.id, name: row.owner.label, color: row.owner.color },
        action: { ...row.action, status },
      },
      {
        onSuccess: () => toast.success(t('actions.statusChanged', { status: t(`actions.status.${status}`) })),
        onError: () => toast.error(t('actions.dialog.error')),
      },
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex cursor-pointer items-center gap-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait"
        aria-label={t('actions.changeStatus', { action: row.action.text })}
        disabled={save.isPending}
      >
        {badge}
        <ChevronDown className="size-3.5 text-text-muted" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {ACTION_STATUSES.map((s) => (
          <DropdownMenuItem key={s} onSelect={() => change(s)}>
            <Check className={cn('size-4', s === row.status ? 'text-primary' : 'invisible')} aria-hidden />
            {t(`actions.status.${s}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Journal « Dernières décisions » : décisions validées, chacune peut donner une action. */
function DecisionsLog({ decisions, onCreateAction }: { decisions: DecisionRow[]; onCreateAction: (d: DecisionRow) => void }) {
  const { t, i18n } = useTranslation()
  const [all, setAll] = useState(false)
  const shown = all ? decisions : decisions.slice(0, DECISIONS_PREVIEW)

  return (
    <Card className="flex flex-col gap-3 p-5" role="region" aria-labelledby="decisions-title">
      <div className="flex items-center gap-2">
        <Flag className="size-[18px] text-success" aria-hidden />
        <h2 id="decisions-title" className="mr-auto text-h3 text-text">
          {t('actions.decisions.title')}
        </h2>
        {decisions.length > DECISIONS_PREVIEW && (
          <Button variant="ghost" size="sm" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? t('actions.decisions.seeLess') : t('actions.decisions.seeAll', { count: decisions.length })}
          </Button>
        )}
      </div>
      {decisions.length === 0 ? (
        <p className="text-small text-text-muted">{t('actions.decisions.none')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((d) => (
            <li
              key={`${d.meeting.id}-${d.block.id}`}
              className="flex flex-wrap items-center gap-3 rounded-lg bg-background px-3 py-2.5 sm:flex-nowrap"
            >
              <Badge variant="success">{t('actions.decisions.badge')}</Badge>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="text-body text-text">{decisionText(d.block)}</p>
                <Link
                  to={`/meetings/${d.meeting.id}?t=${d.block.startSec}`}
                  className="text-small text-text-muted hover:text-primary hover:underline"
                >
                  {d.meeting.title} · {formatShortDate(d.meeting.startsAt, i18n.language)} · {formatClock(d.block.startSec)}
                </Link>
              </div>
              <Button variant="secondary" size="sm" onClick={() => onCreateAction(d)}>
                <Plus aria-hidden />
                {t('actions.decisions.createAction')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <ListChecks className="size-8 text-text-placeholder" aria-hidden />
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
