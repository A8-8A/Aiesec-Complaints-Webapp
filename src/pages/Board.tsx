import { useState } from 'react'
import { Link } from 'react-router'
import { useApp } from '../AppContext'
import { Badges } from '../components/Badges'
import { Timestamp } from '../components/Timestamp'
import { Votes } from '../components/Votes'
import { BOARD_LIMIT } from '../lib/api'
import { byline, TAGS, type Complaint } from '../lib/complaint'

function Card({ c }: { c: Complaint }) {
  return (
    <li>
      <Badges complaint={c} />
      <h2>
        <Link to={`/c/${c.id}`}>{c.title}</Link>
      </h2>
      <p>{byline(c)} · <Timestamp date={c.createdAt} /></p>
      <p>{c.description}</p>
      <div>
        <Votes complaint={c} />
        <Link to={`/c/${c.id}`}>
          {c.replyCount === 0 ? 'View details' : c.replyCount === 1 ? '1 official reply' : `${c.replyCount} official replies`}
        </Link>
      </div>
    </li>
  )
}

export function Board() {
  const { complaints, failed, admin } = useApp()
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('new')

  if (failed) return <p role="alert">Complaints couldn't load. Refresh the page to try again.</p>
  if (!complaints) return <p role="status">Loading complaints…</p>

  const needle = search.trim().toLowerCase()
  const shown = complaints
    .filter((c) => tag === 'all' || c.tag === tag)
    .filter((c) => status === 'all' || (status === 'hidden' ? c.hidden : c.status === status))
    .filter((c) => !needle || `${c.title} ${c.description} ${c.solution}`.toLowerCase().includes(needle))
  if (sort === 'top') shown.sort((a, b) => b.up - a.up)

  return (
    <>
      <h1>Complaints</h1>
      <p>Check if yours is already here. If it is, give it a thumbs up instead of posting it again.</p>
      <div>
        <input type="search" aria-label="Search complaints" placeholder="Search complaints" value={search}
          onChange={(e) => setSearch(e.target.value)} />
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
      {shown.length === 0 && (
        <p role="status">
          {complaints.length === 0 ? 'No complaints yet.' : 'No complaints match your search and filters.'}
        </p>
      )}
      <ul>
        {shown.map((c) => <Card key={c.id} c={c} />)}
      </ul>
      {complaints.length === BOARD_LIMIT && (
        <p>Showing the {BOARD_LIMIT} newest complaints.</p>
      )}
    </>
  )
}
