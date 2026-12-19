import { scenarioName, validate } from '../../../lib/estimate.mjs'
import { fail, readBody } from '../../../lib/http.mjs'
import { scenarioRPC } from '../../../lib/database.mjs'

export async function POST(request) {
  try {
    const body = await readBody(request)
    const name = scenarioName(body?.name)
    const workload = validate(body?.workload)
    const saved = await scenarioRPC('cw_save', { p_name: name, p_workload: workload })
    const url = '/scenario/' + saved.id
    return Response.json({ ...saved, url }, { status: 201, headers: { Location: url } })
  } catch (error) {
    return fail(error)
  }
}
