import { MIX, TABLES, type Galaxy } from './game'

export type Records = Record<number, { stars: number; score: number }>
export type Profile = { id: string; name: string; avatar: number; ship: number; galaxy: Galaxy; records: Record<Galaxy, Records> }

const KEY = 'tables-galactiques'

// shortcut: browser storage, to be replaced by the Rust save file in the Tauri app.
export function loadProfiles(): Profile[] {
  const raw = localStorage.getItem(KEY)
  if (!raw) return []
  try {
    const profiles = JSON.parse(raw)
    if (Array.isArray(profiles)) return profiles
  } catch { /* handled below */ }
  // Keep an unreadable save aside instead of overwriting a child's progress.
  localStorage.setItem(`${KEY}-unreadable`, raw)
  return []
}

export const saveProfiles = (profiles: Profile[]) => localStorage.setItem(KEY, JSON.stringify(profiles))

export const newProfile = (name: string, avatar: number, galaxy: Galaxy): Profile =>
  ({ id: crypto.randomUUID(), name, avatar, galaxy, ship: 0, records: { mult: {}, add: {} } })

export const countStars = (records: Records) => Object.values(records).reduce((sum, r) => sum + r.stars, 0)
export const allStars = ({ records }: Profile) => countStars(records.mult) + countStars(records.add)
export const firstAsleep = (records: Records) => TABLES.find((t) => !records[t]?.stars) ?? MIX
