import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { useApp } from '../AppContext'
import { adminSignOut, watchContacts } from '../lib/api'
import { TAGS, type Complaint, type Identity } from '../lib/complaint'
import {
  applyFilters, byFunction, dayOf, NO_FILTERS, OTHER, overTime, summary, toCsv, topicsOf, type Contacts, type Filters, type Split,
} from '../lib/insights'
import { exactTime } from '../lib/time'
import './dashboard.css'

const IDENTITY: Record<Identity, string> = { anonymous: 'Anonymous', admins: 'Known to admins', public: 'Name shown' }
const PERIODS = { all: 'All time', 7: 'Last 7 days', 30: 'Last 30 days', 90: 'Last 90 days', custom: 'Choose dates' }

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const shortDate = (d: Date, month = false) =>
  new Intl.DateTimeFormat('en-GB', month ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }).format(d)

function Select({ label, value, options, onChange }: {
  label: string; value: string; options: Record<string, string>; onChange: (value: string) => void
}) {
  return (
    <label>{label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </label>
  )
}

function Panel({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return <section className="panel" aria-label={title}><h2>{title}</h2>{note && <p className="note">{note}</p>}{children}</section>
}
const Legend = () => <p className="legend"><i className="open" />Open <i className="resolved" />Resolved</p>
const splitText = (s: Split) => `${s.open} open, ${s.resolved} resolved`

function TimeChart({ list, now }: { list: Complaint[]; now: number }) {
  const { unit, points } = overTime(list, new Date(now))
  const max = Math.max(1, ...points.map((p) => p.open + p.resolved))
  // Four dates fit under the columns, even on a phone.
  const every = Math.ceil(points.length / 4)
  return (
    <Panel title="Complaints over time" note={<>Submitted per {unit}, by current status</>}>
      <Legend />
      <div className="columns" style={{ gridTemplateColumns: `28px repeat(${points.length}, minmax(3px, 1fr))` }}>
        <span className="scale"><b>{max}</b><b>0</b></span>
        {points.map((p, i) => {
          const name = unit === 'week' ? `Week of ${shortDate(p.start)}` : shortDate(p.start, unit === 'month')
          return (
            <div key={+p.start} className={`column${i > points.length / 2 ? ' late' : ''}`} tabIndex={0} role="img" aria-label={`${name}: ${splitText(p)}`} data-tip={`${name}: ${splitText(p)}`}>
              <span className="stack-up" style={{ height: `${((p.open + p.resolved) / max) * 100}%` }}>
                {p.resolved > 0 && <i className="resolved" style={{ flexGrow: p.resolved }} />}
                {p.open > 0 && <i className="open" style={{ flexGrow: p.open }} />}
              </span>
              {i % every === 0 && <small>{shortDate(p.start, unit === 'month')}</small>}
            </div>
          )
        })}
      </div>
    </Panel>
  )
}

function Bars({ rows }: { rows: (Split & { label: string })[] }) {
  const max = Math.max(1, ...rows.map((r) => r.open + r.resolved))
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.label} tabIndex={0} data-tip={`${r.label}: ${splitText(r)}`} aria-label={`${r.label}: ${splitText(r)}`}>
          <span>{r.label}</span>
          <span className="track">
            <span className="stack" style={{ width: `${((r.open + r.resolved) / max) * 100}%` }}>
              {r.open > 0 && <i className="open" style={{ flexGrow: r.open }} />}
              {r.resolved > 0 && <i className="resolved" style={{ flexGrow: r.resolved }} />}
            </span>
            <b>{r.open + r.resolved}</b>
          </span>
        </li>
      ))}
    </ul>
  )
}

type Column = 'createdAt' | 'tag' | 'title' | 'status' | 'identity' | 'up' | 'down' | 'replyCount'
const COLUMNS: [Column, string][] = [['createdAt', 'Submitted'], ['tag', 'Function'], ['title', 'Complaint'], ['status', 'Status'],
  ['identity', 'Sent as'], ['up', 'Up'], ['down', 'Down'], ['replyCount', 'Replies']]

function Table({ list, contacts }: { list: Complaint[]; contacts: Contacts }) {
  const [sort, setSort] = useState<{ by: Column; down: boolean }>({ by: 'createdAt', down: true })
  const rows = [...list].sort((a, b) => {
    const x = a[sort.by], y = b[sort.by]
    const order = typeof x === 'string' ? x.localeCompare(String(y)) : Number(x) - Number(y)
    return sort.down ? -order : order
  })
  return (
    <div className="scroll">
      <table>
        <thead><tr>
          {COLUMNS.map(([by, label]) => (
            <th key={by} aria-sort={sort.by !== by ? undefined : sort.down ? 'descending' : 'ascending'}>
              <button onClick={() => setSort({ by, down: sort.by === by ? !sort.down : typeof list[0]?.[by] !== 'string' })}>
                {label}{sort.by === by && (sort.down ? ' ↓' : ' ↑')}
              </button>
            </th>
          ))}
        </tr></thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id}>
              <td>{exactTime(c.createdAt)}{c.happenedOn && <small>Happened {c.happenedOn}</small>}</td>
              <td>{c.tag}</td>
              <td className="wide"><a href={`/c/${c.id}`} target="_blank" rel="noreferrer">{c.title}</a><small className="clamp">{c.description}</small></td>
              <td>{c.status === 'open' ? 'Open' : 'Resolved'}{c.hidden && <small>Hidden</small>}</td>
              <td>{IDENTITY[c.identity]}{contacts[c.id] && <small>{contacts[c.id].name}<br />{contacts[c.id].email}</small>}</td>
              <td className="number">{c.up}</td><td className="number">{c.down}</td><td className="number">{c.replyCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Dashboard() {
  const { complaints, failed, ready, admin, now } = useApp()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [period, setPeriod] = useState('all')
  const [contacts, setContacts] = useState<Contacts>({})
  const [contactsFailed, setContactsFailed] = useState(false)
  const [withNames, setWithNames] = useState(false)

  useEffect(() => {
    if (admin) return watchContacts(setContacts, () => setContactsFailed(true))
  }, [admin])
  const shown = useMemo(() => applyFilters(complaints ?? [], filters, contacts), [complaints, filters, contacts])
  const topics = useMemo(() => topicsOf(shown), [shown])

  if (!ready) return <p className="dash" role="status">Loading…</p>
  if (!admin) return <Navigate to="/admin" replace />

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setFilters((f) => ({ ...f, [key]: value }))
  const pick = (key: keyof Filters) => (value: string) => setFilters((f) => ({ ...f, [key]: value }))
  function choosePeriod(value: string) {
    setPeriod(value)
    if (value === 'custom') return
    const today = new Date()
    const from = value === 'all' ? '' : dayOf(new Date(today.getFullYear(), today.getMonth(), today.getDate() - Number(value) + 1))
    setFilters((f) => ({ ...f, from, to: '' }))
  }
  function reset() {
    setFilters(NO_FILTERS)
    setPeriod('all')
  }
  function download() {
    const url = URL.createObjectURL(new Blob([toCsv(shown, withNames ? contacts : null)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `complaints-${dayOf(new Date())}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const s = summary(shown, now)
  const chosen = topics.flatMap((t) => t.keywords).find((k) => k.key === filters.keyword)?.label ?? filters.keyword
  const most = Math.max(1, ...topics.map((t) => t.count))
  const tiles: [string, ReactNode, string?][] = [
    ['Complaints', s.total],
    ['Open', s.open],
    ['Resolved', s.resolved, s.total ? `${Math.round((s.resolved / s.total) * 100)}% of these` : undefined],
    ['Waiting for a reply', s.waiting, 'open, no official reply'],
    ['Typical age of open ones', s.openDays === null ? '–' : plural(s.openDays, 'day'), 'median'],
    ['Votes', s.up + s.down, `${s.up} up, ${s.down} down`],
    ['Official replies', s.replies],
    ['Hidden', s.hidden],
  ]

  return (
    <main className="dash">
      <div className="top">
        <h1>Complaints dashboard</h1>
        <Link to="/">Back to the sea</Link>
        <button className="plain" onClick={() => void adminSignOut()}>Sign out</button>
      </div>

      <div className="filters" role="group" aria-label="Filters">
        <Select label="Period" value={period} options={PERIODS} onChange={choosePeriod} />
        {period === 'custom' && (
          <>
            <label>First day<input type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => set('from', e.target.value)} /></label>
            <label>Last day<input type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => set('to', e.target.value)} /></label>
          </>
        )}
        <Select label="Function" value={filters.tag} options={{ all: 'All', ...Object.fromEntries(TAGS.map((t) => [t, t])) }} onChange={pick('tag')} />
        <Select label="Status" value={filters.status} options={{ all: 'All', open: 'Open', resolved: 'Resolved' }} onChange={pick('status')} />
        <Select label="Official reply" value={filters.reply} options={{ all: 'All', yes: 'Has a reply', no: 'No reply yet' }} onChange={pick('reply')} />
        <Select label="Sent as" value={filters.identity} options={{ all: 'All', ...IDENTITY }} onChange={pick('identity')} />
        <Select label="Visibility" value={filters.visibility} options={{ all: 'All', public: 'Public', hidden: 'Hidden' }} onChange={pick('visibility')} />
        <label className="search">Search<input type="search" placeholder="Text, name or email" value={filters.search} onChange={(e) => set('search', e.target.value)} /></label>
      </div>
      <div className="active">
        <span role="status">{complaints ? `Showing ${s.total} of ${plural(complaints.length, 'complaint')}` : failed ? '' : 'Loading complaints…'}</span>
        {filters.topic && <button className="chip on" onClick={() => set('topic', '')}>Topic: {filters.topic} ×</button>}
        {filters.keyword && <button className="chip on" onClick={() => set('keyword', '')}>Keyword: {chosen} ×</button>}
        {(period !== 'all' || JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)) && <button className="plain" onClick={reset}>Clear filters</button>}
      </div>
      {failed && <p role="alert" className="error">Complaints couldn't load. Refresh the page to try again.</p>}
      {contactsFailed && <p role="alert" className="error">Names and emails couldn't load. Refresh the page to try again.</p>}

      <dl className="tiles">{tiles.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd>{value}</dd>{note && <small>{note}</small>}</div>)}</dl>

      {s.total === 0 ? complaints && <p className="panel">{complaints.length ? 'No complaints match these filters.' : 'No complaints yet. Numbers appear here with the first one.'}</p> : (
        <>
          <div className="pair">
            <TimeChart list={shown} now={now} />
            <div>
              <Panel title="By function"><Legend /><Bars rows={byFunction(shown)} /></Panel>
              <Panel title="By how they were sent"><Legend />
                <Bars rows={(Object.keys(IDENTITY) as Identity[]).map((id) => {
                  const those = shown.filter((c) => c.identity === id)
                  const resolved = those.filter((c) => c.status === 'resolved').length
                  return { label: IDENTITY[id], resolved, open: those.length - resolved }
                })} />
              </Panel>
            </div>
          </div>

          <Panel title="Keywords by topic" note="The number is how many complaints use the word. Choose a topic or word to filter everything by it.">
            <ul className="topics">
              {topics.map((t) => (
                <li key={t.name}>
                  {t.name === OTHER ? <span className="topic">{OTHER}<small>used in two complaints or more</small></span> : (
                    <button className="topic" aria-pressed={filters.topic === t.name} onClick={() => set('topic', filters.topic === t.name ? '' : t.name)}>
                      <span>{t.name}</span>
                      <span className="track"><span className="stack" style={{ width: `${(t.count / most) * 100}%` }}><i className="open" /></span><b>{t.count}</b></span>
                    </button>
                  )}
                  <span className="chips">
                    {t.keywords.map((k) => (
                      <button key={k.key} className={filters.keyword === k.key ? 'chip on' : 'chip'} aria-pressed={filters.keyword === k.key}
                        title={k.forms.length > 1 ? `Includes ${k.forms.join(', ')}` : undefined}
                        onClick={() => set('keyword', filters.keyword === k.key ? '' : k.key)}>{k.label} <b>{k.count}</b></button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="All complaints">
            <div className="active">
              <button className="action" onClick={download}>Download for Excel (CSV)</button>
              <label className="check"><input type="checkbox" checked={withNames} onChange={(e) => setWithNames(e.target.checked)} />Include names and emails</label>
            </div>
            <Table list={shown} contacts={contacts} />
          </Panel>
        </>
      )}
    </main>
  )
}
