import type { MinuteBlock } from '@/api/types'
import { plainText } from './markdown'

/** « Decision: … » / « Décision : … » en tête du texte d'un bloc. */
const PREFIX = /^d[ée]cisions?\s*:\s*/i

/** Un bloc est une décision s'il a été marqué comme tel (écran 05) ou s'il commence par « Decision: ». */
export const isDecision = (block: MinuteBlock) => Boolean(block.decision) || PREFIX.test(plainText(block.text))

/** Texte d'un bloc sans le préfixe « Decision: », avec une majuscule. */
export function decisionText(block: MinuteBlock) {
  const raw = (block.summary ?? plainText(block.text)).replace(PREFIX, '')
  return raw.charAt(0).toUpperCase() + raw.slice(1)
}
