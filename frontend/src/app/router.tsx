import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import DesignSystemPage from '@/pages/DesignSystemPage'
import LoginPage from '@/pages/LoginPage'
import MeetingsPage from '@/pages/meetings/MeetingsPage'
import NewMeetingDialog from '@/pages/meetings/NewMeetingDialog'
import FinalizingPage from '@/pages/meetings/FinalizingPage'
import LiveMeetingPage from '@/pages/meetings/live/LiveMeetingPage'
import ReadyToRecordPage from '@/pages/meetings/ready/ReadyToRecordPage'
import ReviewPage from '@/pages/meetings/review/ReviewPage'
import AssignSpeakerDialog from '@/pages/meetings/review/AssignSpeakerDialog'
import EditBlockDrawer from '@/pages/meetings/review/EditBlockDrawer'
import NotFoundPage from '@/pages/NotFoundPage'
import SearchPage from '@/pages/search/SearchPage'
import SynthesesPage from '@/pages/syntheses/SynthesesPage'
import ActionsPage from '@/pages/actions/ActionsPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import GlossaryPage from '@/pages/admin/glossary/GlossaryPage'
import UsersPage from '@/pages/admin/users/UsersPage'
import SettingsPage from '@/pages/settings/SettingsPage'
import { RequireAuth, RequireRole } from './guards'

/**
 * Routes de l'application, reprises de la matrice pages ↔ cas d'utilisation.
 * Les modales (03, 16) et le tiroir (08) sont des routes ENFANTS : elles s'affichent
 * par-dessus leur page parente, ont leur propre URL et se ferment avec "retour".
 */
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> }, // 01
  { path: '/design-system', element: <DesignSystemPage /> }, // vitrine (développement)
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/meetings" replace /> },
          {
            path: 'meetings', // 02
            element: <MeetingsPage />,
            children: [{ path: 'new', element: <NewMeetingDialog /> }], // 03
          },
          { path: 'meetings/:id/ready', element: <ReadyToRecordPage /> }, // 04
          { path: 'meetings/:id/live', element: <LiveMeetingPage /> }, // 05
          { path: 'meetings/:id/finalizing', element: <FinalizingPage /> }, // 06
          {
            path: 'meetings/:id', // 07
            element: <ReviewPage />,
            children: [
              { path: 'blocks/:blockId', element: <EditBlockDrawer /> }, // 08
              { path: 'speakers/:speakerId', element: <AssignSpeakerDialog /> }, // 16
            ],
          },
          { path: 'search', element: <SearchPage /> }, // 09
          { path: 'actions', element: <ActionsPage /> }, // 11
          { path: 'settings', element: <SettingsPage /> }, // 15
          {
            // Écrans réservés à l'administrateur (acteur « Admin » dans la matrice)
            element: <RequireRole role="admin" />,
            children: [
              { path: 'syntheses', element: <SynthesesPage /> }, // 10
              { path: 'dashboard', element: <DashboardPage /> }, // 12
              { path: 'admin/users', element: <UsersPage /> }, // 13
              { path: 'admin/glossary', element: <GlossaryPage /> }, // 14
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
