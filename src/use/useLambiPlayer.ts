/**
 * Lambi as a player of the family games (Anton 6.12.2026): whether she plays along (always as an opponent with a seat of her own; the team mode was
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
/** Her words at the end of a round (keys of `PLAY_MORE` in data/lambiPlay). */
export type LambiEndSay = 'youWon' | 'iWon' | 'even'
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
    /** She plays along (a seat of her own, against the others). */
    on: computed(() => allowed.value && state.mode !== 'off'),
    level: computed(() => capped(state.level)),
    allowed,
    maxLevel: computed(() => state.maxLevel),
    /** The levels the child can pick (the parents may have taken the upper ones away). */
    levels: computed<BotLevel[]>(() => [...FIXED_LEVELS.filter((l) => LEVEL_SKILL[l] <= LEVEL_SKILL[state.maxLevel]), 'auto']),
    mood: computed(() => mood.value),
    felt: computed(() => felt.value),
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
