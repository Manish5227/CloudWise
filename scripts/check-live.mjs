// Run against your OWN deployment. This creates one synthetic scenario.
import assert from 'node:assert/strict'
import { STUDENT, PRESETS } from '../lib/config.mjs'
import { validate, estimate } from '../lib/estimate.mjs'
import { execFileSync } from 'node:child_process'

async function main() {
  const base = new URL(process.argv[2] || 'http://127.0.0.1:3000')
  const local = ['localhost', '127.0.0.1'].includes(base.hostname)
  if (!local) assert.equal(base.protocol, 'https:')
  const get = (path, options) =>
    fetch(new URL(path, base), {
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
      ...options,
    })
  const send = (path, data) =>
    get(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  const page = await get('/')
  assert.ok(
    page.ok && (await page.text()).includes('CloudWise'),
    'Check that the dashboard is public.',
  )
  const health = await (await get('/health')).json()
  assert.equal(health.roll_no, STUDENT.roll_no)
  assert.equal(health.problem, STUDENT.problem)
  if (!local) {
    const expected =
      process.argv[3] || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
    assert.match(health.commit, /^[a-f0-9]{7}$/)
    assert.equal(
      health.commit,
      expected.slice(0, 7),
      'Deployed commit does not match the expected Git commit.',
    )
  }
  console.log('Dashboard + identity OK. Commit', health.commit)
  const workload = validate(PRESETS[0])
  const quote = await send('/api/estimate', workload)
  assert.equal(quote.status, 200)
  assert.deepEqual(await quote.json(), estimate(workload))
  assert.equal((await send('/api/estimate', { ...workload, traffic: [] })).status, 400)
  console.log('Estimate, all five cost breakdowns and invalid input OK.')
  if (local && health.storage === 'local') {
    console.log('LOCAL ONLY: no Supabase configuration, skipped saved links.')
    return
  }
  assert.equal(health.storage, 'cloud', 'Configure both Supabase variables before submission.')
  const create = await send('/api/scenarios', { name: 'Deployment check', workload })
  assert.equal(create.status, 201, 'Check the Supabase schema and environment.')
  const saved = await create.json()
  const restored = await (await get('/api/scenarios/' + saved.id)).json()
  assert.deepEqual(restored.workload, workload)
  assert.equal(saved.url, '/scenario/' + saved.id)
  assert.ok((await get(saved.url)).ok)
  console.log('Saved scenario, readback, and page OK.', new URL(saved.url, base).href)
}
main().catch((e) => {
  console.error('Verification failed.', e.message)
  process.exitCode = 1
})
