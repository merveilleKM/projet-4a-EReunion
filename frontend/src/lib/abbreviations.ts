const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Découpe un texte autour des abréviations : « le CAPEX du lot » → ['le ', 'CAPEX', ' du lot'].
 * Les éléments d'indice impair sont les abréviations trouvées (mots entiers, casse exacte).
 * Pas de \b : il ne fonctionne pas avec les caractères comme « € ».
 */
export function splitAbbreviations(text: string, terms: string[]): string[] {
  if (terms.length === 0) return [text]
  // Les plus longues d'abord : « CAPEX net » passe avant « CAPEX »
  const alternatives = [...terms].sort((a, b) => b.length - a.length).map(escape).join('|')
  return text.split(new RegExp(`(?<![\\p{L}\\p{N}])(${alternatives})(?![\\p{L}\\p{N}])`, 'gu'))
}

/** Nombre de fois où l'abréviation apparaît dans le texte. */
export const countAbbreviation = (text: string, term: string) => (splitAbbreviations(text, [term]).length - 1) / 2
