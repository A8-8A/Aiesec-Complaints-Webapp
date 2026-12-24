import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router'

/** A pop-up over the sea. Closing it always returns to the sea. */
export function Dialog({ label, scene, children }: { label: string; scene?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const close = () => void navigate('/')
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={label} onCancel={(e) => { e.preventDefault(); close() }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) close() }}>
      <div className="sheet">
        <button className="close" aria-label="Close" onClick={close}>X</button>
        {scene && <div className="scene">{scene}</div>}
        <div className="body">{children}</div>
      </div>
    </dialog>
  )
}
