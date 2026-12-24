import { createApp } from './app.js'
import { memoryStore, mongoStore, openCollection } from './store.js'
import { sampleItems } from './samples.js'

const demo = process.argv.includes('--demo')
const port = Number(process.env.PORT ?? 4310)
let client
async function connect() {
  if (demo) return memoryStore(sampleItems())
  const { MongoClient } = await import('mongodb')
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/patchboard'
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 })
  await client.connect()
  return mongoStore(await openCollection(client.db()))
}

try {
  const app = createApp(await connect(), demo)
  const server = app.listen(port, '127.0.0.1', async error => {
    if (error) {
      console.error('Unable to listen:', error.code)
      await client?.close()
      process.exitCode = 1
      return
    }
    console.log('Patchboard (' + (demo ? 'temporary demo' : 'MongoDB') + ') http://127.0.0.1:' + port)
  })
  const shutdown = () => server.close(() => client?.close())
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
} catch (error) {
  console.error('Startup failed. Check dependencies, MongoDB and MONGODB_URI.', error.code || error.name)
  await client?.close()
  process.exitCode = 1
}
