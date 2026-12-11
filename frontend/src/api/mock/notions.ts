/**
 * Simulation de la recherche « par le sens » (écran 09, mode « Mot-clé + notion ») :
 * avec le backend, ce sera une recherche sémantique (embeddings). Ici, des groupes
 * d'expressions qui parlent de la même idée, en anglais et en français.
 * - notions : expressions proposées dans « Notions proches » (et cherchées dans les textes)
 * - terms : autres façons de dire la même chose, cherchées mais pas proposées
 */
export interface NotionGroup {
  notions: string[]
  terms: string[]
}

export const notionGroups: NotionGroup[] = [
  {
    notions: ['delivery date', 'late shipment', 'batch 2', 'penalty clause', 'supply risk'],
    terms: ['supplier delay', 'supplier', 'provider', 'delay', 'later than planned', 'cannot ship on time', 'shipping', 'fournisseur', 'retard', 'livraison', 'délai'],
  },
  {
    notions: ['TV campaign budget', 'spending', 'deposit', 'travel costs', 'CAPEX'],
    terms: ['budget', 'cost', 'costs', 'k€', 'unit price', 'over budget', 'dépenses', 'coût', 'acompte'],
  },
  {
    notions: ['recruitment', 'hiring plan', 'job requests', 'staffing'],
    terms: ['hiring', 'extra people', 'community manager', 'designer', 'recrutement', 'embauche', 'effectifs'],
  },
  {
    notions: ['TV spot', 'social media', 'influencer partnerships', 'landing page'],
    terms: ['campaign', 'campaigns', 'advertising', 'agency brief', 'campagne', 'publicité', 'réseaux sociaux'],
  },
  {
    notions: ['launch date', 'press kit', 'onboarding tutorial'],
    terms: ['launch', 'release', 'lancement', 'sortie'],
  },
]
