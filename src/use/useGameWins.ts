/**
 * Who has won how often in which family game (Anton 6.12.2026: "eine allgemeine Info, wer wie oft in welchem Spiel gewonnen hat, einfach als
 * Statistik"). Counted under the name on the players page (Lamby under her own name), only for rounds with at least two seats, kept on the device
 * only. A round that ends even counts for everybody in front.
 */
import { noticeLambi } from '@/use/useLambiNotice'
import { computed, reactive } from 'vue'

const KEY = 'lk-game-wins-v1'
/** The games that are counted (the ones with a winner on one device; the order of the statistics). */
export const WIN_GAMES = ['memory', 'quiz', 'order', 'wortreise', 'bingo', 'sheep', 'scouts'] as const
export type WinGame = (typeof WIN_GAMES)[number]
export type GameWins = Record<WinGame, Record<string, number>>
/** At most this many names are kept for a game (the ones with the fewest wins make room). */
export const WIN_NAMES_MAX = 6
const NAME_MAX = 24

const fresh = (): GameWins => Object.fromEntries(WIN_GAMES.map((g) => [g, {}])) as GameWins
const cleanName = (v: unknown): string => (typeof v === 'string' ? v.trim().slice(0, NAME_MAX) : '')

export function readGameWins(raw: string | null): GameWins {
  const out = fresh()
  try {
    const v = JSON.parse(raw ?? 'null') as Record<string, unknown> | null
    if (!v || typeof v !== 'object') return out
    for (const g of WIN_GAMES) {
      const list = v[g]
      if (!list || typeof list !== 'object') continue
      for (const [name, n] of Object.entries(list as Record<string, unknown>).slice(0, WIN_NAMES_MAX)) {
        const key = cleanName(name)
        if (key && typeof n === 'number' && Number.isInteger(n) && n > 0 && n < 1e6) out[g][key] = n
      }
    }
  } catch {
    // nothing kept
  }
  return out
}

/** One more win for each of these names in this game. */
export function addWins(wins: GameWins, game: WinGame, names: readonly string[]): void {
  const list = wins[game]
  const won = [...new Set(names.map(cleanName).filter(Boolean))]
  for (const name of won) list[name] = (list[name] ?? 0) + 1
  // too many names: the ones with the fewest wins go (never one who has just won)
  const spare = Object.keys(list).filter((n) => !won.includes(n)).sort((a, b) => list[a]! - list[b]!)
  while (Object.keys(list).length > WIN_NAMES_MAX && spare.length) delete list[spare.shift()!]
}

const state = reactive<GameWins>(readGameWins(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)))

export default function useGameWins() {
  return {
    /** The games that have a winner so far, each with its people (the most wins first). */
    rows: computed(() =>
      WIN_GAMES.map((game) => ({
        game,
        players: Object.entries(state[game])
          .map(([name, wins]) => ({ name, wins }))
          .sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name))
      })).filter((r) => r.players.length)
    ),
    /** A round is over: these people are in front. */
    record(game: WinGame, names: readonly string[]) {
      addWins(state, game, names)
      noticeLambi('game')
      try {
        localStorage.setItem(KEY, JSON.stringify(state))
      } catch {
        // only until the app is closed
      }
    },
    /** The child (or the family) sets the statistics back: every win is forgotten, also in the memory of the phone (Anton 8.12.2026). */
    clear() {
      Object.assign(state, fresh())
      try {
        localStorage.removeItem(KEY)
      } catch {
        // nothing kept anyway
      }
    },
    /** For the tests. */
    reset() {
      Object.assign(state, fresh())
    }
  }
}
