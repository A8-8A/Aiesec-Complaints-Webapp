import { readFileSync } from 'node:fs'
import {
  assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDoc, getDocs, orderBy, query, serverTimestamp, setDoc,
  Timestamp, updateDoc, where, writeBatch, increment, type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

let env: RulesTestEnvironment
const db = (uid?: string) =>
  (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore() as unknown as Firestore

const complaint = (over: Record<string, unknown> = {}) => ({
  tag: 'LC AUB', title: 'Meetings run late', description: 'They always end an hour late.',
  solution: '', happenedOn: '', identity: 'anonymous', displayName: '', status: 'open',
  hidden: false, up: 0, down: 0, replyCount: 0, createdAt: serverTimestamp(), ...over,
})
const contact = { name: 'Sample Member', email: 'sample@aieseclb.org' }

function submit(over: Record<string, unknown>, contactData?: Record<string, unknown>, id = 'new') {
  const d = db()
  const batch = writeBatch(d)
  batch.set(doc(d, 'complaints', id), complaint(over))
  if (contactData) batch.set(doc(d, 'contacts', id), contactData)
  return batch.commit()
}
function vote(uid: string, value: 'up' | 'down' | null, up: number, down: number, id = 'seen') {
  const d = db(uid)
  const batch = writeBatch(d)
  const ref = doc(d, 'voters', uid, 'votes', id)
  if (value) batch.set(ref, { value })
  else batch.delete(ref)
  batch.update(doc(d, 'complaints', id), { up: increment(up), down: increment(down) })
  return batch.commit()
}

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-complaints',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
})
afterAll(() => env.cleanup())
beforeEach(async () => {
  await env.clearFirestore()
  await env.withSecurityRulesDisabled(async (ctx) => {
    const d = ctx.firestore() as unknown as Firestore
    await setDoc(doc(d, 'admins', 'boss'), {})
    for (const [id, hidden] of [['seen', false], ['secret', true]] as const) {
      await setDoc(doc(d, 'complaints', id), complaint({ hidden, identity: 'admins' }))
      await setDoc(doc(d, 'contacts', id), contact)
      await setDoc(doc(d, 'complaints', id, 'replies', 'r1'), { text: 'Hi', createdAt: serverTimestamp() })
    }
  })
})

describe('reading', () => {
  it('lets anyone list visible complaints and their replies', async () => {
    const list = await assertSucceeds(getDocs(query(
      collection(db(), 'complaints'), where('hidden', '==', false), orderBy('createdAt', 'desc'))))
    expect(list.size).toBe(1)
    await assertSucceeds(getDocs(collection(db(), 'complaints/seen/replies')))
  })
  it('keeps hidden complaints and their replies from the public', async () => {
    await assertFails(getDocs(collection(db(), 'complaints')))
    await assertFails(getDoc(doc(db('someone'), 'complaints/secret')))
    await assertFails(getDocs(collection(db(), 'complaints/secret/replies')))
  })
  it('shows admins everything', async () => {
    expect((await assertSucceeds(getDocs(collection(db('boss'), 'complaints')))).size).toBe(2)
    await assertSucceeds(getDoc(doc(db('boss'), 'contacts/secret')))
    expect((await assertSucceeds(getDocs(collection(db('boss'), 'contacts')))).size).toBe(2)
    await assertSucceeds(getDocs(collection(db('boss'), 'complaints/secret/replies')))
  })
  it('keeps names and emails from everyone else', async () => {
    await assertFails(getDoc(doc(db(), 'contacts/seen')))
    await assertFails(getDoc(doc(db('someone'), 'contacts/seen')))
    await assertFails(getDocs(collection(db('someone'), 'contacts')))
  })
})

describe('submitting', () => {
  it('accepts each identity option', async () => {
    await assertSucceeds(submit({}, undefined, 'a'))
    await assertSucceeds(submit({ identity: 'admins' }, contact, 'b'))
    await assertSucceeds(submit({ identity: 'public', displayName: contact.name }, contact, 'c'))
  })
  it.each(['LC USJ', 'lc aub', '', 'LC'])('rejects function "%s"', (tag) => assertFails(submit({ tag })))
  it.each([
    'a@gmail.com', 'a@aieseclb.org.evil.com', 'a@xaieseclb.org', 'a@aieseclbxorg',
    '@aieseclb.org', 'a@b@aieseclb.org', 'a@sub.aieseclb.org', 'a@aieseclb.org\n',
  ])('rejects email %j', (email) => assertFails(submit({ identity: 'admins' }, { ...contact, email })))
  it('requires contact details unless anonymous', async () => {
    await assertFails(submit({ identity: 'admins' }))
    await assertFails(submit({ identity: 'public', displayName: 'X Y' }))
  })
  it('never stores contact details for anonymous complaints', () => assertFails(submit({}, contact)))
  it('does not leak or fake the public name', async () => {
    await assertFails(submit({ identity: 'admins', displayName: contact.name }, contact))
    await assertFails(submit({ displayName: 'Someone' }))
    await assertFails(submit({ identity: 'public', displayName: 'Someone else' }, contact))
  })
  it('rejects extra fields, missing text and preset values', async () => {
    await assertFails(submit({ uid: 'abc' }))
    await assertFails(submit({ title: '         ' }))
    await assertFails(submit({ up: 50 }))
    await assertFails(submit({ status: 'resolved' }))
    await assertFails(submit({ replyCount: 1 }))
    await assertFails(submit({ happenedOn: 'yesterday' }))
  })
  it('only accepts the server time as timestamp', () =>
    assertFails(submit({ createdAt: Timestamp.fromDate(new Date('2020-01-01')) })))
  it('does not let anyone attach contacts to an existing or missing complaint', async () => {
    await assertSucceeds(submit({}, undefined, 'a'))
    await assertFails(setDoc(doc(db(), 'contacts/a'), contact))
    await assertFails(setDoc(doc(db(), 'contacts/nope'), contact))
    await assertFails(setDoc(doc(db(), 'contacts/seen'), contact))
  })
  it('does not allow editing or deleting afterwards', async () => {
    await assertFails(updateDoc(doc(db('someone'), 'complaints/seen'), { title: 'Changed title' }))
    await assertFails(deleteDoc(doc(db('someone'), 'complaints/seen')))
  })
})

describe('voting', () => {
  it('can vote, switch and remove', async () => {
    await assertSucceeds(vote('u1', 'up', 1, 0))
    await assertSucceeds(vote('u2', 'down', 0, 1))
    await assertSucceeds(vote('u1', 'down', -1, 1))
    await assertSucceeds(vote('u1', null, 0, -1))
    const data = (await getDoc(doc(db(), 'complaints/seen'))).data()
    expect([data?.up, data?.down]).toEqual([0, 1])
  })
  it('cannot vote twice or by more than one', async () => {
    await assertFails(vote('u1', 'up', 5, 0))
    await assertFails(vote('u1', 'up', 1, 1))
    await assertSucceeds(vote('u1', 'up', 1, 0))
    await assertFails(vote('u1', 'up', 1, 0))
  })
  it('cannot change counters or votes separately', async () => {
    await assertFails(updateDoc(doc(db('u1'), 'complaints/seen'), { up: 1 }))
    await assertFails(setDoc(doc(db('u1'), 'voters/u1/votes/seen'), { value: 'up' }))
    await assertSucceeds(vote('u1', 'up', 1, 0))
    await assertFails(deleteDoc(doc(db('u1'), 'voters/u1/votes/seen')))
  })
  it('cannot vote on hidden complaints or see or cast others\' votes', async () => {
    await assertFails(vote('u1', 'up', 1, 0, 'secret'))
    await assertFails(getDoc(doc(db('u1'), 'voters/u2/votes/seen')))
    await assertFails(setDoc(doc(db('u1'), 'voters/u2/votes/seen'), { value: 'up' }))
  })
})

describe('administration', () => {
  const reply = (uid?: string) => {
    const d = db(uid)
    const batch = writeBatch(d)
    batch.set(doc(d, 'complaints/seen/replies/r2'), { text: 'On it', createdAt: serverTimestamp() })
    batch.update(doc(d, 'complaints/seen'), { replyCount: increment(1) })
    return batch.commit()
  }
  it('lets admins resolve, hide and reply', async () => {
    await assertSucceeds(updateDoc(doc(db('boss'), 'complaints/seen'), { status: 'resolved' }))
    await assertSucceeds(reply('boss'))
    await assertSucceeds(updateDoc(doc(db('boss'), 'complaints/seen'), { hidden: true }))
  })
  it('stops everyone else', async () => {
    await assertFails(updateDoc(doc(db('someone'), 'complaints/seen'), { status: 'resolved' }))
    await assertFails(updateDoc(doc(db('someone'), 'complaints/seen'), { hidden: true }))
    await assertFails(reply('someone'))
    await assertFails(reply())
  })
  it('does not let admins rewrite complaints or votes', async () => {
    await assertFails(updateDoc(doc(db('boss'), 'complaints/seen'), { description: 'All good actually.' }))
    await assertFails(updateDoc(doc(db('boss'), 'complaints/seen'), { up: 99 }))
  })
  it('does not let anyone make themselves admin', async () => {
    await assertFails(setDoc(doc(db('someone'), 'admins/someone'), {}))
    await assertFails(setDoc(doc(db('boss'), 'admins/friend'), {}))
  })
})
