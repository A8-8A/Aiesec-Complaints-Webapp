import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useApp } from '../AppContext'
import { Dialog } from '../components/Dialog'
import { adminSignIn } from '../lib/api'

export function AdminLogin() {
  const { admin } = useApp()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (admin) return <Navigate to="/" replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await adminSignIn(String(form.get('email')), String(form.get('password')))
    } catch (err) {
      const code = (err as { code?: string }).code
      setError(
        (err as Error).message === 'not-admin' ? "This account isn't an admin."
          : code === 'auth/network-request-failed' ? "Couldn't connect. Check your internet and try again."
          : code === 'auth/too-many-requests' ? 'Too many attempts. Wait a few minutes and try again.'
          : 'Wrong email or password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog label="Admin sign in"><form onSubmit={submit} className="stack">
      <h2>Admin sign in</h2>
      <label>Email
        <input name="email" type="email" required autoComplete="username" /></label>
      <label>Password
        <input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="btn go" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form></Dialog>
  )
}
