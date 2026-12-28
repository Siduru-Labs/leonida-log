import { checklist, encounters, missions, side } from './content'

// One entry per section. Each has its own URL so search engines can index it;
// the build writes a ready-made HTML file for every path (see scripts/prerender.mjs).
export type View = 'home' | 'story' | 'side' | 'checklist' | 'encounters'
export type Page = { view: View; path: string; label: string; title: string; description: string; h1: string; intro: string }

export const SITE = 'https://gta.sidurulabs.com'

export const PAGES: Page[] = [
  {
    view: 'home', path: '/', label: 'Overview',
    title: 'GTA 6 Progress Tracker & 100% Checklist | Leonida Log',
    description: `Free GTA 6 progress tracker. Tick off ${missions.length} story missions, ${encounters.length} random encounters and the in-game 100% checklist, and sync across devices.`,
    h1: 'Track every mission, encounter and 100% task in GTA 6', intro: '',
  },
  {
    view: 'story', path: '/story-missions', label: 'Story',
    title: 'GTA 6 Story Missions in Order: List & Tips | Leonida Log',
    description: `${missions.length} GTA 6 story missions in order, by chapter, with tips for Jason and Lucia. Spoilers stay hidden until you ask for them. Tick off missions as you play.`,
    h1: 'GTA 6 story missions in order',
    intro: `${missions.length} story missions, grouped by chapter. Later mission names stay blurred and summaries stay hidden until you reach them or turn on spoilers.`,
  },
  {
    view: 'side', path: '/side-missions', label: 'Side & activities',
    title: 'GTA 6 Side Missions & Activities List | Leonida Log',
    description: `${side.length} GTA 6 side missions and activities by chapter, with the missable ones marked. Track what you have finished for free.`,
    h1: 'GTA 6 side missions and activities',
    intro: `${side.length} side missions and activities. Anything marked Missable is time-limited, so do it when it appears.`,
  },
  {
    view: 'checklist', path: '/100-percent-checklist', label: '100% checklist',
    title: 'GTA 6 100% Completion Checklist & Tracker | Leonida Log',
    description: `Interactive GTA 6 100% completion checklist: ${checklist.length} requirements with the counts you need. Enter your progress or fill it in from a screenshot.`,
    h1: 'GTA 6 100% completion checklist', intro: '',
  },
  {
    view: 'encounters', path: '/random-encounters', label: 'Random encounters',
    title: 'GTA 6 Random Encounters: Locations & Rewards | Leonida Log',
    description: `Find ${encounters.length} GTA 6 random encounters by area, time of day and character, with locations and cash rewards. Tick off each one you find.`,
    h1: 'GTA 6 random encounters: locations and rewards',
    intro: `${encounters.length} random encounters with where they happen and what they pay.`,
  },
]

export const pageOf = (view: View) => PAGES.find(p => p.view === view)!
export const viewAt = (pathname: string): View => PAGES.find(p => p.path === (pathname.replace(/\/+$/, '') || '/'))?.view ?? 'home'
