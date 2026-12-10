import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Meeting } from '../api'

export default function Meetings() {
  const [list, setList] = useState<Meeting[]>([])
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [agenda, setAgenda] = useState('')
  const [error, setError] = useState('')

  const load = () => api<Meeting[]>('/meetings').then(setList).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])

  async function create(e: React.FormEvent) {
    e.preventDefault()
    try {
      await api('/meetings', { method: 'POST', body: JSON.stringify({ title, date, agenda }) })
      setTitle(''); setAgenda(''); setError('')
      load()
    } catch (err) { setError((err as Error).message) }
  }

  return (
    <>
      <h1>Meetings</h1>
      <form onSubmit={create} className="card stack">
        <h2>New meeting</h2>
        <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
        <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <label>Agenda<textarea value={agenda} onChange={(e) => setAgenda(e.target.value)} rows={2} /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit">Create</button>
      </form>
      <ul className="list">
        {list.map((m) => (
          <li key={m.id} className="card">
            <Link to={`/meetings/${m.id}`}><strong>{m.title}</strong></Link>
            <span className="muted"> — {m.date} {m.has_video ? '· video ✓' : '· no video yet'}</span>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No meetings yet.</li>}
      </ul>
    </>
  )
}
