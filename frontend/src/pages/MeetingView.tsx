import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, fmt, getToken, type Block, type MeetingDetail } from '../api'

export default function MeetingView() {
  const { id } = useParams()
  const video = useRef<HTMLVideoElement>(null)
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const [newName, setNewName] = useState('')
  const [form, setForm] = useState<{ start: number; end: string; participant: string; theme: string; text: string } | null>(null)
  const [editing, setEditing] = useState<number | null>(null)

  const loadMeeting = useCallback(() => api<MeetingDetail>(`/meetings/${id}`).then(setMeeting).catch((e) => setError(e.message)), [id])
  const loadBlocks = useCallback(
    () => api<Block[]>(`/meetings/${id}/blocks${q ? `?q=${encodeURIComponent(q)}` : ''}`).then(setBlocks).catch((e) => setError(e.message)),
    [id, q],
  )
  useEffect(() => { loadMeeting() }, [loadMeeting])
  useEffect(() => { loadBlocks() }, [loadBlocks])

  const nameOf = (pid: number | null) => meeting?.participants.find((p) => p.id === pid)?.name ?? 'Unassigned'
  const run = async (fn: () => Promise<unknown>) => { try { setError(''); await fn() } catch (e) { setError((e as Error).message) } }

  const upload = (f: File) => run(async () => {
    const fd = new FormData(); fd.append('file', f)
    await api(`/meetings/${id}/video`, { method: 'POST', body: fd })
    await loadMeeting()
  })
  const addParticipant = (e: React.FormEvent) => { e.preventDefault(); run(async () => {
    await api(`/meetings/${id}/participants`, { method: 'POST', body: JSON.stringify({ name: newName }) })
    setNewName(''); await loadMeeting()
  }) }
  const startBlock = () => setForm({ start: Math.floor(video.current?.currentTime ?? 0), end: '', participant: '', theme: '', text: '' })
  const saveBlock = (e: React.FormEvent) => { e.preventDefault(); if (!form) return; run(async () => {
    await api(`/meetings/${id}/blocks`, { method: 'POST', body: JSON.stringify({
      start_s: form.start, end_s: form.end ? Number(form.end) : null,
      participant_id: form.participant ? Number(form.participant) : null, theme: form.theme, text: form.text,
    }) })
    setForm(null); await loadBlocks()
  }) }
  const patch = (b: Block, data: Partial<Block>) => run(async () => { await api(`/blocks/${b.id}`, { method: 'PATCH', body: JSON.stringify(data) }); await loadBlocks() })
  const remove = (b: Block) => run(async () => { await api(`/blocks/${b.id}`, { method: 'DELETE' }); await loadBlocks() })
  const seek = (s: number) => { if (video.current) { video.current.currentTime = s; video.current.play().catch(() => {}) } }

  if (!meeting) return <p>{error || 'Loading…'}</p>

  return (
    <>
      <h1>{meeting.title} <span className="muted">{meeting.date}</span></h1>
      {meeting.agenda && <p className="muted">{meeting.agenda}</p>}
      {error && <p role="alert" className="error">{error}</p>}

      <div className="cols">
        <section>
          {meeting.has_video ? (
            <video ref={video} controls src={`/api/meetings/${id}/video?token=${getToken()}`} />
          ) : (
            <div className="card stack">
              <label>Upload the meeting video (mp4, webm, mov, mkv)
                <input type="file" accept="video/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
            </div>
          )}
          {meeting.has_video && (
            <p><label className="link">Replace video <input type="file" accept="video/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label></p>
          )}

          <div className="card">
            <h2>Participants</h2>
            <ul>{meeting.participants.map((p) => (
              <li key={p.id}>{p.name} <button className="link" onClick={() => run(async () => { await api(`/meetings/${id}/participants/${p.id}`, { method: 'DELETE' }); await loadMeeting(); await loadBlocks() })}>remove</button></li>
            ))}</ul>
            <form onSubmit={addParticipant} className="row">
              <input aria-label="Participant name" placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              <button type="submit">Add</button>
            </form>
          </div>
        </section>

        <section>
          <div className="row">
            <input aria-label="Search blocks" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
            <button onClick={startBlock} disabled={!meeting.has_video}>+ Block at current time</button>
          </div>

          {form && (
            <form onSubmit={saveBlock} className="card stack">
              <p>Start: <strong>{fmt(form.start)}</strong></p>
              <label>End (seconds, optional)<input type="number" min={form.start + 1} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></label>
              <label>Speaker
                <select value={form.participant} onChange={(e) => setForm({ ...form, participant: e.target.value })}>
                  <option value="">Unassigned</option>
                  {meeting.participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label>Theme<input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} /></label>
              <label>Text<textarea rows={3} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} required /></label>
              <div className="row"><button type="submit">Save</button><button type="button" className="link" onClick={() => setForm(null)}>Cancel</button></div>
            </form>
          )}

          <ul className="list">
            {blocks.map((b) => (
              <li key={b.id} className={`card${b.validated ? ' ok' : ''}`}>
                <div className="row">
                  <button className="time" onClick={() => seek(b.start_s)} aria-label={`Jump to ${fmt(b.start_s)}`}>▶ {fmt(b.start_s)}{b.end_s ? `–${fmt(b.end_s)}` : ''}</button>
                  <strong>{nameOf(b.participant_id)}</strong>
                  {b.theme && <span className="tag">{b.theme}</span>}
                </div>
                {editing === b.id
                  ? <textarea defaultValue={b.text} rows={3} autoFocus onBlur={(e) => { setEditing(null); if (e.target.value !== b.text) patch(b, { text: e.target.value }) }} />
                  : <p onDoubleClick={() => setEditing(b.id)} title="Double-click to edit">{b.text}</p>}
                <div className="row">
                  <label><input type="checkbox" checked={b.validated} onChange={(e) => patch(b, { validated: e.target.checked })} /> Validated</label>
                  <button className="link" onClick={() => setEditing(b.id)}>edit</button>
                  <button className="link" onClick={() => remove(b)}>delete</button>
                </div>
              </li>
            ))}
            {blocks.length === 0 && <li className="muted">No blocks.</li>}
          </ul>
        </section>
      </div>
    </>
  )
}
