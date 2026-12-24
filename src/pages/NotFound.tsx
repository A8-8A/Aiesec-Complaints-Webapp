import { Link } from 'react-router'

export function NotFound({ message = "This page doesn't exist." }: { message?: string }) {
  return (
    <div className="card p-8 text-center">
      <h1 className="text-xl font-semibold">{message}</h1>
      <Link to="/" className="btn btn-plain mt-4">Back to all complaints</Link>
    </div>
  )
}
