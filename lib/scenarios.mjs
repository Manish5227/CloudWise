import { validate, scenarioName } from './estimate.mjs'
import { UUID } from './format.mjs'

// The browser keeps a private index of recently opened IDs. Saved cloud data
// comes from PostgreSQL on every open, so an ID also works on a new device.
const indexKey = (mode) => 'cloudwise.' + mode + '.index.v1'
export function recent(mode) {
  try {
    const stored = JSON.parse(localStorage.getItem(indexKey(mode)) || '[]')
    return stored.filter((x) => UUID.test(x.id) && typeof x.name === 'string').slice(0, 50)
  } catch {
    return []
  }
}
export function remember(mode, scenario, list) {
  const { id, name, createdAt } = scenario
  const next = [{ id, name, createdAt }, ...list.filter((x) => x.id !== id)].slice(0, 50)
  try {
    localStorage.setItem(indexKey(mode), JSON.stringify(next))
  } catch {
    /* Access by link still works. */
  }
  return next
}
export function parseID(value) {
  const str = value.trim()
  if (UUID.test(str)) return str
  const match = str.match(/\/scenario\/([\da-f-]+)(?:[/?#].*)?$/i)
  if (!match || !UUID.test(match[1]))
    throw new Error('Paste a valid CloudWise scenario link or ID.')
  return match[1]
}
async function remote(path, options) {
  let response
  try {
    response = await fetch('/api/scenarios' + path, {
      ...options,
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    })
  } catch {
    throw new Error('Could not reach the scenario service. Please try again.')
  }
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'Scenario request failed.')
  return body
}
export async function save(mode, name, workload) {
  const payload = { name: scenarioName(name), workload: validate(workload) }
  if (mode === 'cloud')
    return remote('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
  if (mode === 'missing') throw new Error('Connect Supabase to save cloud scenarios.')
  const row = { ...payload, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
  try {
    localStorage.setItem('cw-' + row.id, JSON.stringify(row))
  } catch {
    throw new Error('Browser storage is unavailable. Enable it to keep a local preview.')
  }
  return row
}
export async function load(mode, id) {
  if (!UUID.test(id)) throw new Error('Invalid scenario link.')
  if (mode === 'missing') throw new Error('Connect Supabase to open saved links.')
  const row =
    mode === 'cloud'
      ? await remote('/' + id)
      : JSON.parse(localStorage.getItem('cw-' + id) || 'null')
  if (!row) throw new Error('This scenario is unavailable in this browser.')
  return { ...row, name: scenarioName(row.name), workload: validate(row.workload) }
}
