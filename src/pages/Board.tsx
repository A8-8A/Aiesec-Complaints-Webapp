import { AnimatePresence, motion } from 'motion/react'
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
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="card p-4 sm:p-5"
    >
      <Badges complaint={c} />
      <h2 className="mt-3 text-lg font-semibold break-words">
        <Link to={`/c/${c.id}`} className="hover:underline">{c.title}</Link>
      </h2>
      <p className="text-sm break-words text-muted">{byline(c)} · <Timestamp date={c.createdAt} /></p>
      <p className="mt-2 line-clamp-3 break-words">{c.description}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Votes complaint={c} />
        <Link to={`/c/${c.id}`} className="py-2 text-sm text-brand-strong underline">
          {c.replyCount === 0 ? 'View details' : c.replyCount === 1 ? '1 official reply' : `${c.replyCount} official replies`}
        </Link>
      </div>
    </motion.li>
  )
}

export function Board() {
  const { complaints, failed, admin } = useApp()
  const [search, setSearch] = useState('')
  const [tag, setTag] = useState('all')
  const [status, setStatus] = useState('all')
  const [sort, setSort] = useState('new')

  if (failed) return <p role="alert" className="card p-8 text-center">Complaints couldn't load. Refresh the page to try again.</p>
  if (!complaints) return <p role="status" className="p-8 text-center text-muted">Loading complaints…</p>

  const needle = search.trim().toLowerCase()
  const shown = complaints
    .filter((c) => tag === 'all' || c.tag === tag)
    .filter((c) => status === 'all' || (status === 'hidden' ? c.hidden : c.status === status))
    .filter((c) => !needle || `${c.title} ${c.description} ${c.solution}`.toLowerCase().includes(needle))
  if (sort === 'top') shown.sort((a, b) => b.up - a.up)

  return (
    <>
      <h1 className="text-2xl font-semibold">Complaints</h1>
      <p className="mt-1 text-muted">Check if yours is already here. If it is, give it a thumbs up instead of posting it again.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <input type="search" aria-label="Search complaints" placeholder="Search complaints" value={search}
          onChange={(e) => setSearch(e.target.value)} className="field sm:col-span-3" />
        <select aria-label="Function" value={tag} onChange={(e) => setTag(e.target.value)} className="field">
          <option value="all">All functions</option>
          {TAGS.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="field">
          <option value="all">Open and resolved</option>
          <option value="open">Open</option>
          <option value="resolved">Resolved</option>
          {admin && <option value="hidden">Hidden</option>}
        </select>
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="field">
          <option value="new">Newest first</option>
          <option value="top">Most thumbs up</option>
        </select>
      </div>
      {shown.length === 0 && (
        <p role="status" className="card mt-5 p-8 text-center text-muted">
          {complaints.length === 0 ? 'No complaints yet.' : 'No complaints match your search and filters.'}
        </p>
      )}
      <ul className="mt-5 grid gap-4">
        <AnimatePresence initial={false}>{shown.map((c) => <Card key={c.id} c={c} />)}</AnimatePresence>
      </ul>
      {complaints.length === BOARD_LIMIT && (
        <p className="mt-5 text-center text-sm text-muted">Showing the {BOARD_LIMIT} newest complaints.</p>
      )}
    </>
  )
}
