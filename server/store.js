// Both stores apply the revision check and mutation as a single operation.
export function mongoStore(collection) {
  return {
    list: () => collection.find().sort({ updatedAt: -1 }).toArray(),
    async insert(item) {
      await collection.insertOne(item)
      return item
    },
    update: (id, revision, fields) => collection.findOneAndUpdate(
      { _id: id, revision },
      { $set: fields, $inc: { revision: 1 } },
      { returnDocument: 'after', includeResultMetadata: false }
    ),
    remove: (id, revision) => collection.findOneAndDelete(
      { _id: id, revision }, { includeResultMetadata: false }
    )
  }
}

export async function openCollection(db) {
  const collection = db.collection('contributions')
  await collection.createIndex({ key: 1 }, { unique: true })
  return collection
}

export function memoryStore(initial = []) {
  const items = new Map(initial.map(item => [item._id, item]))
  function put(item) {
    for (const other of items.values()) {
      if (item.key === other.key && item._id !== other._id) {
        throw Object.assign(new Error('Duplicate link'), { code: 11000 })
      }
    }
    items.set(item._id, item)
    return item
  }
  return {
    list: () => [...items.values()].sort((a, b) => b.updatedAt - a.updatedAt),
    insert: put,
    update(id, revision, fields) {
      const item = items.get(id)
      if (item?.revision !== revision) return null
      return put({ ...item, ...fields, revision: revision + 1 })
    },
    remove(id, revision) {
      const item = items.get(id)
      if (item?.revision !== revision) return null
      items.delete(id)
      return item
    }
  }
}
