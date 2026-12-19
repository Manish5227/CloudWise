import test from 'node:test'
import assert from 'node:assert/strict'
import {
  estimate,
  instances,
  validate,
  scale,
  bestMix,
  breakEven,
  InvalidInput,
} from '../lib/estimate.mjs'
import { PRESETS, SYSTEM } from '../lib/config.mjs'
import { POST } from '../app/api/estimate/route.js'

const zeros = Array(24).fill(0)
const sample = { ...PRESETS[0], users: 2, storageGB: 10, dataOutGB: 20, traffic: zeros }
test('one instance at zero traffic and at the 70% boundary', () => {
  for (const [rps, n] of [
    [0, 1],
    [70, 1],
    [70.1, 2],
    [140, 2],
    [141, 3],
  ])
    assert.equal(instances(rps, 100), n)
  assert.equal(instances(280, 400), 1)
  assert.equal(instances(105, 150), 1)
})
test('hand-checked monthly breakdown for a quiet day', () => {
  const { costs, iaas, paas } = estimate(sample)
  assert.deepEqual(
    Object.values(costs).map((c) => c.total),
    [3000, 1848, 4440, 420, 9666.67],
  )
  assert.equal(costs.reserved.compute, 1728)
  assert.equal(costs.saas.transfer, 100)
  assert.equal(costs.onsite.storage, 0)
  assert.equal(iaas.wastePercent, 0)
  assert.equal(paas.saved, 0)
})
test('peak instances are reserved for 720 hours even for a one-hour spike', () => {
  const traffic = [...zeros]
  traffic[5] = 220
  const { iaas, costs } = estimate({ ...sample, traffic })
  assert.equal(costs.reserved.compute, 4 * 720 * 4 * 0.6)
  assert.equal(iaas.requiredHours, 27)
  assert.equal(iaas.saved, 69 * 4 * 30)
  assert.deepEqual(iaas.breachHours, [5])
  assert.equal(iaas.rows[6].active, 1)
})
test('yesterday wraps into midnight, scale-up lags, headroom differs from failure', () => {
  const s = scale([101, 101, 30, 90, 90, ...zeros.slice(5)], SYSTEM.vms.small)
  assert.deepEqual(
    s.rows.slice(0, 5).map((r) => r.active),
    [1, 2, 1, 1, 2],
  )
  assert.deepEqual(s.targetMissHours, [0, 3])
  assert.deepEqual(s.breachHours, [0])
})
test('recognises the different VM sizes and more than one server', () => {
  const t = Array(24).fill(281)
  for (const [size, n] of [
    ['small', 5],
    ['medium', 3],
    ['large', 2],
  ]) {
    const e = estimate({ ...sample, size, traffic: t })
    assert.equal(e.iaas.peak, n)
    assert.equal(e.servers, 2)
    assert.equal(e.costs.onsite.total, 19333.33)
  }
})
test('all service and deployment rules, campus constraints take priority', () => {
  assert.deepEqual(
    PRESETS.map((p) => estimate(p).recommendation.service),
    ['PaaS', 'PaaS', 'IaaS', 'SaaS'],
  )
  for (const [osControl, onCampus, community, expected] of [
    [true, true, true, 'Private'],
    [false, true, true, 'Hybrid'],
    [false, false, true, 'Community'],
    [true, false, false, 'Public'],
  ])
    assert.equal(
      estimate({ ...sample, osControl, onCampus, community }).recommendation.deployment,
      expected,
    )
})
test('mixed plan agrees with exhaustive calculation for 100 deterministic loads', () => {
  for (let k = 0; k < 100; k++) {
    const rows = zeros.map((_, i) => ({ needed: 1 + (((i + 1) * (k + 31)) % 37) }))
    const costs = Array.from(
      { length: 38 },
      (_, n) => n * 1728 + 120 * rows.reduce((s, r) => s + Math.max(0, r.needed - n), 0),
    )
    assert.equal(bestMix(rows, 4).compute, Math.min(...costs))
  }
})
test('strict break-even and 36 month horizon', () => {
  assert.equal(breakEven(13000, 1).month, 25)
  assert.equal(breakEven(2000, 1).month, null)
  assert.equal(breakEven(9000, 1).month, null)
})
test('bad values, missing flags, non-numeric and malformed traffic rejected', () => {
  for (const bad of [
    { users: 1.4 },
    { users: 0 },
    { size: 'constructor' },
    { dataOutGB: -1 },
    { storageGB: NaN },
    { traffic: [1] },
    { traffic: [null, ...zeros.slice(1)] },
    { traffic: [...zeros, 0] },
    { osControl: 'false' },
    { onCampus: null },
    { users: Infinity },
  ])
    assert.throws(() => validate({ ...sample, ...bad }), InvalidInput)
})
test('estimate POST returns JSON and rejects malformed requests', async () => {
  const send = (body) =>
    POST(
      new Request('http://localhost/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      }),
    )
  const res = await send(JSON.stringify(sample))
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), estimate(sample))
  assert.equal((await send('{')).status, 400)
  assert.equal((await send('{}')).status, 400)
})
