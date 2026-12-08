/**
 * Lamby's food (Anton 6.12.2026): once an hour she gets hungry on her own and goes to her stall to eat. The child does not have to do anything and nothing
 * is asked of it: she looks after herself (the old rule "nothing to look after", 5.12.2026, is about that: she never begs). The child may feed her while she
 * is hungry: a carrot (one small round button in the stall; four foods and the water were taken out again the same day, Anton: "die Essens-Buttons
 * sollen weg sein, ein kleines rundes Möhren-Symbol rechts unten im Stall reicht").
 * The time is kept in the memory of the phone; a long pause does not make her hungry many times, only once.
 */
import { computed, reactive, ref } from 'vue'

export type Need = 'eat'
/** What she eats: the carrot of the child, or her own hay. */
export type Food = 'heu' | 'karotte'
export const HOUR_MS = 3600000
/** She is hungry for this long before she goes to the stall by herself (so that the child has the time to feed her, Anton 6.12.2026). */
export const AUTO_GRACE_MS = 10 * 60 * 1000
/** How long a meal lasts in the stall (ms): her own hay. */
export const MEAL_MS: Record<Need, number> = { eat: 50000 }
/** A carrot is eaten up in this time; three can be given, then she is full for an hour (Anton 8.12.2026). */
export const CARROT_MS = 6000
export const CARROT_MAX = 3
/** She sits on for a while after a carrot (another one may come), then she goes out again if she was out before. */
export const STAY_MS = 15000

interface Saved {
  /** When she last ate (ms). */
  eat: number
  /** She went to the stall for this (she comes out again after the meal); null when she was already at home or is not on a meal. */
  visit: Need | null
}

const KEY = 'lk-lambi-needs'

export const firstNeeds = (now: number): Saved => ({ eat: now, visit: null })

export function readNeeds(raw: string | null, now: number): Saved {
  try {
    const v = JSON.parse(raw ?? 'null') as Partial<Saved> | null
    if (v && typeof v.eat === 'number') {
      // (a clock that was turned back must not keep her from being hungry for hours; what was kept about drinking is left out)
      return { eat: Math.min(v.eat, now), visit: v.visit === 'eat' ? v.visit : null }
    }
  } catch {
    // fall through
  }
  return firstNeeds(now)
}

/** What she wants now, if anything. With `grace` only what has been wanted for that long. */
export function dueNeed(last: { eat: number }, now: number, grace = 0): Need | null {
  return now - last.eat >= HOUR_MS + grace ? 'eat' : null
}

const state = reactive<Saved>(readNeeds(typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY), Date.now()))
/** What she does in the stall right now (not kept). */
const busy = reactive<{ value: Need | null }>({ value: null })
/** The child has given her something (a counter, so that the same thing twice in a row is noticed), and what it was. */
const fed = ref<{ n: number; kind: Need; food: Food }>({ n: 0, kind: 'eat', food: 'heu' })

const CARROT_KEY = 'lk-lambi-carrots'
function readCarrots(): { n: number; at: number } {
  try {
    const v = JSON.parse((typeof localStorage === 'undefined' ? null : localStorage.getItem(CARROT_KEY)) ?? 'null') as { n?: number; at?: number } | null
    if (v && typeof v.n === 'number' && typeof v.at === 'number') return { n: v.n, at: Math.min(v.at, Date.now()) }
  } catch {
    // fall through
  }
  return { n: 0, at: 0 }
}
/** The carrots she has had lately, and when the last one was given. */
const carrots = reactive(readCarrots())
/** When the meal that runs now began (not kept). */
const since = ref(0)
const carrotsLeft = (now: number) => (now - carrots.at >= HOUR_MS ? CARROT_MAX : Math.max(0, CARROT_MAX - carrots.n))

function save() {
  try {
    localStorage.setItem(CARROT_KEY, JSON.stringify(carrots))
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
    /** She is hungry now: the child can feed her. */
    wants: (now = Date.now()): Record<Need, boolean> => ({ eat: now - state.eat >= HOUR_MS }),
    fed: computed(() => fed.value),
    /** What she eats (what the child gave her last; hay when she went by herself). */
    food: computed(() => fed.value.food),
    since: computed(() => since.value),
    /** How many carrots she still takes now. */
    carrotsLeft: (now = Date.now()) => carrotsLeft(now),
    /** The child gives her a carrot; `false` when she is full. */
    feed(now = Date.now()): boolean {
      const left = carrotsLeft(now)
      if (left <= 0) return false
      carrots.n = CARROT_MAX - left + 1
      carrots.at = now
      save()
      fed.value = { n: fed.value.n + 1, kind: 'eat', food: 'karotte' }
      return true
    },
    /** She goes to eat by herself: then it is her hay. */
    ownMeal() {
      fed.value = { ...fed.value, food: 'heu' }
    },
    setBusy(kind: Need | null) {
      if (kind) since.value = Date.now()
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
      Object.assign(carrots, { n: 0, at: 0 })
      since.value = 0
      fed.value = { n: 0, kind: 'eat', food: 'heu' }
    }
  }
}
