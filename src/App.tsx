import { useEffect, useMemo, useState } from 'react'
import { chapters, checklist, encounters, groups, missions, side, type Mission, type Row, type Side } from './content'
import Finder from './Finder'
import ImportStats from './ImportStats'
import { pageOf, PAGES, SITE, viewAt, type View } from './pages'
import { clean, useProgress, useSession, type Progress, type SyncState } from './progress'
import { providers, supabase } from './supabase'
import { has, Tick } from './ui'

const WHO: Record<string, string> = { J: 'Jason', L: 'Lucia' }
const PROVIDER_NAMES: Record<string, string> = { google: 'Google', discord: 'Discord', twitch: 'Twitch', github: 'GitHub', apple: 'Apple' }

const pct = (n: number) => Math.round(n * 100)
const fmt = (r: Row, n: number) => (r.money ? '$' : '') + n.toLocaleString('en-US')
const frac = (p: Progress, r: Row) => Math.min(1, (p.c[r.id] ?? 0) / r.target)

function usePref<T>(key: string, init: T) {
  const [v, setV] = useState<T>(() => { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init } catch { return init } })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* ignore */ } }, [key, v])
  return [v, setV] as const
}

export default function App({ initialView }: { initialView: View }) {
  const { session, ready } = useSession()
  const prog = useProgress(session)
  const { p } = prog
  const [view, setView] = useState<View>(initialView)
  const [spoil, setSpoil] = usePref('gta6web-spoil', false)
  const [hideDone, setHideDone] = usePref('gta6web-hide', false)
  const [q, setQ] = useState('')
  const [signIn, setSignIn] = useState(false)
  const [importing, setImporting] = useState(false)
  const [undo, setUndo] = useState<{ msg: string; prev: Progress } | null>(null)
  useEffect(() => { if (!undo) return; const t = window.setTimeout(() => setUndo(null), 8000); return () => window.clearTimeout(t) }, [undo])

  // "I'm up to here": every story mission before this one is done. null = the whole story is done.
  const upTo = (m: Mission | null) => {
    const idx = m ? missions.indexOf(m) : missions.length
    const ids = missions.slice(0, idx).map(x => x.id)
    const added = ids.filter(id => !p.m[id]).length
    setUndo({ msg: added ? `Marked ${added} mission${added === 1 ? '' : 's'} done${m ? ` before ${m.name}` : ''}.` : 'Nothing new to mark.', prev: p })
    prog.markMany(ids, true)
  }
  const applyCounts = (counts: Record<string, number>) => {
    setUndo({ msg: `Updated ${Object.keys(counts).length} checklist row${Object.keys(counts).length === 1 ? '' : 's'} from your screenshot.`, prev: p })
    prog.setCounts(counts)
  }

  const stats = useMemo(() => {
    const story = missions.filter(m => p.m[m.id]).length
    const sideDone = side.filter(s => p.m[s.id]).length
    const enc = encounters.filter(e => p.e[e.id]).length
    const full = checklist.reduce((a, r) => a + frac(p, r), 0) / checklist.length
    const next = missions.find(m => !p.m[m.id])
    return { story, sideDone, enc, full, next }
  }, [p])

  // Every section has its own URL; the back and forward buttons move between them.
  const page = pageOf(view)
  const go = (v: View) => {
    const { path } = pageOf(v)
    if (path !== window.location.pathname) window.history.pushState(null, '', path)
    setView(v); setQ(''); window.scrollTo({ top: 0 })
  }
  const link = (v: View) => ({
    href: pageOf(v).path,
    onClick: (e: React.MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return // let the browser open a new tab
      e.preventDefault(); go(v)
    },
  })
  useEffect(() => {
    const back = () => { setView(viewAt(window.location.pathname)); setQ('') }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])
  useEffect(() => {
    document.title = page.title
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', SITE + page.path)
  }, [page])

  return (
    <>
      <header className="top">
        <div className="wrap bar">
          <a className="brand" {...link('home')}><span className="sun" />Leonida Log</a>
          <Account session={session} ready={ready} sync={prog.sync} onSignIn={() => setSignIn(true)} onSignOut={prog.signOutLocal} />
        </div>
        <nav className="wrap tabs" aria-label="Sections">
          {PAGES.map(({ view: v, label }) => <a key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} {...link(v)}>{label}</a>)}
        </nav>
      </header>

      <main className="wrap">
        {view !== 'home' && <div className="head"><h1>{page.h1}</h1>{page.intro && <p className="muted">{page.intro}</p>}</div>}
        {view !== 'home' && (
          <div className="tools">
            <input type="search" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search this section" />
            {(view === 'story' || view === 'side') && <label className="sw"><input type="checkbox" checked={spoil} onChange={e => setSpoil(e.target.checked)} /> Show spoilers</label>}
            {view !== 'checklist' && <label className="sw"><input type="checkbox" checked={hideDone} onChange={e => setHideDone(e.target.checked)} /> Hide done</label>}
          </div>
        )}
        {view === 'home' && <Home stats={stats} go={go} signedIn={!!session} canSignIn={!!supabase} onSignIn={() => setSignIn(true)} p={p} replace={prog.replace} reset={prog.reset} upTo={upTo} onImport={() => setImporting(true)} />}
        {view === 'story' && <Story p={p} q={q.trim().toLowerCase()} spoil={spoil} hideDone={hideDone} toggle={id => prog.toggle('m', id)} markMany={prog.markMany} next={stats.next} upTo={upTo} />}
        {view === 'side' && <SideList p={p} q={q.trim().toLowerCase()} spoil={spoil} hideDone={hideDone} toggle={id => prog.toggle('m', id)} />}
        {view === 'checklist' && <Checklist p={p} q={q.trim().toLowerCase()} setCount={prog.setCount} onImport={() => setImporting(true)} />}
        {view === 'encounters' && <Finder p={p} q={q.trim().toLowerCase()} hideDone={hideDone} toggle={id => prog.toggle('e', id)} />}
      </main>

      <footer className="wrap foot">
        Fan-made and free. Not affiliated with Rockstar Games or Take-Two. Mission list and tips are compiled from community launch guides
        (GTA Scoop, PowerPyx, ExitLag, meowDB) and may change with game updates. "Checked tip" means a guide or patch note confirms it; "Our tip" is general advice.
      </footer>

      {signIn && <SignIn onClose={() => setSignIn(false)} />}
      {importing && <ImportStats p={p} apply={applyCounts} onClose={() => setImporting(false)} />}
      {undo && <div className="toast" role="status">{undo.msg} <button className="link" onClick={() => { prog.replace(undo.prev); setUndo(null) }}>Undo</button></div>}
    </>
  )
}

function Account({ session, ready, sync, onSignIn, onSignOut }: { session: ReturnType<typeof useSession>['session']; ready: boolean; sync: SyncState; onSignIn: () => void; onSignOut: () => void }) {
  if (!supabase) return <span className="sync">Saved in this browser</span>
  if (!ready) return null
  if (!session) return <button className="btn" onClick={onSignIn}>Sign in to sync</button>
  const label = { local: '', loading: 'Loading…', saving: 'Saving…', saved: 'Synced', error: 'Sync failed, retrying on next change' }[sync]
  const name = session.user.user_metadata?.full_name || session.user.user_metadata?.name || session.user.email || 'Player'
  return (
    <div className="acct">
      <span className={'sync ' + sync}>{label}</span>
      <span className="who" title={name}>{name}</span>
      <button className="btn ghost" onClick={async () => { await supabase!.auth.signOut(); onSignOut() }}>Sign out</button>
    </div>
  )
}

function SignIn({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const redirectTo = window.location.origin
  const oauth = async (provider: string) => {
    const { error } = await supabase!.auth.signInWithOAuth({ provider: provider as never, options: { redirectTo } })
    if (error) setMsg(error.message)
  }
  const magic = async (e: React.FormEvent) => {
    e.preventDefault()
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo } })
    setMsg(error ? error.message : 'Check your inbox for a sign-in link.')
  }
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="si-t" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="card">
        <h2 id="si-t">Sign in to save your progress</h2>
        <p className="muted">Your ticks follow you to any device. Anything you ticked before signing in is kept.</p>
        {providers.map(pr => <button key={pr} className={'btn wide ' + pr} onClick={() => oauth(pr)}>Continue with {PROVIDER_NAMES[pr] ?? pr}</button>)}
        <form onSubmit={magic} className="mail">
          <input type="email" required placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} aria-label="Email" />
          <button className="btn">Email me a link</button>
        </form>
        {msg && <p className="msg">{msg}</p>}
        <button className="btn ghost wide" onClick={onClose}>Not now</button>
      </div>
    </div>
  )
}

function Meter({ label, value, detail, onClick }: { label: string; value: number; detail: string; onClick?: () => void }) {
  return (
    <button className="meter" onClick={onClick}>
      <span className="ml">{label}</span>
      <span className="mv">{pct(value)}%</span>
      <span className="track"><span style={{ width: pct(value) + '%' }} /></span>
      <span className="md">{detail}</span>
    </button>
  )
}

function Home({ stats, go, signedIn, canSignIn, onSignIn, p, replace, reset, upTo, onImport }: {
  stats: { story: number; sideDone: number; enc: number; full: number; next?: Mission }; go: (v: View) => void
  signedIn: boolean; canSignIn: boolean; onSignIn: () => void; p: Progress; replace: (d: Progress) => void; reset: () => void
  upTo: (m: Mission | null) => void; onImport: () => void
}) {
  const [at, setAt] = useState('')
  const [code, setCode] = useState('')
  const [note, setNote] = useState('')
  const exportCode = () => { const c = btoa(JSON.stringify(p)); navigator.clipboard?.writeText(c); setCode(c); setNote('Backup code copied.') }
  const importCode = () => { try { replace(clean(JSON.parse(atob(code.trim())))); setNote('Progress restored.') } catch { setNote('That code did not work.') } }
  return (
    <>
      <section className="hero">
        <h1>{pageOf('home').h1}</h1>
        {stats.next
          ? <p>Next story mission: <b>{stats.next.name}</b> ({chapters[stats.next.ch].n}). <button className="link" onClick={() => go('story')}>Open the guide</button></p>
          : <p><b>Story complete.</b> Time to hunt random encounters and the 100% list.</p>}
        {canSignIn && !signedIn && <p className="muted">Playing on more than one device? <button className="link" onClick={onSignIn}>Sign in</button> to keep your progress in sync.</p>}
      </section>
      <div className="meters">
        <Meter label="Story" value={stats.story / missions.length} detail={`${stats.story} of ${missions.length} missions`} onClick={() => go('story')} />
        <Meter label="Random encounters" value={stats.enc / encounters.length} detail={`${stats.enc} of ${encounters.length} found`} onClick={() => go('encounters')} />
        <Meter label="Side & activities" value={stats.sideDone / side.length} detail={`${stats.sideDone} of ${side.length} done`} onClick={() => go('side')} />
        <Meter label="100% estimate" value={stats.full} detail="Each checklist row weighted equally" onClick={() => go('checklist')} />
      </div>
      <section className="panel quick">
        <h2>Catch up fast</h2>
        <p className="muted">Skip the ticking. Pick the mission you are on and everything before it is marked done, or read your counts from a screenshot.</p>
        <div className="row">
          <select value={at} onChange={e => setAt(e.target.value)} aria-label="The story mission you are on now">
            <option value="">I'm currently on…</option>
            {chapters.map((c, ci) => {
              const list = missions.filter(m => m.ch === ci)
              return list.length ? <optgroup key={ci} label={`${c.n}: ${c.title}`}>{list.map(m => <option key={m.id} value={m.id}>{m.no}. {m.name}</option>)}</optgroup> : null
            })}
            <option value="all">I finished the story</option>
          </select>
          <button className="btn" disabled={!at} onClick={() => { upTo(at === 'all' ? null : missions.find(m => m.id === at)!); setAt('') }}>Mark everything before it done</button>
        </div>
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn ghost" onClick={onImport}>📷 Fill the 100% checklist from a screenshot</button>
        </div>
      </section>
      <section className="panel">
        <h2>Backup and restore</h2>
        <p className="muted">Move progress between browsers without an account, or keep a copy.</p>
        <div className="row">
          <button className="btn ghost" onClick={exportCode}>Copy backup code</button>
          <input value={code} onChange={e => setCode(e.target.value)} placeholder="Paste a backup code" aria-label="Backup code" />
          <button className="btn ghost" onClick={importCode} disabled={!code}>Restore</button>
          <button className="btn danger" onClick={() => { if (window.confirm('Clear all your progress?')) reset() }}>Reset all</button>
        </div>
        {note && <p className="msg">{note}</p>}
      </section>
    </>
  )
}

function Story({ p, q, spoil, hideDone, toggle, markMany, next, upTo }: { p: Progress; q: string; spoil: boolean; hideDone: boolean; toggle: (id: string) => void; markMany: (ids: string[], on: boolean) => void; next?: Mission; upTo: (m: Mission | null) => void }) {
  const idx = next ? missions.indexOf(next) : missions.length
  return (
    <>
      {chapters.map((c, ci) => {
        const all = missions.filter(m => m.ch === ci)
        if (!all.length) return null
        const list = all.filter(m => has(q, m.name, m.tip, spoil ? m.summary : '') && !(hideDone && p.m[m.id]))
        if (!list.length) return null
        const done = all.filter(m => p.m[m.id]).length
        return (
          <section key={ci} className="chapter">
            <h2>{c.n}: {c.title} <span className="count">{done}/{all.length}</span>
              <button className="link small mark" onClick={() => markMany(all.map(m => m.id), done < all.length)}>{done < all.length ? 'Mark chapter done' : 'Clear chapter'}</button></h2>
            {c.note && <p className="muted">{c.note}</p>}
            <ul className="items">
              {list.map(m => {
                const hidden = !spoil && !p.m[m.id] && !q && next && m.no > next.no
                return (
                  <li key={m.id} className={(p.m[m.id] ? 'done ' : '') + (next?.id === m.id ? 'next' : '')}>
                    <Tick on={!!p.m[m.id]} onClick={() => toggle(m.id)} label={m.name} />
                    <div>
                      <div className="name"><span className="no">{m.no}</span><span className={hidden ? 'blur' : ''} data-nosnippet={hidden ? '' : undefined}>{m.name}</span>
                        {WHO[m.who] && <span className={'tag ' + m.who}>{WHO[m.who]}</span>}
                        {m.patched && <span className="tag fix">Patched</span>}
                        {next?.id === m.id && <span className="tag nx">Up next</span>}
                        {!p.m[m.id] && missions.indexOf(m) > idx && <button className="link small here" onClick={() => upTo(m)} title="Mark every mission before this one done">I'm up to here</button>}
                      </div>
                      {spoil && m.summary && <p className="sum">{m.summary}</p>}
                      {m.tip && !hidden && <p className={'tip' + (m.checked ? ' ok' : '')}><b>{m.checked ? 'Checked tip' : 'Our tip'}:</b> {m.tip}</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function SideList({ p, q, spoil, hideDone, toggle }: { p: Progress; q: string; spoil: boolean; hideDone: boolean; toggle: (id: string) => void }) {
  return (
    <>
      {chapters.map((c, ci) => {
        const all: Side[] = side.filter(s => s.ch === ci)
        const list = all.filter(s => has(q, s.name, s.tip, s.summary) && !(hideDone && p.m[s.id]))
        if (!list.length) return null
        return (
          <section key={ci} className="chapter">
            <h2>{c.n === c.title || c.n === 'Activities' ? c.title : `${c.n}: ${c.title}`} <span className="count">{all.filter(s => p.m[s.id]).length}/{all.length}</span></h2>
            <ul className="items">
              {list.map(s => (
                <li key={s.id} className={p.m[s.id] ? 'done' : ''}>
                  <Tick on={!!p.m[s.id]} onClick={() => toggle(s.id)} label={s.name} />
                  <div>
                    <div className="name">{s.name}{s.missable && <span className="tag miss">Missable</span>}</div>
                    {s.summary && (spoil || c.n === 'Activities') && <p className="sum">{s.summary}</p>}
                    {s.tip && <p className="tip"><b>Our tip:</b> {s.tip}</p>}
                    {s.missable && <p className="tip ok"><b>Checked tip:</b> Time-limited. Missing it does not block trophies or 100% completion.</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}

function Checklist({ p, q, setCount, onImport }: { p: Progress; q: string; setCount: (id: string, n: number) => void; onImport: () => void }) {
  return (
    <>
      <div className="row intro">
        <p className="muted">These are the in-game 100% completion rows. Type your in-game count, use − and +, or read them all from a screenshot. The overall figure is an estimate because Rockstar's weighting is not public.</p>
        <button className="btn" onClick={onImport}>📷 Fill from screenshot</button>
      </div>
      {groups.map(g => {
        const rows = checklist.filter(r => r.group === g && has(q, r.label, r.note))
        if (!rows.length) return null
        return (
          <section key={g} className="chapter">
            <h2>{g} <span className="count">{pct(rows.reduce((a, r) => a + frac(p, r), 0) / rows.length)}%</span></h2>
            <ul className="items rows">
              {rows.map(r => {
                const n = p.c[r.id] ?? 0, max = r.exists ?? r.target * 10
                return (
                  <li key={r.id} className={n >= r.target ? 'done' : ''}>
                    <div className="rl">
                      <div className="name">{r.label}</div>
                      <div className="muted small">Need {fmt(r, r.target)}{r.exists ? ` of ${fmt(r, r.exists)} in the game` : ''}{r.note ? `. ${r.note}` : ''}</div>
                      <span className="track"><span style={{ width: pct(frac(p, r)) + '%' }} /></span>
                    </div>
                    <div className="stepper">
                      <button className="btn ghost" aria-label={`Less ${r.label}`} onClick={() => setCount(r.id, Math.max(0, n - r.step))}>−</button>
                      <input inputMode="numeric" aria-label={r.label} value={n || ''} placeholder="0" onChange={e => setCount(r.id, Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0))} />
                      <button className="btn ghost" aria-label={`More ${r.label}`} onClick={() => setCount(r.id, Math.min(max, n + r.step))}>+</button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
