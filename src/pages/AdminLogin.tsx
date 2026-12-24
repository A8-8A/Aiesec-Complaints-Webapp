import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { useApp } from '../AppContext'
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
    <form onSubmit={submit} className="card mx-auto grid max-w-sm gap-4 p-6">
      <h1 className="text-xl font-semibold">Admin sign in</h1>
      <label className="grid gap-1.5 font-medium">Email
        <input name="email" type="email" required autoComplete="username" className="field font-normal" /></label>
      <label className="grid gap-1.5 font-medium">Password
        <input name="password" type="password" required autoComplete="current-password" className="field font-normal" /></label>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}
