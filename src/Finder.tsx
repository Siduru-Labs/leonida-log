import { useMemo, useState } from 'react'
import { areas, encounterCats, encounters, type Encounter } from './content'
import type { Progress } from './progress'
import { has, Tick } from './ui'

type Time = 'any' | 'day' | 'night'
type Who = '' | 'J' | 'L'
type Sort = 'type' | 'cash'
const WHO: Record<string, string> = { J: 'Jason', L: 'Lucia' }

// Rough cash value of a reward, for "biggest payout first". 0 when the reward is not cash.
const cash = (e: Encounter) => {
  const m = e.reward.match(/\$([\d,]+)/)
  return m ? Number(m[1].replace(/,/g, '')) : 0
}

export default function Finder({ p, q, hideDone, toggle }: { p: Progress; q: string; hideDone: boolean; toggle: (id: string) => void }) {
  const [area, setArea] = useState('')
  const [time, setTime] = useState<Time>('any')
  const [who, setWho] = useState<Who>('')
  const [cat, setCat] = useState(-1)
  const [sort, setSort] = useState<Sort>('type')

  // Encounters that fit the time and character right now (area applied separately so the area tiles can show counts).
  const fits = useMemo(() => encounters.filter(e =>
    (time !== 'day' || e.time !== 'night') &&
    (!who || !e.who || e.who === who) &&
    (cat === -1 || e.cat === cat) &&
    has(q, e.name, e.where, e.reward)), [time, who, cat, q])

  const left = (a: string) => fits.filter(e => !p.e[e.id] && (e.areas.includes(a) || e.areas.includes('Anywhere'))).length
  const total = (a: string) => encounters.filter(e => e.areas.includes(a)).length
  const tiles = areas.filter(a => a !== 'Anywhere').map(a => ({ a, left: fits.filter(e => !p.e[e.id] && e.areas.includes(a)).length, total: total(a) }))
  const top = [...tiles].filter(t => t.left).sort((x, y) => y.left - x.left).slice(0, 3)

  const list = fits
    .filter(e => !area || e.areas.includes(area) || e.areas.includes('Anywhere'))
    .filter(e => !(hideDone && p.e[e.id]))
    .sort((a, b) => sort === 'cash' ? cash(b) - cash(a) : 0)
  const doneAll = encounters.filter(e => p.e[e.id]).length

  const item = (e: Encounter) => (
    <li key={e.id} className={p.e[e.id] ? 'done' : ''}>
      <Tick on={!!p.e[e.id]} onClick={() => toggle(e.id)} label={e.name} />
      <div>
        <div className="name">{e.name}
          {e.time === 'night' && <span className="tag night">Night</span>}
          {e.who && <span className={'tag ' + e.who}>{WHO[e.who]} only</span>}
        </div>
        <div className="muted small">📍 {e.where}{e.reward && <> · <b>{e.reward}</b></>}</div>
        {e.unlock && !e.where.includes(e.unlock) && <div className="muted small">🔓 {e.unlock}</div>}
      </div>
    </li>
  )

  return (
    <>
      <section className="panel finder">
        <h2>Encounter finder <span className="count">{doneAll}/{encounters.length} found</span></h2>
        <div className="filters">
          <Seg label="Time in game" value={time} set={setTime} opts={[['any', 'Any time'], ['day', 'Daytime'], ['night', 'Night']]} />
          <Seg label="Playing as" value={who} set={setWho} opts={[['', 'Either'], ['J', 'Jason'], ['L', 'Lucia']]} />
          <Seg label="Order" value={sort} set={setSort} opts={[['type', 'By type'], ['cash', 'Biggest cash first']]} />
        </div>
        {top.length > 0 && (
          <p className="best">Best places to roam now: {top.map((t, i) => <span key={t.a}>{i > 0 && ', '}<button className="link" onClick={() => setArea(t.a)}>{t.a}</button> ({t.left} left)</span>)}</p>
        )}
        <div className="areas" role="group" aria-label="Area">
          <button className={'area' + (area === '' ? ' on' : '')} onClick={() => setArea('')}><b>All areas</b><span>{fits.filter(e => !p.e[e.id]).length} left</span></button>
          {tiles.map(t => (
            <button key={t.a} className={'area' + (area === t.a ? ' on' : '') + (t.left ? '' : ' clear')} onClick={() => setArea(area === t.a ? '' : t.a)} aria-pressed={area === t.a}>
              <b>{t.a}</b><span>{t.left ? `${t.left} left` : 'All found'}</span>
              <i className="track"><i style={{ width: Math.round(100 * (t.total - t.left) / Math.max(1, t.total)) + '%' }} /></i>
            </button>
          ))}
        </div>
        <p className="muted small">Areas come from where players have reported each encounter. "Daytime" hides night-only ones; encounters with no time noted can happen any time. {area && <>Showing {area} plus encounters that can happen anywhere ({left(area)} left).</>}</p>
      </section>

      <div className="chips" role="group" aria-label="Encounter type">
        <button className={cat === -1 ? 'on' : ''} onClick={() => setCat(-1)}>All types</button>
        {encounterCats.map((c, i) => <button key={c} className={cat === i ? 'on' : ''} onClick={() => setCat(i)}>{c}</button>)}
      </div>

      {!list.length && <p className="muted">Nothing left here with these filters.</p>}
      {sort === 'cash'
        ? <ul className="items">{list.map(item)}</ul>
        : encounterCats.map((c, ci) => {
          const sub = list.filter(e => e.cat === ci)
          if (!sub.length) return null
          return (
            <section key={c} className="chapter">
              <h2>{c} <span className="count">{encounters.filter(e => e.cat === ci && p.e[e.id]).length}/{encounters.filter(e => e.cat === ci).length}</span></h2>
              <ul className="items">{sub.map(item)}</ul>
            </section>
          )
        })}
    </>
  )
}

function Seg<T extends string>({ label, value, set, opts }: { label: string; value: T; set: (v: T) => void; opts: [T, string][] }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      <span className="muted small">{label}</span>
      <div>{opts.map(([v, t]) => <button key={v} role="radio" aria-checked={value === v} className={value === v ? 'on' : ''} onClick={() => set(v)}>{t}</button>)}</div>
    </div>
  )
}
