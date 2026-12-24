import { Link, Outlet } from 'react-router'
import { useApp } from '../AppContext'
import { adminSignOut } from '../lib/api'

export function Layout() {
  const { admin } = useApp()
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-4 px-4 py-3">
          <Link to="/" className="mr-auto text-lg font-semibold">AIESEC Complaints</Link>
          {admin && (
            <button className="min-h-11 text-sm text-muted underline" onClick={() => void adminSignOut()}>
              Sign out of admin
            </button>
          )}
          <Link to="/new" className="btn btn-primary">New complaint</Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6"><Outlet /></main>
      {!admin && (
        <footer className="mx-auto w-full max-w-3xl px-4 py-4 text-sm text-muted">
          <Link to="/admin" className="inline-block py-2 underline">Admin sign in</Link>
        </footer>
      )}
    </div>
  )
}
