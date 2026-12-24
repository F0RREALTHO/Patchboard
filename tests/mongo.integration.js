import test from 'node:test'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { mongoStore, openCollection } from '../server/store.js'
import { lifecycle } from './contract.js'

test('MongoDB enforces unique keys, atomic revisions and deletion', async t => {
  const client = new MongoClient(process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017', {
    serverSelectionTimeoutMS: 5000
  })
  await client.connect()
  const db = client.db('patchboard_test_' + randomUUID().replaceAll('-', ''))
  t.after(async () => {
    try { await db.dropDatabase() } finally { await client.close() }
  })
  await lifecycle(t, mongoStore(await openCollection(db)))
})
