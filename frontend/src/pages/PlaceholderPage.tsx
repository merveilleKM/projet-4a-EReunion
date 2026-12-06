import { useTranslation } from 'react-i18next'
import { Outlet, useNavigate } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'

/**
 * Pages provisoires : chaque route de la matrice affiche son titre et son cas
 * d'utilisation tant que l'écran n'est pas codé. Elles seront remplacées une à une.
 * <Outlet /> affiche les modales enfants (ex. /meetings/new au-dessus de /meetings).
 */
export function PlaceholderPage({ pageKey }: { pageKey: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8">
      <PageHeader title={t(`pages.${pageKey}.title`)} />
      <Card className="flex flex-col items-start gap-2 p-6">
        <Badge variant="info">{t('common.comingSoon')}</Badge>
        <p className="text-body text-text-muted">
          {t('common.useCase')} : {t(`pages.${pageKey}.uc`)}
        </p>
      </Card>
      <Outlet />
    </div>
  )
}

/** Version modale : se ferme en revenant à la route parente ("..") */
export function PlaceholderDialog({ pageKey }: { pageKey: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  return (
    <Dialog open onOpenChange={(open) => !open && navigate('..')}>
      <DialogContent closeLabel={t('common.close')}>
        <DialogTitle>{t(`pages.${pageKey}.title`)}</DialogTitle>
        <DialogDescription className="mt-2">
          {t('common.comingSoon')} · {t('common.useCase')} : {t(`pages.${pageKey}.uc`)}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  )
}
