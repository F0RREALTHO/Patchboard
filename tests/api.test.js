import test from 'node:test'
import assert from 'node:assert/strict'
import { memoryStore } from '../server/store.js'
import { example, lifecycle, serve } from './contract.js'

test('CRUD, canonical duplicates and concurrent updates', t => lifecycle(t, memoryStore()))

test('invalid and unexpected fields cannot reach storage', async t => {
  const request = await serve(t, memoryStore())
  for (const bad of [
    { title: ' ' }, { notes: 'x'.repeat(2001) }, { revision: 8 },
    { stage: 'Final' }, { priority: { $gt: 2 } }, { type: 'Other' },
    { url: 'https://github.com.evil.org/org/name/issues/1' },
    { url: 'https://github.com/acme/../issues/5' },
    { url: 'javascript:alert(1)' }
  ]) assert.equal((await request('POST', { ...example, ...bad })).status, 400)
  assert.deepEqual((await request()).data.items, [])
})

test('malformed, oversized and unknown requests have JSON errors', async t => {
  const request = await serve(t, memoryStore())
  assert.equal((await request('POST', '{')).status, 400)
  assert.equal((await request('POST', { notes: 'x'.repeat(17000) })).status, 413)
  assert.equal((await request('PATCH', {}, 'bad-id')).status, 400)
  assert.equal((await request('GET', undefined, 'unknown')).status, 404)
})

test('edits cannot collide with another contribution or rewrite protected fields', async t => {
  const request = await serve(t, memoryStore())
  const { data: item } = await request('POST', example)
  const url = 'https://github.com/acme/demo/pull/43'
  await request('POST', { ...example, url })
  for (const body of [{ revision: 1 }, { revision: 1, key: 'fake' }, { stage: 'Saved' }]) {
    assert.equal((await request('PATCH', body, item._id)).status, 400)
  }
  assert.equal((await request('PATCH', { revision: 1, url }, item._id)).status, 409)
  const result = await request('PATCH', { revision: 1, url: url + '1' }, item._id)
  assert.equal(result.data.key, 'acme/demo#431')
})

test('a storage failure returns a safe message', async t => {
  const request = await serve(t, { list() { throw new Error('private connection details') } })
  const result = await request()
  assert.equal(result.status, 503)
  assert.doesNotMatch(result.data.error, /private/)
})
