/**
 * Lamby as a player of the family games (Anton 6.12.2026): whether she plays along (always as an opponent with a seat of her own; the team mode was
 * taken out again the same day: "sie soll nur als Gegner spielbar sein"), how well, what the parents allow ("auto": she plays about as well as the
 * child) and how she feels at the table right now. Kept on the device, the same in all games. Who has won how often is kept in `useGameWins`.
 */
import { computed, reactive, ref } from 'vue'
import useLambi from '@/use/useLambi'
import { AUTO_START, FIXED_LEVELS, LEVEL_SKILL, isBotLevel, nextSkill, skillOf, type BotLevel, type FixedLevel } from '@/utils/lambiBot'

const KEY = 'lk-lambi-player-v1'

export type LambiPlayMode = 'off' | 'versus'
/** How she feels at the table: nothing special, thinking (her turn), glad (her point), surprised (her miss), cheering (the child's point). */
export type LambiMood = 'idle' | 'think' | 'glad' | 'oops' | 'cheer'

interface Saved {
  mode: LambiPlayMode
  level: BotLevel
  /** Where "auto" stands (0 easy to 1 strong). */
  skill: number
  /** The parents: she may play along, and the highest level she may play. */
  allowed: boolean
  maxLevel: FixedLevel
}

const fresh = (): Saved => ({ mode: 'off', level: 'auto', skill: AUTO_START, allowed: true, maxLevel: 'strong' })

export function readLambiPlayer(raw: string | null): Saved {
  const f = fresh()
  try {
    const v = JSON.parse(raw ?? 'null') as (Partial<Saved> & { on?: unknown }) | null
    if (!v || typeof v !== 'object') return f
    // (the first version only knew "on"; a later one had a team mode "together": she stays at the table, as an opponent)
    const mode: LambiPlayMode = v.mode === 'versus' || (v.mode as string) === 'together' || (v.mode === undefined && v.on === true) ? 'versus' : 'off'
    return {
      mode,
      level: isBotLevel(v.level) ? v.level : f.level,
      skill: typeof v.skill === 'number' && v.skill >= 0 && v.skill <= 1 ? v.skill : f.skill,
      allowed: v.allowed !== false,
      maxLevel: (FIXED_LEVELS as readonly unknown[]).includes(v.maxLevel) ? (v.maxLevel as FixedLevel) : f.maxLevel
    }
  } catch {
    return f
  }
}

const state = reactive<Saved>(readLambiPlayer(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY)))
const mood = ref<LambiMood>('idle')
/** A feeling that was shown just now (a counter, so that the same one twice in a row is noticed). */
/** Her words at the end of a round, with a tip and when the child is on turn after her (keys of `PLAY_MORE` in data/lambiPlay). */
export type LambiEndSay = 'youWon' | 'iWon' | 'even' | 'tip' | 'yourTurn'
const felt = ref<{ n: number; mood: LambiMood; say?: LambiEndSay }>({ n: 0, mood: 'idle' })
let moodTimer: ReturnType<typeof setTimeout> | undefined
let thinking = false

/** The games she can play in: she is only at the table from the start there when the child came to the game through her (her menu "Zusammen etwas machen"). */
export const LAMBI_GAME_ROUTES = ['app-family-memory', 'app-family-quiz', 'app-family-order', 'app-family-wortreise', 'app-family-sheep', 'app-family-scouts', 'app-family-bingo'] as const
const INVITE_MS = 20000
let invitedAt = 0
/** She was invited and the players page has not made room for her yet (one person, she is the second). */
let welcome = false

/** A screen was opened (called by the router): entering a game from outside, she sits at the table only when she was invited; else she is not asked for. */
export function lambiRouteChanged(to?: string | null, from?: string | null) {
  const game = (n?: string | null) => !!n && (LAMBI_GAME_ROUTES as readonly string[]).includes(n)
  if (!game(to) || game(from)) return
  const invited = Date.now() - invitedAt < INVITE_MS
  invitedAt = 0
  welcome = invited
  state.mode = invited ? 'versus' : 'off'
  keep()
}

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
  // Lamby switched off in the whole app ("Lamby's stall" in the settings): then she does not sit at the table either
  const mascot = useLambi()
  const allowed = computed(() => state.allowed && mascot.enabled.value)
  return {
    mode: computed(() => (allowed.value ? state.mode : 'off')),
    /** She plays along (a seat of her own, against the others). */
    on: computed(() => allowed.value && state.mode !== 'off'),
    level: computed(() => capped(state.level)),
    allowed,
    maxLevel: computed(() => state.maxLevel),
    /** The levels the child can pick (the parents may have taken the upper ones away). */
    levels: computed<BotLevel[]>(() => [...FIXED_LEVELS.filter((l) => LEVEL_SKILL[l] <= LEVEL_SKILL[state.maxLevel]), 'auto']),
    mood: computed(() => mood.value),
    felt: computed(() => felt.value),
    /** Her menu leads the child to a game: she will sit at the table there, as the second player. */
    invite() {
      invitedAt = Date.now()
    },
    /** The players page asks once whether she came with an invitation (then it starts with one person and her). */
    takeWelcome(): boolean {
      const w = welcome && state.mode !== 'off'
      welcome = false
      return w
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
    /** A round with her is over ("like me": she gets a little better or eases off). */
    finish(result: 'child' | 'lambi' | 'tie', level: BotLevel | null = null) {
      if (level !== 'auto') return
      state.skill = nextSkill(state.skill, result)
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
