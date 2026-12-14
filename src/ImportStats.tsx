import { useRef, useState } from 'react'
import { checklist } from './content'
import { parseStats, readImage, type Found } from './ocr'
import type { Progress } from './progress'

type Pick = Found & { on: boolean }
const byId = new Map(checklist.map(r => [r.id, r]))
const money = (id: string, n: number) => (byId.get(id)?.money ? '$' : '') + n.toLocaleString('en-US')

export default function ImportStats({ p, apply, onClose }: { p: Progress; apply: (counts: Record<string, number>) => void; onClose: () => void }) {
  const [busy, setBusy] = useState('')
  const [picks, setPicks] = useState<Pick[] | null>(null)
  const [err, setErr] = useState('')
  const [files, setFiles] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const read = async (list: FileList | null) => {
    if (!list?.length) return
    setErr('')
    const found = new Map<string, Found>((picks ?? []).map(f => [f.id, f]))
    try {
      for (const [i, f] of [...list].entries()) {
        setBusy(`Reading image ${i + 1} of ${list.length}…`)
        const text = await readImage(f, pr => setBusy(`Reading image ${i + 1} of ${list.length}… ${Math.round(pr * 100)}%`))
        for (const x of parseStats(text)) found.set(x.id, x)
      }
      setFiles(n => n + list.length)
      const out = checklist.filter(r => found.has(r.id)).map(r => {
        const f = found.get(r.id)!
        return { ...f, on: f.value !== (p.c[r.id] ?? 0) }
      })
      setPicks(out)
      if (!out.length) setErr('No checklist rows were recognised. Try a sharper screenshot of the completion or stats list, cropped to the text.')
    } catch {
      setErr('Could not read that image. Check your connection (the text reader downloads once, a few MB) and try again.')
    } finally {
      setBusy('')
      if (input.current) input.current.value = ''
    }
  }

  const chosen = (picks ?? []).filter(x => x.on)
  const set = (id: string, patch: Partial<Pick>) => setPicks(ps => ps!.map(x => x.id === id ? { ...x, ...patch } : x))

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="imp-t" onClick={e => e.target === e.currentTarget && !busy && onClose()}>
      <div className="card wide">
        <h2 id="imp-t">Fill the checklist from a screenshot</h2>
        <p className="muted small">
          Take a screenshot (or a phone photo) of the in-game completion or stats list and add it here. The text is read on your device; the image is never uploaded.
          You can add several screenshots if the list scrolls. Check the numbers before applying.
        </p>
        <label className={'drop' + (busy ? ' busy' : '')}>
          <input ref={input} type="file" accept="image/*" multiple disabled={!!busy} onChange={e => read(e.target.files)} />
          {busy || (files ? 'Add another screenshot' : 'Choose screenshots')}
        </label>
        {err && <p className="msg warn">{err}</p>}
        {picks && picks.length > 0 && (
          <>
            <ul className="found">
              {picks.map(x => {
                const r = byId.get(x.id)!, cur = p.c[x.id] ?? 0, max = r.exists ?? r.target * 10
                return (
                  <li key={x.id}>
                    <input type="checkbox" checked={x.on} onChange={e => set(x.id, { on: e.target.checked })} aria-label={`Apply ${r.label}`} />
                    <div className="fl">
                      <b>{r.label}</b>
                      <span className="muted small" title={x.line}>Now {money(x.id, cur)} · read “{x.line.length > 48 ? x.line.slice(0, 48) + '…' : x.line}”</span>
                    </div>
                    <input className="fv" inputMode="numeric" aria-label={`New value for ${r.label}`} value={x.value}
                      onChange={e => set(x.id, { value: Math.min(max, Number(e.target.value.replace(/\D/g, '')) || 0), on: true })} />
                  </li>
                )
              })}
            </ul>
            <div className="row end">
              <button className="btn ghost" onClick={onClose}>Cancel</button>
              <button className="btn" disabled={!chosen.length} onClick={() => { apply(Object.fromEntries(chosen.map(x => [x.id, x.value]))); onClose() }}>
                Apply {chosen.length} {chosen.length === 1 ? 'change' : 'changes'}
              </button>
            </div>
          </>
        )}
        {!picks && !busy && <button className="btn ghost wide" onClick={onClose}>Close</button>}
      </div>
    </div>
  )
}
