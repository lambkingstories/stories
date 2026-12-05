/**
 * What the app knows about Lambi, the lamb that lives in it: whether he is switched on (the parents can turn him off), whether he has introduced himself,
 * when he last ate and how often lately, and until when he sleeps because he was sent to bed. Kept in the memory of the phone. The places where he likes to sit
 * (the pictures of the lamb on the pages) report themselves here too.
 */
import { computed, reactive, ref, shallowReactive, shallowRef } from 'vue'
import useSoundSettings from '@/use/useSoundSettings'
import { FULL_MEALS, hungerOf, isFull, recentMeals } from '@/utils/lambiBrain'

const KEY = 'lk-lambi-v1'

interface Saved {
  enabled: boolean
  introduced: boolean
  /** When he last ate (ms since 1970; 0 = never), and the times of the last meals. */
  fedAt: number
  meals: number[]
  /** Set while he is in his stall ("Go to your stall"), null while he is out. (The two numbers are left over from the time he stayed on a spot.) */
  pinned: { fx: number; fy: number } | null
  /** "Wait here": the screen and the spot (of the page) where he sits and keeps quiet until "walk again". */
  waiting: LambiSpot | null
  /** When she last said that she is hungry (ms since 1970). */
  hungrySaid: number
  /** The parents' switch "Lambi quieter": he hops and speaks by himself much less often. */
  calm: boolean
  /** Where the child was last (so that he can ask on the next opening: "shall we go on?"). */
  last: LambiLast | null
  /** The day (yyyy-mm-dd) on which he last got tired in the evening: once a day only. */
  tiredDay: string
  /** The adventures whose memory verse has been practised with him (the newest last). */
  verses: string[]
  /** "Adventure with Lambi": he comes along on the maps and helps in the games, until the child goes on alone. */
  along: boolean
  /** His loudness from "Lambi's stall" (0 to 1); null as long as nobody has set it: then he is as loud as the reading voice. */
  volume: number | null
  /** Switched mute in the stall: his words stand in the bubble only. */
  muted: boolean
}

export interface LambiSpot {
  route: string
  x: number
  y: number
}

export interface LambiLast {
  kind: 'adventure' | 'book' | 'picture'
  /** The id of the adventure or of the book (empty for a picture). */
  id: string
}

const fresh = (): Saved => ({ enabled: true, introduced: false, fedAt: 0, meals: [], pinned: null, waiting: null, hungrySaid: 0, calm: false, last: null, tiredDay: '', verses: [], along: false, volume: null, muted: false })

const lastOf = (v: unknown): LambiLast | null => {
  const l = v as Partial<LambiLast> | null | undefined
  return l && (l.kind === 'adventure' || l.kind === 'book' || l.kind === 'picture') && typeof l.id === 'string' ? { kind: l.kind, id: l.id } : null
}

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
      pinned: v.pinned && typeof v.pinned.fx === 'number' && typeof v.pinned.fy === 'number' ? { fx: v.pinned.fx, fy: v.pinned.fy } : null,
      waiting: v.waiting && typeof v.waiting.route === 'string' && typeof v.waiting.x === 'number' && typeof v.waiting.y === 'number' ? { route: v.waiting.route, x: v.waiting.x, y: v.waiting.y } : null,
      hungrySaid: typeof v.hungrySaid === 'number' ? v.hungrySaid : 0,
      calm: v.calm === true,
      last: lastOf(v.last),
      tiredDay: typeof v.tiredDay === 'string' ? v.tiredDay : '',
      verses: Array.isArray(v.verses) ? v.verses.filter((x) => typeof x === 'string') : [],
      along: v.along === true,
      volume: typeof v.volume === 'number' && v.volume >= 0 && v.volume <= 1 ? v.volume : null,
      muted: v.muted === true
    }
  } catch {
    return fresh()
  }
}

const state = reactive<Saved>(load())
/** Where the child was when the app was opened (kept apart: this visit overwrites `state.last` at once). */
let lastBefore: LambiLast | null = state.last ? { ...state.last } : null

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

/** Lambi has led the child to the painting sheet: there he comes along with an idea (only for this visit, nothing is kept). */
const paintWithMe = reactive({ value: false })

/** The painting sheet as it is open right now (for the Lambi in the corner): which picture of a coloring book, or a free sheet. Null while there is none. */
export interface LambiSheet {
  key: string
  page: { title: string; text: string; reference: string } | null
}
const sheet = shallowRef<LambiSheet | null>(null)

/** "Explain this page" was asked of the roaming Lambi (a counter), and whether Lambi is explaining right now (then the roaming one steps aside). */
const explainRequest = ref(0)
const explaining = ref(false)

/** Something went well (or not): the Lambi in the corner reacts. A counter, so that the same thing twice in a row is noticed. */
export type Cheer = 'right' | 'wrong' | 'done' | 'part'
const cheered = shallowRef<{ n: number; kind: Cheer }>({ n: 0, kind: 'done' })

export const HUNGER_SAY_EVERY = 60 * 60 * 1000

export default function useLambi() {
  return {
    enabled: computed(() => state.enabled),
    /** Switched on and on a screen where he lives: the pages then leave their own little lamb out (he sits in its place). */
    here: computed(() => state.enabled && onWalkScreen.value),
    introduced: computed(() => state.introduced),
    spots,
    sheet: computed(() => sheet.value),
    setSheet(next: LambiSheet | null) {
      const now = sheet.value
      if (now?.key === next?.key && now?.page === next?.page) return
      sheet.value = next
    },
    explainRequest: computed(() => explainRequest.value),
    askExplain() {
      explainRequest.value++
    },
    explaining: computed(() => explaining.value),
    setExplaining(on: boolean) {
      explaining.value = on
    },
    cheered: computed(() => cheered.value),
    cheer(kind: Cheer) {
      cheered.value = { n: cheered.value.n + 1, kind }
    },
    paintWithMe: computed(() => paintWithMe.value),
    setPaintWithMe(on: boolean) {
      paintWithMe.value = on
    },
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
    /** True when she may say now that she is hungry (and it is noted that she did): at most once an hour. */
    sayHunger(now = Date.now()): boolean {
      if (hungerOf(state.fedAt, now) <= 0.85 || now - state.hungrySaid < HUNGER_SAY_EVERY) return false
      state.hungrySaid = now
      save()
      return true
    },
    isFull: (now = Date.now()) => isFull(state.meals, now),
    /** He has eaten something now. Returns false when he is already full (nothing is counted then). */
    feed(now = Date.now()): boolean {
      if (isFull(state.meals, now)) return false
      state.fedAt = now
      state.meals = [...recentMeals(state.meals, now), now].slice(-FULL_MEALS)
      save()
      return true
    },
    along: computed(() => state.along),
    setAlong(on: boolean) {
      state.along = on
      save()
    },
    volume: computed(() => state.volume),
    muted: computed(() => state.muted),
    setVolume(v: number) {
      state.volume = Math.min(1, Math.max(0, v))
      state.muted = false
      save()
    },
    mute() {
      state.muted = true
      save()
    },
    unmute() {
      state.muted = false
      // (pushed all the way down, or the reading voice is off: "sound on" has to be heard)
      if (state.volume === 0 || (state.volume === null && useSoundSettings().voiceVolume.value <= 0)) state.volume = 1
      save()
    },
    calm: computed(() => state.calm),
    setCalm(on: boolean) {
      state.calm = on
      save()
    },
    /** The place of the last visit, given out once per start of the app (then `null`). */
    takeLastBefore(): LambiLast | null {
      const l = lastBefore
      lastBefore = null
      return l
    },
    last: computed(() => state.last),
    remember(next: LambiLast) {
      if (state.last?.kind === next.kind && state.last.id === next.id) return
      state.last = next
      save()
    },
    tiredDay: computed(() => state.tiredDay),
    setTiredDay(day: string) {
      state.tiredDay = day
      save()
    },
    verses: computed(() => state.verses),
    practised(journeyId: string) {
      state.verses = [...state.verses.filter((v) => v !== journeyId), journeyId]
      save()
    },
    waiting: computed(() => state.waiting),
    waitAt(spot: LambiSpot) {
      state.waiting = { ...spot }
      save()
    },
    goOn() {
      if (!state.waiting) return
      state.waiting = null
      save()
    },
    pinned: computed(() => state.pinned),
    /** Into his stall: he is not seen anywhere until `unpin` (the button "Come out" in the stall). */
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
      lastBefore = null
      spots.clear()
      onWalkScreen.value = false
      paintWithMe.value = false
      sheet.value = null
      explainRequest.value = 0
      explaining.value = false
    }
  }
}
