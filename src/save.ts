import { invoke } from '@tauri-apps/api/core'
import { MIX, TABLES, type Galaxy, type Method, type Mistakes, type Question } from './game'

export type Records = Record<number, { stars: number; score: number }>
export type Profile = { id: string; name: string; avatar: number; ship: number; galaxy: Galaxy; records: Record<Galaxy, Records>; mistakes: Record<Galaxy, Mistakes>; aided: boolean; showTable: boolean; help: Record<Galaxy, Method | ''> }

// The save file and the draw live in Rust: see src-tauri/src.
export const loadProfiles = () => invoke<Profile[]>('load_profiles')
export const saveProfiles = (profiles: Profile[]) => invoke<void>('save_profiles', { profiles })
export const raceQuestions = ({ galaxy, records, mistakes }: Profile, table: number) =>
  invoke<Question[]>('race_questions', {
    galaxy,
    table,
    holes: Boolean(records[galaxy][table]?.stars),
    mistakes: mistakes[galaxy],
  })

export const newProfile = (name: string, avatar: number, galaxy: Galaxy): Profile =>
  ({ id: String(Date.now()), name, avatar, galaxy, ship: 0, records: { mult: {}, add: {} }, mistakes: { mult: {}, add: {} }, aided: true, showTable: false, help: { mult: '', add: '' } })

export const countStars = (records: Records) => Object.values(records).reduce((sum, r) => sum + r.stars, 0)
export const allStars = ({ records }: Profile) => countStars(records.mult) + countStars(records.add)
export const firstAsleep = (records: Records) => TABLES.find((t) => !records[t]?.stars) ?? MIX
