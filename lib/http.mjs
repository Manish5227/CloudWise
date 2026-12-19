import { InvalidInput } from './estimate.mjs'
export async function readBody(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
    throw new InvalidInput('Use Content-Type: application/json.')
  if (Number(request.headers.get('content-length')) > 16384)
    throw new InvalidInput('Workload too large.')
  const raw = await request.text()
  if (raw.length > 16384) throw new InvalidInput('Workload too large.')
  try {
    return JSON.parse(raw)
  } catch {
    throw new InvalidInput('The request body must be valid JSON.')
  }
}
export function fail(error) {
  if (error instanceof InvalidInput) return Response.json({ error: error.message }, { status: 400 })
  return Response.json(
    { error: 'Scenario storage is unavailable. Check the database connection and schema.' },
    { status: 503 },
  )
}
