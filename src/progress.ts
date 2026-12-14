import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { checklist, encounters, missions, side } from './content'

// m: missions and side missions done, e: encounters done (value = time ticked), c: checklist counts
export type Progress = { v: 1; m: Record<string, number>; e: Record<string, number>; c: Record<string, number> }
export type SyncState = 'local' | 'loading' | 'saving' | 'saved' | 'error'

const KEY = 'gta6web-progress-v1'
const empty = (): Progress => ({ v: 1, m: {}, e: {}, c: {} })

const valid = new Set([...missions, ...side].map(x => x.id))
const validE = new Set(encounters.map(x => x.id))
const targets = new Map(checklist.map(r => [r.id, r.exists ?? r.target * 10]))

export function clean(p: unknown): Progress {
  const out = empty()
  if (!p || typeof p !== 'object') return out
  const o = p as Partial<Progress>
  for (const [k, v] of Object.entries(o.m ?? {})) if (valid.has(k) && v) out.m[k] = Number(v) || 1
  for (const [k, v] of Object.entries(o.e ?? {})) if (validE.has(k) && v) out.e[k] = Number(v) || 1
  for (const [k, v] of Object.entries(o.c ?? {})) {
    const n = Math.floor(Number(v)); const max = targets.get(k)
    if (max !== undefined && n > 0) out.c[k] = Math.min(n, max)
  }
  return out
}

// Merging never loses a tick: union of done items, highest count wins.
function merge(a: Progress, b: Progress): Progress {
  const out = clean(a)
  for (const [k, v] of Object.entries(b.m)) out.m[k] = Math.min(out.m[k] ?? v, v)
  for (const [k, v] of Object.entries(b.e)) out.e[k] = Math.min(out.e[k] ?? v, v)
  for (const [k, v] of Object.entries(b.c)) out.c[k] = Math.max(out.c[k] ?? 0, v)
  return out
}

function loadLocal(): Progress {
  try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null')) } catch { return empty() }
}
function saveLocal(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* private mode */ }
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return { session, ready }
}

export function useProgress(session: Session | null) {
  const [p, setP] = useState<Progress>(loadLocal)
  const [sync, setSync] = useState<SyncState>('local')
  const uid = session?.user.id
  const timer = useRef<number | undefined>(undefined)
  const latest = useRef(p)
  latest.current = p

  const push = useCallback(async (data: Progress) => {
    if (!supabase || !uid) return
    setSync('saving')
    const { error } = await supabase.from('progress')
      .upsert({ user_id: uid, data, updated_at: new Date().toISOString() })
    setSync(error ? 'error' : 'saved')
  }, [uid])

  // On sign-in, fetch the cloud copy and merge in anything ticked while signed out.
  useEffect(() => {
    if (!supabase || !uid) { setSync('local'); return }
    let live = true
    setSync('loading')
    supabase.from('progress').select('data').eq('user_id', uid).maybeSingle().then(({ data, error }) => {
      if (!live) return
      if (error) { setSync('error'); return }
      const merged = merge(clean(data?.data), latest.current)
      setP(merged); saveLocal(merged); push(merged)
    })
    return () => { live = false }
  }, [uid, push])

  const update = useCallback((fn: (d: Progress) => Progress) => {
    setP(prev => {
      const next = clean(fn(prev))
      saveLocal(next)
      if (uid) {
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => push(next), 700)
      }
      return next
    })
  }, [uid, push])

  const toggle = useCallback((kind: 'm' | 'e', id: string) => update(d => {
    const bag = { ...d[kind] }
    if (bag[id]) delete bag[id]; else bag[id] = Date.now()
    return { ...d, [kind]: bag }
  }), [update])

  const markMany = useCallback((ids: string[], on: boolean) => update(d => {
    const m = { ...d.m }
    for (const id of ids) { if (on) m[id] = m[id] ?? Date.now(); else delete m[id] }
    return { ...d, m }
  }), [update])
  const setCount = useCallback((id: string, n: number) => update(d => ({ ...d, c: { ...d.c, [id]: n } })), [update])
  const setCounts = useCallback((counts: Record<string, number>) => update(d => ({ ...d, c: { ...d.c, ...counts } })), [update])
  const reset = useCallback(() => update(() => empty()), [update])
  const signOutLocal = useCallback(() => { const e = empty(); saveLocal(e); setP(e) }, [])

  return { p, sync, toggle, markMany, setCount, setCounts, reset, signOutLocal, replace: (d: Progress) => update(() => d) }
}
