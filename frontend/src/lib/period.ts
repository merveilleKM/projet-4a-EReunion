/** Périodes des filtres « Période » (écrans 02 Réunions et 09 Recherche), en mois. */
export const PERIODS = { all: null, '1m': 1, '3m': 3, '6m': 6, '12m': 12 } as const
export type Period = keyof typeof PERIODS
export const PERIOD_KEYS = Object.keys(PERIODS) as Period[]

/** Date de début de la période choisie (ex. il y a 3 mois), ou null pour « toutes les dates ». */
export function periodStart(period: Period): Date | null {
  const months = PERIODS[period]
  if (!months) return null
  const d = new Date()
  d.setMonth(d.getMonth() - months)
  return d
}
