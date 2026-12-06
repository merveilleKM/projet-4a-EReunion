import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

/** Page 404 : adresse inconnue. */
export default function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-8 text-center">
      <p className="font-mono text-caption text-text-placeholder">404</p>
      <h1 className="text-h1">{t('notFound.title')}</h1>
      <p className="text-body text-text-muted">{t('notFound.text')}</p>
      <Button asChild className="mt-2">
        <Link to="/meetings">{t('notFound.back')}</Link>
      </Button>
    </div>
  )
}
