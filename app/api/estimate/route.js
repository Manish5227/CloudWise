import { estimate } from '../../../lib/estimate.mjs'
import { fail, readBody } from '../../../lib/http.mjs'

export async function POST(request) {
  try {
    return Response.json(estimate(await readBody(request)))
  } catch (error) {
    return fail(error)
  }
}
