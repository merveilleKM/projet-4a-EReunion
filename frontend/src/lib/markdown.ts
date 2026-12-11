import type { GlossaryTerm } from '@/api/types'

/**
 * Le texte d'un bloc est stocké en Markdown léger (**gras**, _italique_, listes « - », [liens](url)) :
 * c'est le format de l'export et il reste lisible tel quel.
 */

/** Texte sans les marques de mise en forme, pour les cartes et l'export texte. */
export function plainText(md: string) {
  return md
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|\s)_(.+?)_(?=$|\s|[.,;:!?])/g, '$1$2')
    .replace(/^- /gm, '• ')
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Bouton « Aa Abrév. » : écrit la définition du glossaire après la première
 * occurrence de chaque abréviation (« CAPEX » → « CAPEX (Capital expenditure) »).
 * Seul le sens court est écrit : ce qui suit « — » ou une parenthèse reste dans l'infobulle.
 * Une abréviation déjà suivie d'une parenthèse est laissée telle quelle.
 */
export function expandAbbreviations(text: string, glossary: GlossaryTerm[]) {
  let result = text
  let count = 0
  for (const { term, definition } of glossary) {
    if (!definition) continue
    // Pas de \b : il ne fonctionne pas avec les caractères comme « € »
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${escape(term)})(?![\\p{L}\\p{N}]|\\s*\\()`, 'u')
    if (re.test(result)) {
      result = result.replace(re, (_, before, found) => `${before}${found} (${definition.split(/ — | \(/)[0]})`)
      count++
    }
  }
  return { text: result, count }
}
