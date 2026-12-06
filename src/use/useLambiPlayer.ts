/**
 * Lambi as a player of the family games (Anton 6.12.2026): whether she plays along (against the child, or together with it as one team), how well,
 * what the parents allow, how the rounds with her ended (her trophy shelf, and "auto": she plays about as well as the child) and how she feels at the
 * table right now. Kept on the device, the same in all games.
 */
import { computed, reactive, ref } from 'vue'
import useLambi from '@/use/useLambi'
import { AUTO_START, FIXED_LEVELS, LEVEL_SKILL, isBotLevel, nextSkill, skillOf, type BotLevel, type FixedLevel } from '@/utils/lambiBot'

const KEY = 'lk-lambi-player-v1'

export type LambiPlayMode = 'off' | 'versus' | 'together'
const MODES: readonly LambiPlayMode[] = ['off', 'versus', 'together']
/** How she feels at the table: nothing special, thinking (her turn), glad (her point), surprised (her miss), cheering (the child's point). */
export type LambiMood = 'idle' | 'think' | 'glad' | 'oops' | 'cheer'

export interface LambiStats {
  /** Rounds the child (or another person) has won against her, she has won, that ended even, and that were played together. */
  child: number
  lambi: number
  tie: number
  together: number
}

interface Saved {
  mode: LambiPlayMode
  level: BotLevel
  /** Where "auto" stands (0 easy to 1 strong). */
  skill: number
  stats: LambiStats
  /** The parents: she may play along, and the highest level she may play. */
  allowed: boolean
  maxLevel: FixedLevel
  /** How often each family game was started (so that she knows what the child likes to play). */
  plays: Record<string, number>
}

const fresh = (): Saved => ({ mode: 'off', level: 'auto', skill: AUTO_START, stats: { child: 0, lambi: 0, tie: 0, together: 0 }, allowed: true, maxLevel: 'strong', plays: {} })
const count = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1e6 ? v : 0)

export function readLambiPlayer(raw: string | null): Saved {
  const f = fresh()
  try {
    const v = JSON.parse(raw ?? 'null') as (Partial<Saved> & { on?: unknown }) | null
    if (!v || typeof v !== 'object') return f
    // (the first version only knew "on" and three levels)
    const mode = MODES.includes(v.mode as LambiPlayMode) ? (v.mode as LambiPlayMode) : v.on === true ? 'versus' : 'off'
    const st = (v.stats ?? {}) as Partial<LambiStats>
    return {
      mode,
      level: isBotLevel(v.level) ? v.level : f.level,
      skill: typeof v.skill === 'number' && v.skill >= 0 && v.skill <= 1 ? v.skill : f.skill,
      stats: { child: count(st.child), lambi: count(st.lambi), tie: count(st.tie), together: count(st.together) },
      allowed: v.allowed !== false,
      maxLevel: (FIXED_LEVELS as readonly unknown[]).includes(v.maxLevel) ? (v.maxLevel as FixedLevel) : f.maxLevel,
      plays: Object.fromEntries(Object.entries(v.plays && typeof v.plays === 'object' ? v.plays : {}).filter(([k, n]) => k.length <= 30 && count(n) > 0).slice(0, 30)) as Record<string, number>
    }
  } catch {
    return f
  }
}

const state = reactive<Saved>(readLambiPlayer(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)))
const mood = ref<LambiMood>('idle')
/** A feeling that was shown just now (a counter, so that the same one twice in a row is noticed). */
/** Her words at the end of a round (keys of `PLAY_MORE` in data/lambiPlay). */
export type LambiEndSay = 'youWon' | 'iWon' | 'even' | 'together'
const felt = ref<{ n: number; mood: LambiMood; say?: LambiEndSay }>({ n: 0, mood: 'idle' })
let moodTimer: ReturnType<typeof setTimeout> | undefined
let thinking = false

function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // only until the app is closed
  }
}

/** The level she really plays: never above what the parents allow. */
function capped(level: BotLevel): BotLevel {
  if (level === 'auto') return level
  return LEVEL_SKILL[level] > LEVEL_SKILL[state.maxLevel] ? state.maxLevel : level
}

export default function useLambiPlayer() {
  // Lambi switched off in the whole app ("Lambi's stall" in the settings): then she does not sit at the table either
  const mascot = useLambi()
  const allowed = computed(() => state.allowed && mascot.enabled.value)
  return {
    mode: computed(() => (allowed.value ? state.mode : 'off')),
    /** She plays along (against the child or together with it). */
    on: computed(() => allowed.value && state.mode !== 'off'),
    together: computed(() => allowed.value && state.mode === 'together'),
    level: computed(() => capped(state.level)),
    stats: computed(() => state.stats),
    rounds: computed(() => state.stats.child + state.stats.lambi + state.stats.tie + state.stats.together),
    allowed,
    maxLevel: computed(() => state.maxLevel),
    /** The levels the child can pick (the parents may have taken the upper ones away). */
    levels: computed<BotLevel[]>(() => [...FIXED_LEVELS.filter((l) => LEVEL_SKILL[l] <= LEVEL_SKILL[state.maxLevel]), 'auto']),
    /** The game the child has started most often (at least twice), or null. */
    favourite: computed<string | null>(() => {
      const best = Object.entries(state.plays).sort((a, b) => b[1] - a[1])[0]
      return best && best[1] >= 2 ? best[0] : null
    }),
    /** A round of this game begins. */
    played(game: string) {
      state.plays[game] = (state.plays[game] ?? 0) + 1
      keep()
    },
    mood: computed(() => mood.value),
    felt: computed(() => felt.value),
    setMode(m: LambiPlayMode) {
      state.mode = m
      keep()
    },
    setOn(v: boolean) {
      state.mode = v ? 'versus' : 'off'
      keep()
    },
    setLevel(v: BotLevel) {
      state.level = v
      keep()
    },
    setAllowed(v: boolean) {
      state.allowed = v
      keep()
    },
    setMaxLevel(v: FixedLevel) {
      state.maxLevel = v
      keep()
    },
    /** How well she plays right now (0 to 1) at this level; "auto" never above what the parents allow. */
    skillOf: (level: BotLevel): number => Math.min(skillOf(level, state.skill), LEVEL_SKILL[state.maxLevel]),
    /** A round with her is over. */
    finish(result: 'child' | 'lambi' | 'tie' | 'together', level: BotLevel | null = null) {
      state.stats[result]++
      if (level === 'auto' && result !== 'together') state.skill = nextSkill(state.skill, result)
      keep()
    },
    /** It is her turn (she thinks) or not. */
    setThinking(on: boolean) {
      thinking = on
      if (mood.value === 'idle' || mood.value === 'think') mood.value = on ? 'think' : 'idle'
    },
    /** She shows a feeling for a moment. */
    feel(m: Exclude<LambiMood, 'idle' | 'think'>, ms = 1500, say?: LambiEndSay) {
      clearTimeout(moodTimer)
      mood.value = m
      felt.value = { n: felt.value.n + 1, mood: m, ...(say ? { say } : {}) }
      moodTimer = setTimeout(() => (mood.value = thinking ? 'think' : 'idle'), ms)
    },
    /** The round is left: nothing of it stays on her face. */
    calm() {
      clearTimeout(moodTimer)
      thinking = false
      mood.value = 'idle'
    },
    /** For the tests. */
    reset() {
      Object.assign(state, fresh())
      clearTimeout(moodTimer)
      thinking = false
      mood.value = 'idle'
    }
  }
}
