import { Link, Outlet } from 'react-router'
import { useApp } from '../AppContext'
import { adminSignOut } from '../lib/api'

export function Layout() {
  const { admin } = useApp()
  return (
    <div>
      <header>
        <div>
          <Link to="/">AIESEC Complaints</Link>
          {admin && (
            <button onClick={() => void adminSignOut()}>
              Sign out of admin
            </button>
          )}
          <Link to="/new">New complaint</Link>
        </div>
      </header>
      <main><Outlet /></main>
      {!admin && (
        <footer>
          <Link to="/admin">Admin sign in</Link>
        </footer>
      )}
    </div>
  )
}
