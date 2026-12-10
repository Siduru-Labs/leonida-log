import raw from './data/content.json'

export type Chapter = { n: string; title: string; note: string }
export type Mission = { id: string; ch: number; no: number; name: string; who: string; summary: string; tip: string; checked: boolean; patched: boolean }
export type Side = { id: string; ch: number; name: string; summary: string; tip: string; missable: boolean }
export type Row = { id: string; group: string; label: string; target: number; exists: number | null; step: number; money: boolean; note: string }
export type Encounter = { id: string; cat: number; name: string; where: string; reward: string }

export const chapters: Chapter[] = raw.chapters
export const missions: Mission[] = raw.missions
export const side: Side[] = raw.side
export const checklist: Row[] = raw.checklist
export const encounterCats: string[] = raw.encounterCats
export const encounters: Encounter[] = raw.encounters
export const groups = [...new Set(checklist.map(r => r.group))]
export const STORY_CHAPTERS = chapters.filter((_, i) => missions.some(m => m.ch === i)).length
