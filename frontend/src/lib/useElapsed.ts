import { useEffect, useState } from 'react'

/** Secondes écoulées depuis `startIso`, mises à jour chaque seconde (chronomètre en direct). */
export function useElapsed(startIso: string | undefined) {
  const compute = () => (startIso ? (Date.now() - new Date(startIso).getTime()) / 1000 : 0)
  const [elapsed, setElapsed] = useState(compute)

  useEffect(() => {
    if (!startIso) return
    const timer = window.setInterval(
      () => setElapsed((Date.now() - new Date(startIso).getTime()) / 1000),
      1000,
    )
    return () => window.clearInterval(timer)
  }, [startIso])

  return elapsed
}
