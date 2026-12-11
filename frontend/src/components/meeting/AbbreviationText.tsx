import { useMemo } from 'react'
import { useGlossary } from '@/api/hooks/useGlossary'
import { Tooltip } from '@/components/ui/tooltip'
import { splitAbbreviations } from '@/lib/abbreviations'

/** Contenu de l'infobulle : l'abréviation puis son sens. */
export function AbbreviationMeaning({ term, definition }: { term: string; definition: string }) {
  return (
    <>
      <span className="text-caption">{term}</span>
      <span className="text-small">{definition}</span>
    </>
  )
}

/**
 * Texte d'un bloc : les abréviations du glossaire (écran 14) sont soulignées
 * et leur sens s'affiche au survol. Un terme sans définition n'est pas souligné.
 * `focusable` : à activer hors d'un bouton, pour ouvrir l'infobulle au clavier.
 */
export function AbbreviationText({ text, focusable = false }: { text: string; focusable?: boolean }) {
  const { data } = useGlossary()
  const meanings = useMemo(
    () => new Map((data ?? []).filter((g) => g.definition).map((g) => [g.term, g.definition])),
    [data],
  )
  const parts = useMemo(() => splitAbbreviations(text, [...meanings.keys()]), [text, meanings])

  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 0 ? (
          part
        ) : (
          <Tooltip key={i} content={<AbbreviationMeaning term={part} definition={meanings.get(part)!} />}>
            <span className="underline underline-offset-2" tabIndex={focusable ? 0 : undefined}>
              {part}
            </span>
          </Tooltip>
        ),
      )}
    </>
  )
}
