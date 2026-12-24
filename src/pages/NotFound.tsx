import { Link } from 'react-router'

export function NotFound({ message = "This page doesn't exist." }: { message?: string }) {
  return (
    <div>
      <h1>{message}</h1>
      <Link to="/">Back to all complaints</Link>
    </div>
  )
}
