import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server/app.js'

export const example = {
  title: '  Repair keyboard navigation  ',
  url: 'https://github.com/Org/Project/issues/45?x=1#comment',
  stage: 'Saved', priority: 'High', notes: '', type: 'Bug'
}

export async function serve(t, store) {
  const server = createApp(store).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => new Promise(resolve => server.close(resolve)))
  const url = 'http://127.0.0.1:' + server.address().port + '/api/contributions'
  return async (method = 'GET', body, id = '') => {
    const response = await fetch(url + (id ? '/' + id : ''), {
      method, headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body)
    })
    return { status: response.status, data: response.status === 204 ? null : await response.json() }
  }
}

export async function lifecycle(t, store) {
  const request = await serve(t, store)
  const { status, data: saved } = await request('POST', example)
  assert.equal(status, 201)
  assert.equal(saved.title, example.title.trim())
  assert.equal(saved.url, 'https://github.com/org/project/issues/45')
  const duplicate = { ...example, url: 'https://github.com/org/project/pull/45' }
  assert.equal((await request('POST', duplicate)).status, 409)
  const id = saved._id
  const move = stage => request('PATCH', { stage, revision: 1 }, id)
  const results = await Promise.all([move('In review'), move('Merged')])
  assert.deepEqual(results.map(x => x.status).sort(), [200, 409])
  const winner = results.find(x => x.status === 200).data
  assert.equal(winner.revision, 2)
  assert.equal((await request('DELETE', { revision: 1 }, id)).status, 409)
  assert.deepEqual((await request()).data.items, [winner])
  const edit = await request('PATCH', { notes: 'Reviewed', revision: 2 }, id)
  assert.equal(edit.data.notes, 'Reviewed')
  assert.equal(edit.data.stage, winner.stage)
  assert.equal((await request('DELETE', { revision: 3 }, id)).status, 204)
  const lateEdit = await request('PATCH', { revision: 3, notes: 'Old tab' }, id)
  assert.equal(lateEdit.status, 409)
  assert.equal(lateEdit.data.stale, true)
  assert.deepEqual((await request()).data.items, [])
}
