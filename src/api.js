export async function request(method = 'GET', item, fields) {
  const path = '/api/contributions' + (item?._id ? '/' + item._id : '')
  const response = await fetch(path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: fields && JSON.stringify({ ...fields, revision: item?.revision }),
    signal: AbortSignal.timeout(12000)
  })
  if (response.status === 204) return null
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to save.')
  return result
}
