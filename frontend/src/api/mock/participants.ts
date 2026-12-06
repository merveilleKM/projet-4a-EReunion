import type { Participant } from '../types'

/** Participants fictifs. Chaque personne garde la même couleur sur tous les écrans. */
export const people = {
  alice: { id: 'p1', name: 'Alice Dupont', color: 'blue', jobTitle: 'Product manager' },
  marc: { id: 'p2', name: 'Marc Lefèvre', color: 'teal', jobTitle: 'Finance director' },
  sophie: { id: 'p3', name: 'Sophie Martin', color: 'orange', jobTitle: 'Head of marketing' },
  karim: { id: 'p4', name: 'Karim Benali', color: 'violet', jobTitle: 'Sales lead' },
  olivier: { id: 'p5', name: 'Olivier Mogonel', color: 'pink', jobTitle: 'Project coordinator' },
  julie: { id: 'p6', name: 'Julie Roux', color: 'green', jobTitle: 'UX designer' },
  thomas: { id: 'p7', name: 'Thomas Petit', color: 'sky', jobTitle: 'Lead developer' },
  nadia: { id: 'p8', name: 'Nadia Haddad', color: 'slate', jobTitle: 'HR manager' },
  lucas: { id: 'p9', name: 'Lucas Moreau', color: 'blue', jobTitle: 'QA engineer' },
} satisfies Record<string, Participant>
