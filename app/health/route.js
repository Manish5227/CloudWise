import { STUDENT } from '../../lib/config.mjs'
import { storageMode } from '../../lib/database.mjs'

export const dynamic = 'force-dynamic'
export function GET() {
  const sha =
    process.env.VERCEL_GIT_COMMIT_SHA || (!process.env.VERCEL && process.env.LOCAL_GIT_SHA)
  const commit = sha ? sha.slice(0, 7) : process.env.VERCEL ? 'unavailable' : 'local'
  return Response.json(
    { ...STUDENT, commit, storage: storageMode() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
