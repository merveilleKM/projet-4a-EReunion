import type { Participant } from '../types'

/** Participants fictifs. Chaque personne garde la même couleur sur tous les écrans. */
export const people = {
  alice: { id: 'p1', name: 'Alice Dupont', color: 'blue' },
  marc: { id: 'p2', name: 'Marc Lefèvre', color: 'teal' },
  sophie: { id: 'p3', name: 'Sophie Martin', color: 'orange' },
  karim: { id: 'p4', name: 'Karim Benali', color: 'violet' },
  olivier: { id: 'p5', name: 'Olivier Mogonel', color: 'pink' },
  julie: { id: 'p6', name: 'Julie Roux', color: 'green' },
  thomas: { id: 'p7', name: 'Thomas Petit', color: 'sky' },
  nadia: { id: 'p8', name: 'Nadia Haddad', color: 'slate' },
  lucas: { id: 'p9', name: 'Lucas Moreau', color: 'blue' },
} satisfies Record<string, Participant>
