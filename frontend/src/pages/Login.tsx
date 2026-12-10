import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, setToken } from '../api'

export default function Login() {
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const r = await api<{ access_token: string }>('/auth/login', {
        method: 'POST', body: JSON.stringify({ email, password }),
      })
      setToken(r.access_token)
      nav('/')
    } catch (err) { setError((err as Error).message) }
  }

  return (
    <main className="narrow">
      <h1>E-Reunion</h1>
      <form onSubmit={submit} className="card stack">
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit">Sign in</button>
      </form>
    </main>
  )
}
