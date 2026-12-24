import { Link } from 'react-router'
import { Dialog } from '../components/Dialog'

export function NotFound({ message = "This page doesn't exist." }: { message?: string }) {
  return (
    <Dialog label={message}>
      <h2>{message}</h2>
      <Link to="/" className="btn">Back to the sea</Link>
    </Dialog>
  )
}
