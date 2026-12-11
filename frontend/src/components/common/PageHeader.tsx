import { useEffect, type ReactNode } from 'react'

/**
 * En-tête de page : titre (Heading 1), description facultative, badge de statut
 * facultatif à côté du titre, et actions à droite.
 * Met aussi à jour le titre de l'onglet du navigateur.
 */
export function PageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string
  description?: string
  badge?: ReactNode
  actions?: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} · E-Réunion`
  }, [title])

  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div>
          <h1 className="text-h1 text-text">{title}</h1>
          {description && <p className="mt-1 text-body text-text-muted">{description}</p>}
        </div>
        {badge}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
