import raw from './data/content.json'

export type Chapter = { n: string; title: string; note: string }
export type Mission = { id: string; ch: number; no: number; name: string; who: string; summary: string; tip: string; checked: boolean; patched: boolean }
export type Side = { id: string; ch: number; name: string; summary: string; tip: string; missable: boolean }
export type Row = { id: string; group: string; label: string; target: number; exists: number | null; step: number; money: boolean; note: string }
// time: 'night' = only reported at night; 'any' = no time given. who: 'L' / 'J' = one character only, '' = either.
export type Encounter = { id: string; cat: number; name: string; where: string; reward: string; areas: string[]; time: string; who: string; unlock: string }

export const chapters: Chapter[] = raw.chapters
export const missions: Mission[] = raw.missions
export const side: Side[] = raw.side
export const checklist: Row[] = raw.checklist
export const encounterCats: string[] = raw.encounterCats
export const encounters: Encounter[] = raw.encounters
// Areas ordered by how many encounters can show up there; "Anywhere" last.
export const areas: string[] = (() => {
  const n = new Map<string, number>()
  for (const e of encounters) for (const a of e.areas) n.set(a, (n.get(a) ?? 0) + 1)
  return [...n.keys()].sort((a, b) => (a === 'Anywhere' ? 1 : b === 'Anywhere' ? -1 : (n.get(b)! - n.get(a)!) || a.localeCompare(b)))
})()
export const groups = [...new Set(checklist.map(r => r.group))]
export const STORY_CHAPTERS = chapters.filter((_, i) => missions.some(m => m.ch === i)).length
