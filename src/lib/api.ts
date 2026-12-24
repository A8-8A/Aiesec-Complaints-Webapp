import { signInAnonymously, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import {
  collection, doc, getDoc, increment, limit, onSnapshot, orderBy, query, runTransaction,
  serverTimestamp, updateDoc, where, writeBatch, type DocumentData, type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { cleanDraft, parseTag, type Complaint, type Draft, type Reply, type Vote } from './complaint'
import { auth, db } from './firebase'
import type { Contacts } from './insights'

/** How many complaints the public loads. Admins get all of them, so that their numbers are right. */
export const BOARD_LIMIT = 500

function withDate(snap: QueryDocumentSnapshot): DocumentData {
  const data = snap.data({ serverTimestamps: 'estimate' })
  return { ...data, id: snap.id, createdAt: data.createdAt.toDate() }
}

export function watchComplaints(admin: boolean, next: (list: Complaint[]) => void, fail: () => void) {
  const all = collection(db, 'complaints')
  return onSnapshot(
    admin ? query(all, orderBy('createdAt', 'desc'))
      : query(all, where('hidden', '==', false), orderBy('createdAt', 'desc'), limit(BOARD_LIMIT)),
    (snap) => next(snap.docs.map((d) => withDate(d) as Complaint)),
    fail,
  )
}

export function watchReplies(id: string, next: (list: Reply[]) => void, fail: () => void) {
  return onSnapshot(
    query(collection(db, 'complaints', id, 'replies'), orderBy('createdAt')),
    (snap) => next(snap.docs.map((d) => withDate(d) as Reply)),
    fail,
  )
}

export function watchMyVotes(uid: string, next: (votes: Record<string, Vote>) => void) {
  return onSnapshot(collection(db, 'voters', uid, 'votes'), (snap) =>
    next(Object.fromEntries(snap.docs.map((d) => [d.id, d.data().value as Vote]))))
}

/** The ID also decides how the ship looks, so the form asks for it first. */
export const newComplaintId = () => doc(collection(db, 'complaints')).id

export async function submitComplaint(id: string, draft: Draft) {
  const d = cleanDraft(draft)
  const ref = doc(db, 'complaints', id)
  const batch = writeBatch(db)
  batch.set(ref, {
    tag: parseTag(d.tag), title: d.title, description: d.description, solution: d.solution,
    happenedOn: d.happenedOn, identity: d.identity, displayName: d.identity === 'public' ? d.name : '',
    status: 'open', hidden: false, up: 0, down: 0, replyCount: 0, createdAt: serverTimestamp(),
  })
  if (d.identity !== 'anonymous') batch.set(doc(db, 'contacts', id), { name: d.name, email: d.email })
  await batch.commit()
}

/** Casts, switches, or (when repeating the same vote) removes this browser's vote. */
export async function castVote(id: string, choice: Vote) {
  await auth.authStateReady()
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user
  const voteRef = doc(db, 'voters', user.uid, 'votes', id)
  await runTransaction(db, async (tx) => {
    const was = (await tx.get(voteRef)).data()?.value as Vote | undefined
    const now = was === choice ? undefined : choice
    if (now) tx.set(voteRef, { value: now })
    else tx.delete(voteRef)
    const change = (v: Vote) => increment((now === v ? 1 : 0) - (was === v ? 1 : 0))
    tx.update(doc(db, 'complaints', id), { up: change('up'), down: change('down') })
  })
}

// ---- Admins ----
export async function isAdmin(uid: string) {
  return (await getDoc(doc(db, 'admins', uid))).exists()
}
export async function adminSignIn(email: string, password: string) {
  const { user } = await signInWithEmailAndPassword(auth, email, password)
  if (await isAdmin(user.uid)) return
  await signOut(auth)
  throw new Error('not-admin')
}
export const adminSignOut = () => signOut(auth)

export async function getContact(id: string) {
  return (await getDoc(doc(db, 'contacts', id))).data() as { name: string; email: string } | undefined
}
export function watchContacts(next: (contacts: Contacts) => void, fail: () => void) {
  return onSnapshot(collection(db, 'contacts'), (snap) =>
    next(Object.fromEntries(snap.docs.map((d) => [d.id, d.data() as Contacts[string]]))), fail)
}
export const setStatus = (id: string, status: Complaint['status']) => updateDoc(doc(db, 'complaints', id), { status })
export const setHidden = (id: string, hidden: boolean) => updateDoc(doc(db, 'complaints', id), { hidden })

export async function addReply(id: string, text: string) {
  const batch = writeBatch(db)
  batch.set(doc(collection(db, 'complaints', id, 'replies')), { text: text.trim(), createdAt: serverTimestamp() })
  batch.update(doc(db, 'complaints', id), { replyCount: increment(1) })
  await batch.commit()
}
export async function removeReply(id: string, replyId: string) {
  const batch = writeBatch(db)
  batch.delete(doc(db, 'complaints', id, 'replies', replyId))
  batch.update(doc(db, 'complaints', id), { replyCount: increment(-1) })
  await batch.commit()
}
