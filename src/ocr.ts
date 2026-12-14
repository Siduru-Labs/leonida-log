import { checklist, type Row } from './content'

// Reads numbers off a photo or screenshot of the in-game stats / 100% screen.
// Everything runs in the player's browser: the image is never uploaded.

export type Found = { id: string; value: number; line: string }

const STOP = new Set(['the', 'and', 'with', 'sold', 'into'])
const norm = (s: string) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9$,./ ]+/g, ' ').replace(/\s+/g, ' ').trim()
const words = (s: string) => norm(s).replace(/[$,./\d]+/g, ' ').split(' ').filter(w => w.length >= 3 && !STOP.has(w))

function close(a: string, b: string) {
  if (a === b) return true
  if (b.length >= 5 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5))) && a.length >= 5) return true
  if (Math.abs(a.length - b.length) > 1 || b.length < 4) return false
  // one edit apart, for OCR slips like "rnedals" or "c1eared"
  let i = 0, j = 0, edits = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue }
    if (++edits > 1) return false
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++ }
  }
  return edits + (a.length - i) + (b.length - j) <= 1
}

const keys = checklist.map(r => ({ r, k: [...new Set(words(r.label))] }))

function score(lineWords: string[], k: string[]) {
  const hit = k.filter(w => lineWords.some(x => close(x, w))).length
  return hit / k.length
}

// "12/39", "12 of 39", "$45,000", "1.250" (dot thousands) -> first number
const NUM = /\$?\s?\d{1,3}(?:[,.\s]\d{3})+(?!\d)|\$?\s?\d+/
function readNumber(s: string): number | null {
  const m = s.replace(/[oO](?=\d)|(?<=\d)[oO]/g, '0').match(NUM)
  if (!m) return null
  return Number(m[0].replace(/[^\d]/g, ''))
}

// OCR often drops the slash in "4/22" (reads "422") or turns it into a 1 ("4122").
// If the number is too big and ends with the row's total, keep only the part before it.
function fixSlash(value: number, r: Row, max: number) {
  if (value <= max) return value
  const s = String(value)
  for (const total of [r.exists, r.target]) {
    if (!total) continue
    const t = String(total)
    if (s.length > t.length && s.endsWith(t)) {
      const head = s.slice(0, -t.length)
      if (Number(head) <= max) return Number(head)
      if (head.endsWith('1') && head.length > 1 && Number(head.slice(0, -1)) <= max) return Number(head.slice(0, -1))
    }
  }
  return max
}

export function parseStats(text: string): Found[] {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const best = new Map<string, { s: number; value: number; line: string }>()
  lines.forEach((line, i) => {
    const lw = words(line)
    if (!lw.length) return
    let top: { r: Row; s: number } | null = null
    for (const { r, k } of keys) {
      const s = score(lw, k)
      if (s > (top?.s ?? 0) || (top && s === top.s && k.length > words(top.r.label).length)) top = { r, s }
    }
    if (!top || top.s < 0.6) return
    // number is usually on the same line (right column); else on the next line
    const tail = line.replace(/^[^\d$]*/, '')
    let value = readNumber(tail)
    if (value === null && lines[i + 1] && !words(lines[i + 1]).length) value = readNumber(lines[i + 1])
    if (value === null) return
    const max = top.r.exists ?? top.r.target * 10
    value = fixSlash(value, top.r, max)
    const prev = best.get(top.r.id)
    if (!prev || top.s > prev.s) best.set(top.r.id, { s: top.s, value, line })
  })
  return checklist.filter(r => best.has(r.id)).map(r => ({ id: r.id, value: best.get(r.id)!.value, line: best.get(r.id)!.line }))
}

export async function readImage(file: Blob, onProgress: (p: number) => void): Promise<string> {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    logger: m => { if (m.status === 'recognizing text') onProgress(m.progress) },
  })
  try {
    const { data } = await worker.recognize(file)
    return data.text
  } finally {
    await worker.terminate()
  }
}
