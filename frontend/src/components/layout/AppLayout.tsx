import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router-dom'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

/**
 * Mise en page commune à tous les écrans connectés :
 * barre latérale à gauche, barre du haut, et la page courante (<Outlet />) dessous.
 * - Grand écran (≥ 1024 px) : barre latérale fixe de 240 px, comme dans le Figma.
 * - Petit écran : barre latérale cachée, ouverte dans un tiroir par le bouton menu.
 */
export function AppLayout() {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Lien d'évitement : permet aux utilisateurs clavier de sauter la navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-field focus:bg-surface focus:px-4 focus:py-2 focus:shadow-dropdown"
      >
        {t('common.skipToContent')}
      </a>

      <Sidebar className="hidden lg:flex" />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-60 max-w-60 lg:hidden" closeLabel={t('common.close')}>
          <SheetTitle className="sr-only">{t('nav.main')}</SheetTitle>
          <Sidebar onNavigate={() => setMenuOpen(false)} className="border-r-0" />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMenu={() => setMenuOpen(true)} />
        <main id="main-content" tabIndex={-1} className="flex-1 overflow-y-auto focus:outline-none">
          {/* Marges du Figma (28 px en haut, 32 px sur les côtés), communes à tous les écrans */}
          <div className="px-4 py-7 md:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
