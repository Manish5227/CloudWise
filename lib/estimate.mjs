import { SYSTEM as cfg, LABELS } from './config.mjs'

export class InvalidInput extends Error {}
export const round = (n) => Math.round((n + Number.EPSILON) * 100) / 100
const sum = (numbers) => numbers.reduce((a, b) => a + b, 0)
function check(condition, message) {
  if (!condition) throw new InvalidInput(message)
}
export function validate(input) {
  check(input && typeof input === 'object' && !Array.isArray(input), 'Send a JSON workload object.')
  const {
    users,
    storageGB,
    dataOutGB,
    traffic,
    osControl,
    onCampus,
    community = false,
    size = 'small',
  } = input
  check(
    Number.isInteger(users) && users >= 1 && users <= 10000000,
    'Users must be a whole number from 1 to 10,000,000.',
  )
  for (const [key, value] of [
    ['Storage', storageGB],
    ['Data out', dataOutGB],
  ]) {
    check(
      Number.isFinite(value) && value >= 0 && value <= 10000000,
      key + ' must be between 0 and 10,000,000 GB.',
    )
  }
  check(Array.isArray(traffic) && traffic.length === 24, 'Supply exactly 24 hourly traffic values.')
  for (const rps of traffic)
    check(
      Number.isFinite(rps) && rps >= 0 && rps <= 1000000,
      'Each hourly value must be between 0 and 1,000,000 requests per second.',
    )
  check(
    typeof size === 'string' && Object.hasOwn(cfg.vms, size),
    'Choose a small, medium or large VM.',
  )
  check(
    [osControl, onCampus, community].every((b) => typeof b === 'boolean'),
    'Control, campus and community flags must be true or false.',
  )
  return { users, storageGB, dataOutGB, traffic, osControl, onCampus, community, size }
}
export function scenarioName(value) {
  check(
    typeof value === 'string' &&
      value.trim().length > 0 &&
      value.trim().length <= 60 &&
      !/[\u0000-\u001f]/.test(value),
    'Use 1 to 60 characters for your scenario name.',
  )
  return value.trim()
}
export function instances(rps, capacity) {
  return Math.max(cfg.minimum, Math.ceil(rps / (capacity * cfg.target)))
}
export function scale(traffic, machine) {
  const needed = traffic.map((value) => instances(value, machine.capacity))
  const peak = Math.max(...needed)
  // The input is a repeated day. Reductions are immediate. A request from hour h
  // can add capacity only after delayHours. A fall in demand cancels the excess.
  const rows = needed.map((need, hour) => {
    let active = need
    for (let lag = 1; lag <= cfg.delayHours; lag++)
      active = Math.min(active, needed[(hour - (lag % 24) + 24) % 24])
    const rps = traffic[hour]
    return {
      hour,
      rps,
      needed: need,
      peak,
      active,
      targetMiss: active < need,
      breach: rps > active * machine.capacity,
    }
  })
  const fixedHours = peak * 24
  const requiredHours = sum(needed)
  const reactiveHours = sum(rows.map((r) => r.active))
  const monthlyCost = (hours) => round(hours * machine.rate * cfg.days)
  return {
    rows,
    peak,
    requiredHours,
    fixedHours,
    reactiveHours,
    wastePercent: round((100 * (fixedHours - requiredHours)) / fixedHours),
    saved: monthlyCost(fixedHours - requiredHours),
    plannedCost: monthlyCost(requiredHours),
    fixedCost: monthlyCost(fixedHours),
    reactiveCost: monthlyCost(reactiveHours),
    breachHours: rows.filter((r) => r.breach).map((r) => r.hour),
    targetMissHours: rows.filter((r) => r.targetMiss).map((r) => r.hour),
  }
}
function recommend(w, costs) {
  let service, reason
  if (w.osControl) {
    service = 'IaaS'
    reason = 'OS control requires a virtual machine you can manage.'
  } else if (!w.onCampus && costs.saas.compute <= costs.paas.compute) {
    service = 'SaaS'
    reason =
      'For ' +
      w.users +
      ' users, subscriptions cost no more than managed compute. Check that a ready-made app fits.'
  } else {
    service = 'PaaS'
    reason = 'Your workload can run on a managed platform without OS access.'
  }
  let deployment, location
  if (w.onCampus) {
    deployment = w.osControl ? 'Private' : 'Hybrid'
    location = w.osControl
      ? 'Keep the machines and data on campus.'
      : 'Keep data on campus and use a cloud app tier.'
  } else if (w.community) {
    deployment = 'Community'
    location = 'Partner institutions can share infrastructure and governance.'
  } else {
    deployment = 'Public'
    location = 'Your data can be hosted off campus.'
  }
  return { service, deployment, reason, location }
}
// Reserving the kth machine saves one on-demand hour whenever demand >= k.
// Sort the 24 demands. The objective is linear between successive demand values,
// so the optimum occurs at zero or at one of those breakpoints.
export function bestMix(rows, rate) {
  let best
  const candidates = [...new Set([0, ...rows.map((r) => r.needed)])].sort((a, b) => a - b)
  for (const base of candidates) {
    const extraHours = sum(rows.map((r) => Math.max(0, r.needed - base))) * cfg.days
    const reserved = round(base * 24 * cfg.days * rate * (1 - cfg.reservedDiscount))
    const extra = round(extraHours * rate)
    const compute = round(extra + reserved)
    if (!best || compute < best.compute) best = { base, extraHours, reserved, extra, compute }
  }
  return best
}
export function breakEven(monthlyCloud, servers) {
  const upfront = cfg.onsite.price * servers
  const running = cfg.onsite.upkeep * servers
  const difference = round(monthlyCloud - running)
  // Strictly cheaper, not merely equal. No replacement assumed before the horizon.
  const first =
    difference > 0 ? Math.floor((upfront * 100) / Math.round(difference * 100)) + 1 : null
  const months = Array.from({ length: cfg.onsite.months + 1 }, (_, month) => ({
    month,
    cloud: round(month * monthlyCloud),
    onsite: upfront + month * running,
  }))
  return { month: first && first <= cfg.onsite.months ? first : null, upfront, running, months }
}
export function estimate(input) {
  const w = validate(input)
  const vm = cfg.vms[w.size]
  const iaas = scale(w.traffic, vm)
  const paas = scale(w.traffic, cfg.paas)
  const storage = round(w.storageGB * cfg.storageGB)
  const transfer = round(w.dataOutGB * cfg.transferGB)
  const servers = instances(Math.max(...w.traffic), cfg.onsite.capacity)
  function plan(key, amount, cloud = true) {
    const compute = round(amount)
    return {
      label: LABELS[key],
      compute,
      storage: cloud ? storage : 0,
      transfer: cloud ? transfer : 0,
      total: round(compute + (cloud ? storage + transfer : 0)),
    }
  }
  const costs = {
    demand: plan('demand', iaas.plannedCost),
    reserved: plan('reserved', iaas.fixedCost * (1 - cfg.reservedDiscount)),
    paas: plan('paas', paas.plannedCost),
    saas: plan('saas', w.users * cfg.saasPerUser),
    onsite: plan(
      'onsite',
      servers * (cfg.onsite.price / cfg.onsite.months + cfg.onsite.upkeep),
      false,
    ),
  }
  const mix = bestMix(iaas.rows, vm.rate)
  mix.total = round(mix.compute + storage + transfer)
  mix.saved = round(costs.demand.total - mix.total)
  const cheapest = Object.keys(costs).sort((a, b) => costs[a].total - costs[b].total)[0]
  return {
    currency: 'INR',
    days: cfg.days,
    costs,
    cheapest,
    servers,
    recommendation: recommend(w, costs),
    iaas,
    paas,
    mix,
    breakEven: breakEven(costs.demand.total, servers),
  }
}
