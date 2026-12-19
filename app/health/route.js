import { STUDENT } from '../../lib/config.mjs'
import { storageMode } from '../../lib/database.mjs'

export const dynamic = 'force-dynamic'
export function GET() {
  // A manual deployment may use a GitHub source ZIP instead of a Git checkout.
  // Its original full commit SHA is stored in the archive's ZIP comment.
  const archive = process.env.CLOUDWISE_SOURCE_SHA
  const git = process.env.VERCEL_GIT_COMMIT_SHA
  const sha = git || archive || (!process.env.VERCEL && process.env.LOCAL_GIT_SHA)
  const valid = typeof sha === 'string' && /^[0-9a-f]{7,40}$/i.test(sha)
  const commit = valid ? sha.slice(0, 7) : process.env.VERCEL ? 'unavailable' : 'local'
  return Response.json(
    { ...STUDENT, commit, storage: storageMode() },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
