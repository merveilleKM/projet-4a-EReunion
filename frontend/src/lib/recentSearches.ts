/**
 * « Recherches récentes » (écran 09), gardées dans le navigateur (localStorage).
 * Au premier passage, des exemples de la maquette servent de point de départ.
 */
const KEY = 'ereunion.recentSearches'
const MAX = 5
const EXAMPLES = ['TV campaign budget', 'CAPEX', 'recruitment January']

export function readRecentSearches(): string[] {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as string[]) : EXAMPLES
  } catch {
    return []
  }
}

/** Ajoute une recherche en tête de liste (sans doublon) et renvoie la nouvelle liste. */
export function addRecentSearch(q: string): string[] {
  const list = [q, ...readRecentSearches().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, MAX)
  saveRecentSearches(list)
  return list
}

export function saveRecentSearches(list: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Stockage indisponible (navigation privée…) : l'historique n'est simplement pas gardé
  }
}
