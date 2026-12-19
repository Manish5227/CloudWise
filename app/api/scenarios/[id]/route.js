import { fail } from '../../../../lib/http.mjs'
import { scenarioRPC } from '../../../../lib/database.mjs'
import { UUID } from '../../../../lib/format.mjs'

export async function GET(request, { params }) {
  try {
    const { id } = await params
    if (!UUID.test(id)) return Response.json({ error: 'Invalid scenario ID.' }, { status: 400 })
    const saved = await scenarioRPC('cw_get', { p_id: id })
    if (!saved) return Response.json({ error: 'No scenario found for this link.' }, { status: 404 })
    return Response.json(saved, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    return fail(error)
  }
}
