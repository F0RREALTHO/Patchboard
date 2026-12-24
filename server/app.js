import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { z } from 'zod'
import { parseLink, stages, priorities, types } from '../shared/fields.js'

const revision = z.number().int().positive()
const input = z.strictObject({
  title: z.string().trim().min(1, 'Enter a title.').max(120),
  url: z.string().max(500).refine(value => !!parseLink(value), 'Use a GitHub issue or pull request URL.'),
  stage: z.enum(stages),
  type: z.enum(types),
  priority: z.enum(priorities),
  notes: z.string().trim().max(2000)
})
const changes = input.partial().extend({ revision })
  .refine(value => Object.keys(value).length > 1, 'Include at least one change.')

function fields(data) {
  return { ...data, ...(data.url ? parseLink(data.url) : {}), updatedAt: new Date() }
}

export function createApp(store, demo = false) {
  const app = express()
  app.disable('x-powered-by')
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  app.use(express.json({ limit: '16kb' }))
  const path = '/api/contributions'
  app.get(path, async (_req, res) => {
    res.json({ items: await store.list(), demo })
  })
  app.post(path, async (req, res) => {
    const item = { _id: randomUUID(), revision: 1, ...fields(input.parse(req.body)) }
    res.status(201).json(await store.insert(item))
  })
  app.param('id', (_req, _res, next, id) => {
    z.uuid().parse(id)
    next()
  })
  app.patch(path + '/:id', async (req, res) => {
    const { revision, ...data } = changes.parse(req.body)
    const item = await store.update(req.params.id, revision, fields(data))
    if (!item) return stale(res)
    res.json(item)
  })
  app.delete(path + '/:id', async (req, res) => {
    const data = z.strictObject({ revision }).parse(req.body)
    if (!await store.remove(req.params.id, data.revision)) return stale(res)
    res.status(204).end()
  })
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown API endpoint.' }))
  app.use(express.static(fileURLToPath(new URL('../dist', import.meta.url))))
  app.use((error, _req, res, _next) => {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.issues[0].message })
    }
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' })
    if (error.code === 11000) return res.status(409).json({ error: 'This contribution is already on the board.' })
    console.error('Request failed:', error.name)
    res.status(503).json({ error: 'Storage unavailable. Please try again.' })
  })
  return app
}

function stale(res) {
  res.status(409).json({ stale: true, error: 'This card changed or was deleted. Refresh the board and try again.' })
}
