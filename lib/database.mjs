import { createClient } from '@supabase/supabase-js'
import { validate, scenarioName } from './estimate.mjs'

export function storageMode() {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_PUBLISHABLE_KEY) return 'cloud'
  return process.env.VERCEL || process.env.SUPABASE_URL || process.env.SUPABASE_PUBLISHABLE_KEY
    ? 'missing'
    : 'local'
}
export async function scenarioRPC(fn, args) {
  if (storageMode() !== 'cloud') throw new Error('Database is not configured')
  const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (url, opts) =>
        fetch(url, { ...opts, cache: 'no-store', signal: AbortSignal.timeout(8000) }),
    },
  })
  const { data, error } = await db.rpc(fn, args)
  if (error) throw new Error('Database request failed')
  if (!data) return null
  return {
    id: data.id,
    name: scenarioName(data.name),
    workload: validate(data.workload),
    createdAt: data.created_at,
  }
}
