import { useState } from 'react'
import {
  SlidersHorizontal,
  RotateCcw,
  GraduationCap,
  ChevronDown,
  Utensils,
  FlaskConical,
  Globe,
  Users,
  HardDrive,
  ArrowUpFromLine,
  Pencil,
  Cpu,
  Check,
} from 'lucide-react'
import { PRESETS, SYSTEM } from '../lib/config.mjs'
import { hour, number } from '../lib/format.mjs'

function Numeric({ label, icon: Icon, suffix, value, onChange, min = 0, step = 'any' }) {
  return (
    <label className="field">
      {label}
      <span className="inputbox">
        <Icon size={17} />
        <input
          aria-label={label}
          type="number"
          step={step}
          min={min}
          max="10000000"
          value={value}
          onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
        />
        {suffix && <span>{suffix}</span>}
      </span>
    </label>
  )
}
function Toggle({ checked, onChange, children }) {
  return (
    <button
      type="button"
      className="toggle"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{children}</span>
      <i />
    </button>
  )
}
export function TrafficBars({ traffic }) {
  const [focus, setFocus] = useState(null)
  const max = Math.max(1, ...traffic)
  return (
    <div className="curve" onMouseLeave={() => setFocus(null)}>
      <div
        className="bars"
        role="img"
        aria-label={'Hourly requests per second, midnight onward: ' + traffic.join(', ')}
      >
        {traffic.map((v, i) => (
          <span key={i} onMouseEnter={() => setFocus(i)} className={focus === i ? 'hot' : ''}>
            <b style={{ height: Math.max(2, (v / max) * 100) + '%' }} />
          </span>
        ))}
      </div>
      {focus !== null && (
        <span className="bar-tooltip">
          {hour(focus)} · {number(traffic[focus])} req/s
        </span>
      )}
      <div className="ticks">
        {['00', '06', '12', '18', '23'].map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  )
}
export function Workload({ w, update, reset, open, problem }) {
  const idx = PRESETS.findIndex((p) => p.traffic.join() === w.traffic.join())
  const PresetIcon = [GraduationCap, Utensils, FlaskConical, Globe][idx] || SlidersHorizontal
  return (
    <aside className="panel workload">
      <div className="flex items-center justify-between">
        <h2>
          <SlidersHorizontal />
          Workload
        </h2>
        <button className="textbtn reset" onClick={() => reset(0)}>
          <RotateCcw size={15} />
          Reset
        </button>
      </div>
      <label className="field">
        Workload preset
        <span className="inputbox selectbox">
          <PresetIcon size={19} />
          <select value={idx} onChange={(e) => reset(+e.target.value)}>
            {idx < 0 && (
              <option value="-1" disabled>
                Custom traffic
              </option>
            )}
            {PRESETS.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </span>
      </label>
      <div>
        <div className="flex justify-between items-center gap-1">
          <span className="field">
            Hourly traffic <small>(req/s)</small>
          </span>
          <button className="textbtn" onClick={() => open('traffic')}>
            <Pencil size={14} />
            Edit
          </button>
        </div>
        <TrafficBars traffic={w.traffic} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Numeric
          label="Users"
          min={1}
          step="1"
          icon={Users}
          value={w.users}
          onChange={(users) => update({ users })}
        />
        <label className="field">
          IaaS VM size
          <span className="inputbox selectbox">
            <Cpu size={16} />
            <select value={w.size} onChange={(e) => update({ size: e.target.value })}>
              {Object.entries(SYSTEM.vms).map(([key, vm]) => (
                <option key={key} value={key}>
                  {vm.name}
                </option>
              ))}
            </select>
            <ChevronDown size={15} />
          </span>
        </label>
        <Numeric
          label="Storage"
          icon={HardDrive}
          suffix="GB"
          value={w.storageGB}
          onChange={(storageGB) => update({ storageGB })}
        />
        <Numeric
          label="Data out"
          icon={ArrowUpFromLine}
          suffix="GB"
          value={w.dataOutGB}
          onChange={(dataOutGB) => update({ dataOutGB })}
        />
      </div>
      <div className="switches">
        <Toggle checked={w.osControl} onChange={(osControl) => update({ osControl })}>
          OS-level control
        </Toggle>
        <Toggle checked={w.onCampus} onChange={(onCampus) => update({ onCampus })}>
          Keep data on campus
        </Toggle>
        <Toggle checked={w.community} onChange={(community) => update({ community })}>
          Shared by institutions
        </Toggle>
      </div>
      {problem && (
        <p role="alert" className="error">
          {problem}
        </p>
      )}
    </aside>
  )
}
export function TrafficEditor({ traffic, apply, close }) {
  const [values, setValues] = useState(traffic)
  const [paste, setPaste] = useState('')
  const [error, setError] = useState('')
  const valid = (a) =>
    a.length === 24 && a.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000000)
  function usePasted() {
    const next = paste
      .trim()
      .replace(/^\[|\]$/g, '')
      .split(/[,\s]+/)
      .map(Number)
    if (!valid(next))
      return setError('Paste 24 numbers between 0 and 1,000,000, separated by commas or spaces.')
    setValues(next)
    setPaste('')
    setError('')
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid(values)) return setError('Fill all 24 hours with valid values.')
        apply(values)
        close()
      }}
    >
      <p>Requests per second for each hour. This day repeats for {SYSTEM.days} days.</p>
      <TrafficBars traffic={values.map((v) => Number(v) || 0)} />
      <div className="hour-grid">
        {values.map((v, i) => (
          <label className="field" key={i}>
            {hour(i)}
            <input
              type="number"
              min="0"
              max="1000000"
              step="any"
              required
              value={v}
              onChange={(e) =>
                setValues(
                  values.map((x, j) =>
                    j === i ? (e.target.value === '' ? '' : Number(e.target.value)) : x,
                  ),
                )
              }
            />
          </label>
        ))}
      </div>
      <div className="paste-row">
        <input
          aria-label="Paste traffic"
          placeholder="Paste 24 values"
          value={paste}
          onChange={(e) => setPaste(e.target.value)}
        />
        <button type="button" className="btn" disabled={!paste} onClick={usePasted}>
          Fill hours
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={close}>
          Cancel
        </button>
        <button className="btn primary" disabled={!!paste.trim()}>
          <Check size={17} />
          Apply traffic
        </button>
      </div>
    </form>
  )
}
