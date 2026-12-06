import { ToastProvider } from '@/components/ui/toast'
import DesignSystemPage from '@/pages/DesignSystemPage'

// Provisoire : l'étape suivante remplacera ceci par le routeur (Sidebar, Topbar, routes).
export default function App() {
  return (
    <ToastProvider>
      <DesignSystemPage />
    </ToastProvider>
  )
}
