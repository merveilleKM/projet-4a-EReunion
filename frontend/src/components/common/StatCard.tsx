import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/** Carte de statistique (Figma › Components › Stat card) : libellé, grand chiffre, évolution. */
export function StatCard({
  label,
  value,
  delta,
  deltaTone = 'positive',
  className,
}: {
  label: string
  value: string | number
  delta?: string
  deltaTone?: 'positive' | 'negative' | 'neutral'
  className?: string
}) {
  return (
    <Card className={cn('flex flex-col gap-1.5 p-5', className)}>
      <p className="text-small text-text-muted">{label}</p>
      <p className="text-[30px] font-semibold leading-[38px] text-text">{value}</p>
      {delta && (
        <p
          className={cn(
            'text-caption',
            deltaTone === 'positive' && 'text-success',
            deltaTone === 'negative' && 'text-error',
            deltaTone === 'neutral' && 'text-text-muted',
          )}
        >
          {delta}
        </p>
      )}
    </Card>
  )
}
