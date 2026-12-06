/**
 * Lambi's food (Anton 6.12.2026): once an hour she gets hungry on her own and goes to her stall to eat. The child does not have to do anything and nothing
 * is asked of it: she looks after herself (the old rule "nothing to look after", 5.12.2026, is about that: she never begs). The child may feed her while she
 * is hungry: hay, an apple, grass or a carrot (painted buttons; the water was taken out again the same day, Anton: "das mit Wasser mach lieber weg").
 * The time is kept in the memory of the phone; a long pause does not make her hungry many times, only once.
 */
import { computed, reactive, ref } from 'vue'

export type Need = 'eat'
/** What the child can give her. The pictures of the buttons come from Codex (`images/maskottchen/futter/<id>.webp`). */
export const FOODS = ['heu', 'apfel', 'gras', 'karotte'] as const
export type Food = (typeof FOODS)[number]
export const HOUR_MS = 3600000
/** She is hungry for this long before she goes to the stall by herself (so that the child has the time to feed her, Anton 6.12.2026). */
export const AUTO_GRACE_MS = 10 * 60 * 1000
/** How long a meal lasts in the stall (ms). */
export const MEAL_MS: Record<Need, number> = { eat: 50000 }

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
    /** She is hungry now: the child can feed her. */
    wants: (now = Date.now()): Record<Need, boolean> => ({ eat: now - state.eat >= HOUR_MS }),
    fed: computed(() => fed.value),
    /** What she eats (what the child gave her last; hay when she went by herself). */
    food: computed(() => fed.value.food),
    /** The child gives her something to eat. */
    feed(food: Food) {
      fed.value = { n: fed.value.n + 1, kind: 'eat', food }
    },
    /** She goes to eat by herself: then it is her hay. */
    ownMeal() {
      fed.value = { ...fed.value, food: 'heu' }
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
      fed.value = { n: 0, kind: 'eat', food: 'heu' }
    }
  }
}
