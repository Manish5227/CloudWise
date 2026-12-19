'use client'
import { useEffect, useRef, useState } from 'react'
import {
  Calculator,
  FolderOpen,
  ArrowRightLeft,
  BookOpen,
  ChevronDown,
  Download,
  Bookmark,
  X,
  ReceiptText,
  Cloud,
  OctagonAlert,
} from 'lucide-react'
import { PRESETS } from '../lib/config.mjs'
import { estimate } from '../lib/estimate.mjs'
import { save, load, recent, remember } from '../lib/scenarios.mjs'
import { Brand } from './Brand'
import { Guide, RateCard } from './Guide'
import { SaveForm, Library, Compare, CopyLink } from './Scenarios'
import { Workload, TrafficEditor } from './Inputs'
import { CostPanel, Elasticity, Recommendation, Optimise } from './Results'

const pages = [
  [
    'Estimator',
    Calculator,
    'Cost estimator',
    'Compare cloud plans and simulate scaling for your workload.',
  ],
  ['Scenarios', FolderOpen, 'Saved scenarios', 'Revisit an estimate or open a shared workload.'],
  [
    'Compare',
    ArrowRightLeft,
    'Compare workloads',
    'See how requirements change costs and capacity.',
  ],
  ['How we decide', BookOpen, 'How we decide', 'Follow the rules behind each recommendation.'],
]
const titles = {
  traffic: 'Edit hourly traffic',
  save: 'Save scenario',
  rates: 'ABES Cloud rate card',
}

function Modal({ type, close, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    const d = dialog.current
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-labelledby="modal-title"
      ref={dialog}
      onCancel={close}
      onClick={(e) => {
        if (e.target === dialog.current) close()
      }}
    >
      <div className="modal-body">
        <div className="flex items-center justify-between gap-3">
          <h2 id="modal-title">{titles[type]}</h2>
          <button className="close" aria-label="Close" onClick={close}>
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export default function Dashboard({ mode = 'local', scenarioId = null, standalone = false }) {
  const [page, setPage] = useState('Estimator')
  const [w, setW] = useState(PRESETS[0])
  const [snapshot, setSnapshot] = useState(null)
  const [modal, setModal] = useState('')
  const [list, setList] = useState([])
  const [compareId, setCompareId] = useState('')
  const [fetching, setFetching] = useState(!!scenarioId)
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState('')
  let result, problem
  try {
    result = estimate(w)
  } catch (e) {
    problem = e.message
  }
  const activePage = pages.find((p) => p[0] === page)
  function go(name, id = '') {
    setPage(name)
    setCompareId(id)
    setModal('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  function markSaved(row) {
    setSnapshot(row)
    setList(remember(mode, row, recent(mode)))
  }
  function changePath(path) {
    if (!standalone && location.pathname !== path) window.history.replaceState(null, '', path)
  }
  function update(values, replace = false) {
    setW((prev) => (replace ? values : { ...prev, ...values }))
    setNotice('')
    if (snapshot) {
      setSnapshot(null)
      changePath('/')
    }
  }
  function open(id) {
    setFetching(true)
    setNotice('')
    load(mode, id)
      .then((row) => {
        setW(row.workload)
        markSaved(row)
        changePath('/scenario/' + id)
        go('Estimator')
      })
      .catch((e) => {
        setNotice(e.message)
        changePath('/')
      })
      .finally(() => setFetching(false))
  }
  useEffect(() => {
    setList(recent(mode))
    if (scenarioId) open(scenarioId)
  }, [mode, scenarioId])
  async function store(name) {
    const row = await save(mode, name, w)
    markSaved(row)
    changePath('/scenario/' + row.id)
    return row
  }
  async function pdf() {
    setExporting(true)
    try {
      const { download } = await import('../lib/report.mjs')
      download(snapshot?.name || w.name || 'Custom workload', w, result)
    } catch {
      setNotice('PDF export failed. Reload and try again.')
    } finally {
      setExporting(false)
    }
  }
  function close() {
    setModal('')
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="wordmark" onClick={() => go('Estimator')} aria-label="CloudWise home">
            <Brand />
          </button>
          <nav aria-label="Workspace">
            {pages.map(([name, Icon]) => (
              <button
                key={name}
                onClick={() => go(name)}
                aria-current={page === name ? 'page' : undefined}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <button className="ratebtn" onClick={() => setModal('rates')}>
            <ReceiptText size={16} />
            <span>Rate card</span>
            <ChevronDown size={14} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="pageheading">
          <div>
            <h1>{activePage[2]}</h1>
            <p>
              {page === 'Estimator' && snapshot
                ? 'Saved snapshot · ' + snapshot.name
                : activePage[3]}
            </p>
          </div>
          {page === 'Estimator' && (
            <div className="flex flex-wrap gap-2.5">
              {snapshot && mode === 'cloud' && <CopyLink id={snapshot.id} />}
              <button className="btn" disabled={!result || fetching || exporting} onClick={pdf}>
                <Download />
                {exporting ? 'Exporting…' : 'Export PDF'}
              </button>
              <button
                className="btn primary"
                disabled={!result || fetching}
                onClick={() => setModal('save')}
              >
                <Bookmark />
                Save scenario
              </button>
            </div>
          )}
        </div>
        {(notice || mode === 'missing') && (
          <p role="alert" className="warning">
            <OctagonAlert size={18} />
            {notice ||
              'Cloud saving is unavailable. The Vercel project needs its Supabase settings.'}
          </p>
        )}
        {fetching ? (
          <div className="panel empty" role="status">
            Loading scenario…
          </div>
        ) : page === 'Estimator' ? (
          <>
            <div className="workspace-grid">
              <Workload
                w={w}
                reset={(index) => update(PRESETS[index], true)}
                update={update}
                open={setModal}
                problem={problem}
              />
              <div className="results">
                {result ? (
                  <>
                    <Recommendation result={result} explain={() => go('How we decide')} />
                    <CostPanel result={result} />
                  </>
                ) : (
                  <div className="panel empty">
                    <Calculator size={32} />
                    <h3>Check your workload</h3>
                    <p>{problem}</p>
                  </div>
                )}
              </div>
            </div>
            {result && (
              <>
                <Elasticity result={result} w={w} />
                <Optimise result={result} />
              </>
            )}
          </>
        ) : page === 'Scenarios' ? (
          <Library
            list={list}
            mode={mode}
            go={go}
            open={open}
            compare={(id) => go('Compare', id)}
          />
        ) : page === 'Compare' ? (
          <Compare mode={mode} list={list} selected={compareId} />
        ) : (
          <Guide result={result} />
        )}
      </main>
      <footer className="wrap">
        <span>
          <Cloud size={16} />
          ABES Cloud · Simulated prices in INR
        </span>
        <span>
          {mode === 'cloud'
            ? 'Share only fictional workloads'
            : mode === 'missing'
              ? 'Storage not configured'
              : 'Local preview · Saves stay on this device'}
        </span>
      </footer>
      {modal && (
        <Modal type={modal} close={close}>
          {modal === 'traffic' ? (
            <TrafficEditor
              traffic={w.traffic}
              apply={(traffic) => update({ traffic, name: 'Custom workload' })}
              close={close}
            />
          ) : modal === 'save' ? (
            <SaveForm
              mode={mode}
              defaultName={snapshot ? snapshot.name + ' copy' : w.name || 'Custom workload'}
              close={close}
              onSave={store}
            />
          ) : (
            <RateCard />
          )}
        </Modal>
      )}
    </>
  )
}
