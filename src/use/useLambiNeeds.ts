/**
 * Lambi's food and water (Anton 6.12.2026): once an hour each she gets hungry and thirsty on her own and goes to her stall, where there is hay and water. The child
 * does not have to do anything and nothing is asked of it: she looks after herself (the old rule "nothing to look after", 5.12.2026, is about that: she never begs).
 * The times are kept in the memory of the phone; a long pause does not make her hungry many times, only once.
 */
import { computed, reactive, ref } from 'vue'

export type Need = 'eat' | 'drink'
export const HOUR_MS = 3600000
/** She is hungry or thirsty for this long before she goes to the stall by herself (so that the child has the time to feed her, Anton 6.12.2026). */
export const AUTO_GRACE_MS = 10 * 60 * 1000
/** How long a meal lasts in the stall (ms). */
export const MEAL_MS: Record<Need, number> = { eat: 50000, drink: 35000 }

interface Saved {
  /** When she last ate and drank (ms). */
  eat: number
  drink: number
  /** She went to the stall for this (she comes out again after the meal); null when she was already at home or is not on a meal. */
  visit: Need | null
}

const KEY = 'lk-lambi-needs'

/** At the very first time the thirst comes half an hour after the hunger, so that she does not want both at once. */
export const firstNeeds = (now: number): Saved => ({ eat: now, drink: now - HOUR_MS / 2, visit: null })

export function readNeeds(raw: string | null, now: number): Saved {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Saved> | null
    if (v && typeof v.eat === 'number' && typeof v.drink === 'number') {
      // (a clock that was turned back must not keep her from being hungry for hours)
      return { eat: Math.min(v.eat, now), drink: Math.min(v.drink, now), visit: v.visit === 'eat' || v.visit === 'drink' ? v.visit : null }
    }
  } catch {
    // fall through
  }
  return firstNeeds(now)
}

/** What she wants now, if anything: hunger first, thirst after it. With `grace` only what has been wanted for that long. */
export function dueNeed(last: { eat: number; drink: number }, now: number, grace = 0): Need | null {
  if (now - last.eat >= HOUR_MS + grace) return 'eat'
  if (now - last.drink >= HOUR_MS + grace) return 'drink'
  return null
}

const state = reactive<Saved>(readNeeds(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY), Date.now()))
/** What she does in the stall right now (not kept). */
const busy = reactive<{ value: Need | null }>({ value: null })
/** The child has given her hay or water (a counter, so that the same thing twice in a row is noticed). */
const fed = ref<{ n: number; kind: Need }>({ n: 0, kind: 'eat' })

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // the memory is full or blocked: she simply forgets
  }
}

export default function useLambiNeeds() {
  return {
    busy: computed(() => busy.value),
    visit: computed(() => state.visit),
    /** What she goes to the stall for by herself (after the time of grace). */
    due: (now = Date.now()) => dueNeed(state, now, AUTO_GRACE_MS),
    /** What she is hungry or thirsty for now: the child can feed her. */
    wants: (now = Date.now()): Record<Need, boolean> => ({ eat: now - state.eat >= HOUR_MS, drink: now - state.drink >= HOUR_MS }),
    fed: computed(() => fed.value),
    /** The child gives her hay or water. */
    feed(kind: Need) {
      fed.value = { n: fed.value.n + 1, kind }
    },
    setBusy(kind: Need | null) {
      busy.value = kind
    },
    setVisit(kind: Need | null) {
      state.visit = kind
      save()
    },
    /** The meal is over. */
    finish(kind: Need, now = Date.now()) {
      state[kind] = now
      if (busy.value === kind) busy.value = null
      save()
    },
    /** Only for the tests. */
    reset(now = Date.now()) {
      Object.assign(state, firstNeeds(now))
      busy.value = null
    }
  }
}
