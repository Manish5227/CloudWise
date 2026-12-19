import { useState } from 'react'
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
  ReferenceDot,
} from 'recharts'
import {
  ArrowRight,
  ChartBar,
  Table2,
  Layers,
  Server,
  Boxes,
  Cloud,
  Building2,
  Sparkles,
  Activity,
  Clock3,
  TrendingDown,
  ChartSpline,
  ChevronDown,
  Lightbulb,
} from 'lucide-react'
import { money, hour, number, times } from '../lib/format.mjs'
import { SYSTEM as cfg, LABELS } from '../lib/config.mjs'
import { breakEven } from '../lib/estimate.mjs'
import { CloudArt } from './Brand'

const symbols = { demand: Server, reserved: Layers, paas: Boxes, saas: Cloud, onsite: Building2 }
export function Recommendation({ result, explain }) {
  const { service, deployment, reason, location } = result.recommendation
  return (
    <section className="hero">
      <CloudArt />
      <div className="hero-copy">
        <div className="eyebrow">
          <Sparkles size={17} />
          Recommended setup
        </div>
        <h2>
          {service} <span>+</span> {deployment} cloud
        </h2>
        <p>
          {reason} {location}
        </p>
        <button className="textbtn" onClick={explain}>
          Why this setup? <ArrowRight size={16} />
        </button>
      </div>
    </section>
  )
}
function Legend({ items }) {
  return (
    <div className="legend">
      {items.map(([name, color]) => (
        <span key={name}>
          <i style={{ background: color }} />
          {name}
        </span>
      ))}
    </div>
  )
}
export function CostPanel({ result }) {
  const [table, setTable] = useState(false)
  const [row, setRow] = useState('')
  const { costs, cheapest } = result
  const max = Math.max(1, ...Object.values(costs).map((v) => v.total))
  return (
    <section className="panel costs">
      <div className="flex items-center justify-between gap-2">
        <h2>Monthly cost comparison</h2>
        <div className="segmented">
          <button
            onClick={() => setTable(false)}
            aria-pressed={!table}
            aria-label="Bar chart"
            title="Bar chart"
          >
            <ChartBar />
          </button>
          <button
            onClick={() => setTable(true)}
            aria-pressed={table}
            aria-label="Cost table"
            title="Cost table"
          >
            <Table2 />
          </button>
        </div>
      </div>
      {!table ? (
        <>
          <div className="legendrow">
            <Legend
              items={[
                ['Compute', 'var(--primary)'],
                ['Storage', 'var(--aqua)'],
                ['Transfer', 'var(--violet)'],
              ]}
            />
            <span>INR · {cfg.days} days</span>
          </div>
          <div className="costrows">
            {Object.entries(costs).map(([key, item]) => {
              const Icon = symbols[key]
              return (
                <div key={key}>
                  <button
                    className="costrow"
                    onClick={() => setRow(key === row ? '' : key)}
                    aria-expanded={row === key}
                    aria-label={item.label + ' ' + money(item.total) + ', view breakdown'}
                  >
                    <span className="costlabel">
                      <Icon size={17} />
                      {item.label}
                    </span>
                    <span className="track">
                      {['compute', 'storage', 'transfer'].map((k) => (
                        <i key={k} style={{ width: (item[k] / max) * 100 + '%' }} />
                      ))}
                    </span>
                    <span className="costprice">{money(item.total)}</span>
                  </button>
                  {row === key && (
                    <div className="rowdetails">
                      {['compute', 'storage', 'transfer'].map((k) => (
                        <span key={k}>
                          {k} <b>{money(item[k])}</b>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                {['Plan', 'Compute', 'Storage', 'Transfer', 'Total'].map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.values(costs).map((c) => (
                <tr key={c.label}>
                  <td>{c.label}</td>
                  {['compute', 'storage', 'transfer', 'total'].map((k) => (
                    <td key={k}>{money(c[k])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="lowest">
        <TrendingDown size={17} />
        <span>
          <b>{costs[cheapest].label}</b> has the lowest base cost at{' '}
          <b>{money(costs[cheapest].total)}/month</b>.
        </span>
      </div>
    </section>
  )
}
const axis = { fontSize: 11, fill: '#64748b' }
function GraphTooltip({ active, payload, label, months = false }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="tooltip">
      <strong>
        {months ? 'Month ' + label : hour(label) + ' · ' + number(row.rps) + ' req/s'}
      </strong>
      {(months
        ? [
            ['Cloud', money(row.cloud)],
            ['On-premise', money(row.onsite)],
          ]
        : [
            ['Needed', row.needed],
            ['Active', row.active],
            ['Fixed', row.peak],
          ]
      ).map(([k, v]) => (
        <div key={k}>
          {k}
          <b>{v}</b>
        </div>
      ))}
      {row.breach && <span className="danger">SLA breach</span>}
    </div>
  )
}
export function Elasticity({ result, w }) {
  const [type, setType] = useState('iaas')
  const s = result[type]
  const cap = type === 'iaas' ? cfg.vms[w.size].capacity : cfg.paas.capacity
  return (
    <section className="panel elastic">
      <div className="flex justify-between items-center gap-2">
        <h2>
          <Activity />
          Elasticity simulator
        </h2>
        <div className="segmented">
          {['iaas', 'paas'].map((k) => (
            <button key={k} aria-pressed={type === k} onClick={() => setType(k)}>
              {k === 'iaas' ? 'IaaS' : 'PaaS'}
            </button>
          ))}
        </div>
      </div>
      <p className="sub">
        24 hours · {cap} req/s per instance · {cfg.target * 100}% target · {cfg.delayHours}h
        scale-up delay
      </p>
      <div className="stats">
        <div>
          <span>Peak instances</span>
          <b>{s.peak}</b>
        </div>
        <div>
          <span>Fixed capacity wasted</span>
          <b>{s.wastePercent}%</b>
        </div>
        <div>
          <span>Monthly savings</span>
          <b className="positive">{money(s.saved)}</b>
        </div>
        <div>
          <span>SLA breach hours</span>
          <b className={s.breachHours.length ? 'danger' : ''}>{s.breachHours.length}</b>
        </div>
      </div>
      <Legend
        items={[
          ['Needed', 'var(--primary)'],
          ['Active', 'var(--aqua)'],
          ['Fixed peak', '#94a3b8'],
          ['SLA breach', '#f25c55'],
        ]}
      />
      <div className="graph">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 750, height: 225 }}
        >
          <ComposedChart data={s.rows} margin={{ left: -18, right: 24, bottom: 0, top: 10 }}>
            <defs>
              <linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#3479ff" stopOpacity=".19" />
                <stop offset="1" stopColor="#3479ff" stopOpacity=".01" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e2e8f0" />
            <XAxis
              dataKey="hour"
              tickFormatter={hour}
              tick={axis}
              axisLine={false}
              tickLine={false}
              tickMargin={10}
              minTickGap={18}
            />
            <YAxis
              tick={axis}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
              domain={[0, s.peak + 1]}
            />
            <Tooltip content={<GraphTooltip />} isAnimationActive={false} />
            <Area
              type="stepAfter"
              dataKey="needed"
              stroke="#2761f3"
              strokeWidth={3}
              fill="url(#areaFill)"
              isAnimationActive={false}
            />
            <Line
              type="stepAfter"
              dataKey="active"
              stroke="#0cb9ac"
              strokeWidth={2.3}
              dot={false}
              strokeDasharray="5 3"
              isAnimationActive={false}
            />
            <ReferenceLine y={s.peak} stroke="#94a3b8" strokeDasharray="6 5" />
            {s.rows
              .filter((r) => r.breach)
              .map((r) => (
                <ReferenceDot
                  key={r.hour}
                  x={r.hour}
                  y={r.active}
                  r={5}
                  stroke="white"
                  strokeWidth={1.5}
                  fill="#f25c55"
                />
              ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <p className="note">
        <Clock3 size={16} />
        <span>
          <b>SLA breaches</b> · {times(s.breachHours)}. Breaches occur when traffic exceeds active
          capacity. The {cfg.target * 100}% utilisation target was missed at{' '}
          {s.targetMissHours.length ? times(s.targetMissHours) : 'no hours'}.
        </span>
      </p>
      <details>
        <summary>
          Hourly breakdown <ChevronDown size={16} />
        </summary>
        <p>
          Planning ahead costs {money(s.plannedCost)} a month in compute, against{' '}
          {money(s.fixedCost)} at the fixed peak. Waiting for traffic to rise costs{' '}
          {money(s.reactiveCost)}, but can leave requests unserved. Savings use planned capacity.
        </p>
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                {['Hour', 'Req/s', 'Needed', 'Active', 'Fixed', 'Status'].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.rows.map((r) => (
                <tr key={r.hour}>
                  <td>{hour(r.hour)}</td>
                  <td>{r.rps}</td>
                  <td>{r.needed}</td>
                  <td>{r.active}</td>
                  <td>{r.peak}</td>
                  <td className={r.breach ? 'danger' : ''}>
                    {r.breach ? 'Breach' : r.targetMiss ? 'Above target' : 'OK'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
export function Optimise({ result }) {
  const [key, setKey] = useState('demand')
  const { mix, costs, servers } = result
  const b = breakEven(key === 'mixed' ? mix.total : costs[key].total, servers)
  return (
    <div className="optimise">
      <section className="panel">
        <h2>
          <Lightbulb />
          Mixed IaaS plan
        </h2>
        <p className="sub">Find the cheapest mix for the selected VM size.</p>
        <div className="quote">
          {money(mix.total)}
          <small> / month</small>
        </div>
        <p>
          Reserve{' '}
          <b>
            {mix.base} {mix.base === 1 ? 'VM' : 'VMs'}
          </b>{' '}
          and cover peaks with {number(mix.extraHours)} on-demand VM-hours each month.
        </p>
        <dl className="lines">
          <div>
            <dt>Reserved compute</dt>
            <dd>{money(mix.reserved)}</dd>
          </div>
          <div>
            <dt>On-demand compute</dt>
            <dd>{money(mix.extra)}</dd>
          </div>
          <div>
            <dt>Storage and transfer</dt>
            <dd>{money(costs.demand.storage + costs.demand.transfer)}</dd>
          </div>
          <div className="positive">
            <dt>Savings vs on-demand</dt>
            <dd>{money(mix.saved)}</dd>
          </div>
        </dl>
      </section>
      <section className="panel">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2>
            <ChartSpline />
            Break-even
          </h2>
          <select
            className="plain"
            aria-label="Cloud plan for break-even"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          >
            {Object.keys(costs)
              .filter((k) => k !== 'onsite')
              .map((k) => (
                <option key={k} value={k}>
                  {LABELS[k]}
                </option>
              ))}
            <option value="mixed">Mixed IaaS</option>
          </select>
        </div>
        <p className="sub">
          {b.month
            ? 'On-premise becomes cheaper in month ' + b.month + '.'
            : 'No on-premise savings within ' + cfg.onsite.months + ' months.'}
        </p>
        <div className="graph smgraph">
          <ResponsiveContainer
            width="100%"
            height="100%"
            minWidth={0}
            initialDimension={{ width: 420, height: 190 }}
          >
            <ComposedChart data={b.months} margin={{ left: 0, right: 16, top: 10 }}>
              <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e2e8f0" />
              <XAxis
                dataKey="month"
                tick={axis}
                axisLine={false}
                tickLine={false}
                ticks={[0, 6, 12, 18, 24, 30, 36].filter((n) => n <= cfg.onsite.months)}
              />
              <YAxis
                tickFormatter={(n) =>
                  n >= 1e7
                    ? (n / 1e7).toFixed(1) + 'Cr'
                    : n >= 1e5
                      ? +(n / 1e5).toFixed(2) + 'L'
                      : Math.round(n / 1000) + 'k'
                }
                tick={axis}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<GraphTooltip months />} isAnimationActive={false} />
              <Line
                strokeWidth={2.5}
                dataKey="cloud"
                dot={false}
                stroke="#2458ea"
                isAnimationActive={false}
              />
              <Line
                strokeWidth={2.5}
                dataKey="onsite"
                dot={false}
                stroke="#8b65ee"
                isAnimationActive={false}
              />
              {b.month && <ReferenceLine x={b.month} stroke="#00a57a" strokeDasharray="4 4" />}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <Legend
          items={[
            ['Cloud', 'var(--primary)'],
            ['On-premise', 'var(--violet)'],
          ]}
        />
        <p className="sub">
          Cumulative INR by month · {servers} {servers === 1 ? 'server' : 'servers'} ·{' '}
          {money(b.upfront)} upfront
        </p>
      </section>
    </div>
  )
}
