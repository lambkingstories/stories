/**
 * "Keep playing" for every game (Anton 9.12.2026): whatever was begun last and not finished can be taken up again with one tap, from the
 * page "Spielen" and from the page of the family games. Every game keeps its round with `useFamilySave` under its own key; this file knows
 * the keys, finds the newest one and says "resume at once" to the game that is opened by that tap (`askResume` / `takeResume`: a note in
 * memory only, nothing in the address, so the page is not drawn anew).
 */
import { readSavedEntry } from '@/use/useFamilySave'

/** The kept rounds of all games: the key of `useFamilySave` and the version of its state. */
export const CONTINUE_KEYS = ['quiz', 'board', 'puzzle', 'activity', 'who', 'order', 'bingo', 'memory', 'wortreise', 'sheep', 'scouts', 'big', 'mini'] as const
export type ContinueKey = (typeof CONTINUE_KEYS)[number]

export interface ContinueEntry {
  key: ContinueKey
  at: number
  state: unknown
}

/** The round that was played last and is not finished yet, or null. */
export function lastGame(now: number = Date.now()): ContinueEntry | null {
  let best: ContinueEntry | null = null
  for (const key of CONTINUE_KEYS) {
    const e = readSavedEntry<unknown>(key, 1, now)
    if (e && (!best || e.at > best.at)) best = { key, at: e.at, state: e.state }
  }
  return best
}

let asked: ContinueKey | null = null
/** The next page of this game takes its round up at once. */
export function askResume(key: ContinueKey) {
  asked = key
}
/** True once for the game that was asked to go on. */
export function takeResume(key: ContinueKey): boolean {
  if (asked !== key) return false
  asked = null
  return true
}
/** Is this game asked to go on? (Looks only, the game itself takes it.) */
export const isResumeAsked = (key: ContinueKey) => asked === key
