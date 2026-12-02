/**
 * What the app knows about Lambi, the lamb that lives in it: whether he is switched on (the parents can turn him off), whether he has introduced himself,
 * when he last ate and how often lately, and until when he sleeps because he was sent to bed. Kept in the memory of the phone. The places where he likes to sit
 * (the pictures of the lamb on the pages) report themselves here too.
 */
import { computed, reactive, shallowReactive } from 'vue'
import { FULL_MEALS, hungerOf, isFull, recentMeals } from '@/utils/lambiBrain'

const KEY = 'lk-lambi-v1'

interface Saved {
  enabled: boolean
  introduced: boolean
  /** When he last ate (ms since 1970; 0 = never), and the times of the last meals. */
  fedAt: number
  meals: number[]
  /** "Stay here": the place on the screen where he was told to stay (a share of the width and of the height of the screen), or null while he walks about. */
  pinned: { fx: number; fy: number } | null
}

const fresh = (): Saved => ({ enabled: true, introduced: false, fedAt: 0, meals: [], pinned: null })

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const v = JSON.parse(raw) as Partial<Saved>
    return {
      enabled: v.enabled !== false,
      introduced: v.introduced === true,
      fedAt: typeof v.fedAt === 'number' ? v.fedAt : 0,
      meals: Array.isArray(v.meals) ? v.meals.filter((m) => typeof m === 'number') : [],
      pinned: v.pinned && typeof v.pinned.fx === 'number' && typeof v.pinned.fy === 'number' ? { fx: v.pinned.fx, fy: v.pinned.fy } : null
    }
  } catch {
    return fresh()
  }
}

const state = reactive<Saved>(load())

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* the memory may be full or blocked: Lambi simply forgets */
  }
}

/** The places where a lamb of a page sits (the pages register the picture of the lamb); he walks home to the first one that can be seen. */
const spots = shallowReactive(new Map<symbol, { el: HTMLElement; pose: string }>())

/** The screen the lamb is on is one where he may walk (set by his own layer in the app). */
const onWalkScreen = reactive({ value: false })

export default function useLambi() {
  return {
    enabled: computed(() => state.enabled),
    /** Switched on and on a screen where he lives: the pages then leave their own little lamb out (he sits in its place). */
    here: computed(() => state.enabled && onWalkScreen.value),
    introduced: computed(() => state.introduced),
    spots,
    setEnabled(on: boolean) {
      state.enabled = on
      save()
    },
    setWalkScreen(on: boolean) {
      onWalkScreen.value = on
    },
    markIntroduced() {
      state.introduced = true
      save()
    },
    hunger: (now = Date.now()) => hungerOf(state.fedAt, now),
    isFull: (now = Date.now()) => isFull(state.meals, now),
    /** He has eaten something now. Returns false when he is already full (nothing is counted then). */
    feed(now = Date.now()): boolean {
      if (isFull(state.meals, now)) return false
      state.fedAt = now
      state.meals = [...recentMeals(state.meals, now), now].slice(-FULL_MEALS)
      save()
      return true
    },
    pinned: computed(() => state.pinned),
    /** "Stay here": he freezes at this place and never moves away from it until he is told to walk again. */
    pin(fx: number, fy: number) {
      state.pinned = { fx, fy }
      save()
    },
    unpin() {
      state.pinned = null
      save()
    },
    /** Only for the tests. */
    reset() {
      Object.assign(state, fresh())
      spots.clear()
      onWalkScreen.value = false
    }
  }
}
