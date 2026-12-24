import { useState } from 'react'
import { Link } from 'react-router'
import { useApp } from '../AppContext'
import { byline, TAGS, type Complaint } from '../lib/complaint'
import { Ship, Thumb } from './Art'
import { Timestamp } from './Timestamp'

export function Row({ complaint: c, newTab }: { complaint: Complaint; newTab?: boolean }) {
  return (
    <li>
      <Link className="item" to={`/c/${c.id}`} target={newTab ? '_blank' : undefined}>
        <Ship complaint={c} />
        <span>
          <b>{c.title}</b>
          <small>
            {c.tag}, {c.status}{c.hidden && ', hidden'}, {byline(c)}, <Timestamp date={c.createdAt} />
            {c.replyCount > 0 && `, ${c.replyCount} official ${c.replyCount === 1 ? 'reply' : 'replies'}`}
          </small>
        </span>
        <span className="counts">
          <span aria-label={`${c.up} thumbs up`}><Thumb />{c.up}</span>
          <span aria-label={`${c.down} thumbs down`}><Thumb down />{c.down}</span>
        </span>
      </Link>
    </li>
  )
}

export function List({ complaints }: { complaints: Complaint[] | null }) {
  const { admin } = useApp()
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('new')
  const needle = search.trim().toLowerCase()
  const shown = (complaints ?? [])
    .filter((c) => tag === 'all' || c.tag === tag)
    .filter((c) => status === 'all' || (status === 'hidden' ? c.hidden : c.status === status))
    .filter((c) => !needle || `${c.title} ${c.description} ${c.solution}`.toLowerCase().includes(needle))
  if (sort === 'top') shown.sort((a, b) => b.up - a.up)

  return (
    <main className="list">
      <div className="tools">
        <input type="search" aria-label="Search complaints" placeholder="Search complaints" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Function" value={tag} onChange={(e) => setTag(e.target.value)}>
          <option value="all">All functions</option>
          {TAGS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">Open and resolved</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          {admin && <option value="hidden">Hidden</option>}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="new">Newest first</option>
          <option value="top">Most thumbs up</option>
        </select>
      </div>
      {complaints && shown.length === 0 && (
        <p role="status">{complaints.length ? 'No complaints match your search and filters.' : 'No complaints yet.'}</p>
      )}
      <ul>{shown.map((c) => <Row key={c.id} complaint={c} />)}</ul>
    </main>
  )
}
