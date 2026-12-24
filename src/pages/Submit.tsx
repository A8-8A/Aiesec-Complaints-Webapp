import { useDeferredValue, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { useApp } from '../AppContext'
import { ShipDrawing } from '../components/Art'
import { Dialog } from '../components/Dialog'
import { Row } from '../components/List'
import { follow } from '../components/Piers'
import { newComplaintId, submitComplaint } from '../lib/api'
import {
  byline, cleanDraft, findSimilar, parseTag, validateDraft, type Draft, type DraftErrors, type Identity,
} from '../lib/complaint'
import { lookOf } from '../sea/look'

const EMPTY: Draft = {
  tag: '', title: '', description: '', solution: '', happenedOn: '', identity: 'public', name: '', email: '',
}
// The fields each step checks before moving on, in the order they appear.
const STEP_FIELDS: (keyof Draft)[][] = [[], ['tag', 'title', 'description', 'happenedOn'], ['name', 'email'], []]
const start = () => ({ id: newComplaintId(), draft: EMPTY })
// Survives closing the form by accident, but not leaving the site.
let unsent = start()

function localToday() {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function Field({ id, label, hint, error, children }: {
  id: string; label: string; hint?: string; error?: string; children: ReactNode
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {(error ?? hint) && <p id={`${id}-note`} className={error ? 'error' : 'meta'}>{error ?? hint}</p>}
    </div>
  )
}

export function Submit() {
  const { complaints } = useApp()
  const navigate = useNavigate()
  const [{ id, draft }, setForm] = useState(unsent)
  const [step, setStep] = useState(0)
  const [topic, setTopic] = useState('')
  const [errors, setErrors] = useState<DraftErrors>({})
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { unsent = { id, draft } }, [id, draft])
  useEffect(() => {
    if (step) heading.current?.focus()
    heading.current?.closest('dialog')?.scrollTo(0, 0)
  }, [step])

  const needle = useDeferredValue(topic).trim().toLowerCase()
  const matches = needle.length < 3 ? [] : (complaints ?? [])
    .filter((c) => `${c.title} ${c.description}`.toLowerCase().includes(needle)).slice(0, 4)
  const typed = useDeferredValue(`${draft.title} ${draft.description}`)
  const similar = useMemo(() => findSimilar(typed, complaints ?? []), [typed, complaints])

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setForm((f) => ({ ...f, draft: { ...f.draft, [key]: value } }))
    setErrors((e) => ({ ...e, [key]: undefined }))
  }
  const bind = (key: Exclude<keyof Draft, 'identity'>) => ({
    id: key,
    value: draft[key],
    'aria-invalid': !!errors[key],
    'aria-describedby': `${key}-note`,
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
  })
  const toggle = (identity: Identity) => set('identity', draft.identity === identity ? 'public' : identity)

  function next() {
    const found = validateDraft(draft, localToday())
    const wrong = STEP_FIELDS[step].filter((f) => found[f])
    setErrors(Object.fromEntries(wrong.map((f) => [f, found[f]])))
    if (wrong.length) document.getElementById(wrong[0])?.focus()
    else setStep(step + 1)
  }
  async function launch() {
    setSending(true)
    setFailed(false)
    try {
      follow(id)
      await submitComplaint(id, draft)
      unsent = start()
      await navigate('/')
    } catch {
      setFailed(true)
      setSending(false)
    }
  }

  const d = cleanDraft(draft)
  const look = lookOf({ id, tag: parseTag(d.tag) ?? 'MC', status: 'open', identity: d.identity })
  const title = (text: string) => <h2 ref={heading} tabIndex={-1}>{text}</h2>
  const back = <button type="button" className="btn" disabled={sending} onClick={() => setStep(step - 1)}>Back</button>

  return (
    <Dialog label="Launch a complaint" scene={<ShipDrawing look={look} size={step === 3 ? 2 : 0} />}>
      {step === 0 && (
        <>
          {title('Check the other ships first')}
          <p>Someone may have already sent the same complaint. Your vote makes their ship bigger, and that helps more than a second one.</p>
          <div className="field">
            <label htmlFor="topic">What is it about?</label>
            <input id="topic" type="search" placeholder="For example: meetings" autoComplete="off" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
          {matches.length > 0 && <ul>{matches.map((c) => <Row key={c.id} complaint={c} />)}</ul>}
          {needle.length > 2 && !matches.length && <p role="status">No ship matches that. Yours may be new.</p>}
          <div className="row">
            <button className="btn go" onClick={next}>I checked, mine is new</button>
            <Link to="/" className="btn">Look around the sea</Link>
          </div>
        </>
      )}
      {step === 1 && (
        <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next() }}>
          {title('What happened?')}
          <Field id="tag" label="Your function" hint="Type the committee this belongs to." error={errors.tag}>
            <input {...bind('tag')} maxLength={20} autoComplete="off" autoCapitalize="characters" />
          </Field>
          <Field id="title" label="Title" error={errors.title}>
            <input {...bind('title')} maxLength={120} autoComplete="off" />
          </Field>
          <Field id="description" label="Tell us more" hint="Everyone can read this. Describe the problem without naming individuals." error={errors.description}>
            <textarea {...bind('description')} rows={5} maxLength={4000} />
          </Field>
          {similar.length > 0 && (
            <aside aria-label="Similar complaints">
              <p><b>Is it one of these?</b></p>
              <ul>{similar.map((c) => <Row key={c.id} complaint={c} newTab />)}</ul>
            </aside>
          )}
          <Field id="happenedOn" label="Date it happened (optional)" error={errors.happenedOn}>
            <input {...bind('happenedOn')} type="date" max={localToday()} />
          </Field>
          <Field id="solution" label="How would you fix it? (optional)">
            <textarea {...bind('solution')} rows={3} maxLength={2000} />
          </Field>
          <div className="row"><button className="btn go">Next</button>{back}</div>
        </form>
      )}
      {step === 2 && (
        <form className="stack" noValidate onSubmit={(e) => { e.preventDefault(); next() }}>
          {title("Who should know it's you?")}
          {([
            ['anonymous', 'Completely anonymous', 'Nobody sees who you are, including admins. No name or email is saved. Your ship flies a white flag.'],
            ['admins', 'Only admins know me', 'Admins see your name and email. The public sees neither.'],
          ] as const).map(([value, label, hint]) => (
            <label key={value} className="tick">
              <input type="checkbox" checked={draft.identity === value} onChange={() => toggle(value)} />
              <span><b>{label}</b><small>{hint}</small></span>
            </label>
          ))}
          {draft.identity === 'public' && <p>With neither ticked, <b>your name is shown to everyone</b>. Only admins see your email.</p>}
          {draft.identity !== 'anonymous' && (
            <>
              <Field id="name" label="Name" error={errors.name}>
                <input {...bind('name')} maxLength={80} autoComplete="name" />
              </Field>
              <Field id="email" label="AIESEC email" hint="Must end with @aieseclb.org." error={errors.email}>
                <input {...bind('email')} type="email" maxLength={120} autoComplete="email" />
              </Field>
            </>
          )}
          <div className="row"><button className="btn go">Next</button>{back}</div>
        </form>
      )}
      {step === 3 && (
        <>
          {title('Your ship is ready')}
          <dl>
            <div><dt>Function</dt><dd>{parseTag(d.tag)}</dd></div>
            <div><dt>Title</dt><dd><b>{d.title}</b></dd></div>
            <div><dt>What happened</dt><dd>{d.description}</dd></div>
            {d.happenedOn && <div><dt>Date it happened</dt><dd>{d.happenedOn}</dd></div>}
            {d.solution && <div><dt>Suggested solution</dt><dd>{d.solution}</dd></div>}
            <div><dt>Everyone will see</dt><dd>{byline({ identity: d.identity, displayName: d.name })}</dd></div>
            <div><dt>Admins will also see</dt>
              <dd>{d.identity === 'anonymous' ? 'No name or email. None is saved.' : `${d.name}, ${d.email}`}</dd></div>
          </dl>
          <p className="meta">You can't edit it after launch. If you need it removed, ask an admin.</p>
          {failed && <p role="alert" className="error">Your complaint wasn't sent. Check your connection and try again.</p>}
          <div className="row">
            <button className="btn go" disabled={sending} onClick={() => void launch()}>{sending ? 'Launching…' : 'Launch'}</button>
            {back}
          </div>
        </>
      )}
    </Dialog>
  )
}
