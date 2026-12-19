import { useState } from 'react'
import {
  Bookmark,
  Check,
  Copy,
  ArrowUpRight,
  FolderOpen,
  Link2,
  ArrowRightLeft,
  Plus,
} from 'lucide-react'
import { estimate } from '../lib/estimate.mjs'
import { money, number, times } from '../lib/format.mjs'
import { PRESETS, SYSTEM } from '../lib/config.mjs'
import { parseID, load } from '../lib/scenarios.mjs'

export function CopyLink({ id }) {
  const [copied, setCopied] = useState(false)
  const [fallback, setFallback] = useState(false)
  const value = typeof window !== 'undefined' ? window.location.origin + '/scenario/' + id : ''
  return (
    <span className="copyfield">
      <button
        className="btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setCopied(true)
            setTimeout(() => setCopied(false), 2400)
          } catch {
            setFallback(true)
          }
        }}
      >
        {copied ? <Check size={16} /> : <Copy size={16} />}
        {copied ? 'Copied' : 'Copy link'}
      </button>
      {fallback && (
        <input
          readOnly
          aria-label="Scenario URL"
          onFocus={(e) => e.target.select()}
          value={value}
        />
      )}
    </span>
  )
}
export function SaveForm({ mode, defaultName, onSave, close }) {
  const [name, setName] = useState(defaultName)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(null)
  function submit(e) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    onSave(name)
      .then(setSaved)
      .catch((e) => setError(e.message))
      .finally(() => setBusy(false))
  }
  if (saved)
    return (
      <div>
        <p className="success">
          <Check /> {saved.name} saved {mode === 'cloud' ? 'to the cloud' : 'in this browser'}.
        </p>
        {mode === 'cloud' && (
          <input
            className="wide"
            aria-label="Shareable link"
            value={location.origin + '/scenario/' + saved.id}
            readOnly
            onFocus={(e) => e.target.select()}
          />
        )}
        <div className="actions">
          {mode === 'cloud' && <CopyLink id={saved.id} />}
          <button className="btn primary" onClick={close}>
            Done
          </button>
        </div>
      </div>
    )
  return (
    <form onSubmit={submit}>
      <p>
        {mode === 'cloud'
          ? 'Anyone with the link can view this snapshot. Use fictional data only.'
          : mode === 'missing'
            ? 'Supabase is not configured. Add both environment variables and redeploy.'
            : 'Local preview only. Scenarios stay in this browser. Cloud links require Supabase.'}
      </p>
      <label className="field">
        Scenario name
        <input
          className="wide"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Name your scenario"
        />
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={close}>
          Cancel
        </button>
        <button className="btn primary" disabled={busy || !name.trim() || mode === 'missing'}>
          <Bookmark size={16} />
          {busy ? 'Saving…' : mode === 'cloud' ? 'Save to cloud' : 'Save locally'}
        </button>
      </div>
    </form>
  )
}
export function Library({ mode, list, go, open, compare }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  return (
    <section className="panel library">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>
          <FolderOpen />
          Recent scenarios
        </h2>
        <button className="btn" onClick={() => go('Estimator')}>
          <Plus size={16} />
          Back to estimator
        </button>
      </div>
      <p>
        {mode === 'cloud'
          ? 'This device remembers the last 50 links you saved or opened. Paste a link to add another.'
          : 'Local preview · Saved workloads are only accessible in this browser.'}
      </p>
      {mode === 'cloud' && (
        <form
          className="paste-row"
          onSubmit={(e) => {
            e.preventDefault()
            try {
              open(parseID(url))
            } catch (e) {
              setError(e.message)
            }
          }}
        >
          <input
            aria-label="Scenario URL"
            placeholder="Paste a link or scenario ID"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button className="btn" disabled={!url.trim()}>
            <Link2 size={16} />
            Open link
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!list.length ? (
        <div className="empty">
          <Bookmark size={32} />
          <h3>No saved scenarios yet</h3>
          <p>Choose a preset, adjust your workload and save a snapshot.</p>
          <button className="btn primary" onClick={() => go('Estimator')}>
            Open estimator
          </button>
        </div>
      ) : (
        list.map((row) => (
          <article key={row.id}>
            <div>
              <h3>{row.name}</h3>
              <small>
                {new Date(row.createdAt).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </small>
            </div>
            <div className="flex flex-wrap gap-2">
              {mode === 'cloud' && <CopyLink id={row.id} />}
              <button className="btn" onClick={() => compare(row.id)}>
                <ArrowRightLeft size={16} />
                Compare
              </button>
              <button className="btn primary" onClick={() => open(row.id)}>
                Open
                <ArrowUpRight size={16} />
              </button>
            </div>
          </article>
        ))
      )}
    </section>
  )
}
export function Compare({ list, mode, selected }) {
  const options = [...list, ...PRESETS.map((p, i) => ({ name: p.name + ' (preset)', id: 'p' + i }))]
  const [values, setValues] = useState([
    selected || options[0].id,
    options.find((o) => o.id !== (selected || options[0].id)).id,
  ])
  const [pair, setPair] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function compare() {
    setError('')
    setBusy(true)
    try {
      const data = await Promise.all(
        values.map(async (id) => {
          const row = id.startsWith('p')
            ? { name: PRESETS[+id[1]].name, workload: PRESETS[+id[1]] }
            : await load(mode, id)
          const w = row.workload
          const r = estimate(w)
          return {
            name: row.name,
            rows: {
              Recommended: r.recommendation.service + ' · ' + r.recommendation.deployment,
              Users: number(w.users),
              'Storage / out': w.storageGB + ' / ' + w.dataOutGB + ' GB',
              'Peak req/s': Math.max(...w.traffic),
              'VM size': SYSTEM.vms[w.size].name,
              'OS control': w.osControl ? 'Yes' : 'No',
              'On campus': w.onCampus ? 'Yes' : 'No',
              Shared: w.community ? 'Yes' : 'No',
              ...Object.fromEntries(Object.values(r.costs).map((c) => [c.label, money(c.total)])),
              'Mixed IaaS': money(r.mix.total),
              'IaaS savings': money(r.iaas.saved),
              'IaaS breach hours': times(r.iaas.breachHours),
            },
          }
        }),
      )
      setPair(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="panel compare">
      <h2>
        <ArrowRightLeft />
        Compare scenarios
      </h2>
      <p>Choose two snapshots or try the built-in presets. Prices are monthly in INR.</p>
      <div className="selection">
        {values.map((id, i) => (
          <label className="field" key={i}>
            Scenario {i === 0 ? 'A' : 'B'}
            <select
              className="plain"
              value={id}
              onChange={(e) => {
                setValues(values.map((v, j) => (i === j ? e.target.value : v)))
                setPair([])
              }}
            >
              {options.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                  {o.id.length > 3 ? ' · ' + o.id.slice(0, 6) : ''}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button
          className="btn primary"
          onClick={compare}
          disabled={busy || values[0] === values[1]}
        >
          {busy ? 'Loading…' : 'Compare costs'}
        </button>
      </div>
      {values[0] === values[1] && <p>Choose two different scenarios.</p>}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {pair.length === 2 && (
        <div className="scroll-table">
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>{pair[0].name}</th>
                <th>{pair[1].name}</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(pair[0].rows).map((k) => (
                <tr key={k}>
                  <td>{k}</td>
                  <td>{pair[0].rows[k]}</td>
                  <td>{pair[1].rows[k]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
