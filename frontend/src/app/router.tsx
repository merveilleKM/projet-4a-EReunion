import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import DesignSystemPage from '@/pages/DesignSystemPage'
import LoginPage from '@/pages/LoginPage'
import MeetingsPage from '@/pages/meetings/MeetingsPage'
import NewMeetingDialog from '@/pages/meetings/NewMeetingDialog'
import ReadyToRecordPage from '@/pages/meetings/ready/ReadyToRecordPage'
import NotFoundPage from '@/pages/NotFoundPage'
import { PlaceholderDialog, PlaceholderPage } from '@/pages/PlaceholderPage'
import { RequireAuth, RequireRole } from './guards'

/**
 * Routes de l'application, reprises de la matrice pages ↔ cas d'utilisation.
 * Les modales (03, 16) et le tiroir (08) sont des routes ENFANTS : elles s'affichent
 * par-dessus leur page parente, ont leur propre URL et se ferment avec "retour".
 * Les PlaceholderPage seront remplacées par les vrais écrans, un par un.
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
          { path: 'meetings/:id/live', element: <PlaceholderPage pageKey="live" /> }, // 05
          { path: 'meetings/:id/finalizing', element: <PlaceholderPage pageKey="finalizing" /> }, // 06
          {
            path: 'meetings/:id', // 07
            element: <PlaceholderPage pageKey="review" />,
            children: [
              { path: 'blocks/:blockId', element: <PlaceholderDialog pageKey="editBlock" /> }, // 08
              { path: 'speakers/:speakerId', element: <PlaceholderDialog pageKey="assignSpeaker" /> }, // 16
            ],
          },
          { path: 'search', element: <PlaceholderPage pageKey="search" /> }, // 09
          { path: 'actions', element: <PlaceholderPage pageKey="actions" /> }, // 11
          { path: 'settings', element: <PlaceholderPage pageKey="settings" /> }, // 15
          {
            // Écrans réservés à l'administrateur (acteur « Admin » dans la matrice)
            element: <RequireRole role="admin" />,
            children: [
              { path: 'syntheses', element: <PlaceholderPage pageKey="syntheses" /> }, // 10
              { path: 'dashboard', element: <PlaceholderPage pageKey="dashboard" /> }, // 12
              { path: 'admin/users', element: <PlaceholderPage pageKey="users" /> }, // 13
              { path: 'admin/glossary', element: <PlaceholderPage pageKey="glossary" /> }, // 14
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
