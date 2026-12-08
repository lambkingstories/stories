/**
 * What the app knows about Lamby, the lamb that lives in it: whether he is switched on (the parents can turn him off), whether he has introduced himself, and
 * where the child was last. Kept in the memory of the phone. The places where he likes to sit (the pictures of the lamb on the pages) report themselves here too.
 * There is no hunger and nothing to look after: a child must not feel that she depends on it (Anton 5.12.2026).
 */
import { computed, reactive, ref, shallowReactive, shallowRef } from 'vue'
import useSoundSettings from '@/use/useSoundSettings'

const KEY = 'lk-lambi-v1'

interface Saved {
  enabled: boolean
  introduced: boolean
  /** Set while he is in his stall ("Go to your stall"), null while he is out. (The two numbers are left over from the time he stayed on a spot.) */
  pinned: { fx: number; fy: number } | null
  /** "Wait here": the screen and the spot (of the page) where he sits and keeps quiet until "walk again". */
  waiting: LambiSpot | null
  /** "Come along" (Anton 7.12.2026): she walks with the child through the app. Else (the standard) she is only on the start page. */
  follow: boolean
  /** The parents' switch "Lamby quieter": he hops and speaks by himself much less often. */
  calm: boolean
  /** Where the child was last (so that he can ask on the next opening: "shall we go on?"). */
  last: LambiLast | null
  /** The day (yyyy-mm-dd) on which he last got tired in the evening: once a day only. */
  tiredDay: string
  /** The adventures whose memory verse has been practised with him (the newest last). */
  verses: string[]
  /** "Adventure with Lamby": he comes along on the maps and helps in the games, until the child goes on alone. */
  along: boolean
  /** His loudness from "Lamby's stall" (0 to 1); null as long as nobody has set it: then he is as loud as the reading voice. */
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

const fresh = (): Saved => ({ enabled: true, introduced: false, pinned: null, follow: false, waiting: null, calm: false, last: null, tiredDay: '', verses: [], along: false, volume: null, muted: false })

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
      pinned: v.pinned && typeof v.pinned.fx === 'number' && typeof v.pinned.fy === 'number' ? { fx: v.pinned.fx, fy: v.pinned.fy } : null,
      follow: v.follow === true,
      // ("wait here" of an earlier version: it is the switch "come along / stay here" now)
      waiting: null,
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
/** Her voice is off at every start of the app until the child switches it on (Anton 5.12.2026: nobody wants an app that begins to talk). Not kept. */
const voiceOn = ref(false)
/** Where the child was when the app was opened (kept apart: this visit overwrites `state.last` at once). */
let lastBefore: LambiLast | null = state.last ? { ...state.last } : null

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* the memory may be full or blocked: Lamby simply forgets */
  }
}

/** The places where a lamb of a page sits (the pages register the picture of the lamb); he walks home to the first one that can be seen. */
const spots = shallowReactive(new Map<symbol, { el: HTMLElement; pose: string }>())

/** The screen the lamb is on is one where he may walk (set by his own layer in the app). */
const onWalkScreen = reactive({ value: false })

/** Lamby has led the child to the painting sheet: there he comes along with an idea (only for this visit, nothing is kept). */
const paintWithMe = reactive({ value: false })

/**
 * Lamby at the painting sheet only when the child asks for him (Anton 6.12.2026): he is not there by himself. `paintAsked` is true from the asking until the child sends him
 * away or leaves the sheet; `askRequest` counts the askings (he opens his small menu at each).
 */
const paintAsked = reactive({ value: false })
const askRequest = ref(0)
/** "Paint a field for me" was asked of her at the sheet (a counter): the painting app fills one empty field in the colour that is chosen. */
const paintFieldRequest = ref(0)
/** "Draw something for me" was asked of her at the free sheet (a counter): the painting app lets her draw a little picture with the chosen pen and colour. */
const drawRequest = ref(0)
/** She was asked to the good-night story (her menu): she lies down there although she does not walk along. Not kept. */
const tucked = ref(false)
/** Sent away from the painting sheet although she walks along: she stays away until the sheet is left. Not kept. */
const awayFromSheet = ref(false)
/** She lies down at "Good night" (how many sleepers are on the screen): the Lamby that walks around is not there too. */
const lyingDown = ref(0)

/** The painting sheet as it is open right now (for the Lamby in the corner): which picture of a coloring book, or a free sheet. Null while there is none. */
export interface LambiSheet {
  key: string
  page: { title: string; text: string; reference: string } | null
}
const sheet = shallowRef<LambiSheet | null>(null)

/** "Explain this page" was asked of the roaming Lamby (a counter), and whether Lamby is explaining right now (then the roaming one steps aside). */
const explainRequest = ref(0)
/** Her tutorial was asked for (a counter): she goes through the app step by step. */
const tutorialRequest = ref(0)
const explaining = ref(false)

/** Something went well (or not): the Lamby in the corner reacts. A counter, so that the same thing twice in a row is noticed. */
export type Cheer = 'right' | 'wrong' | 'done' | 'part'
const cheered = shallowRef<{ n: number; kind: Cheer }>({ n: 0, kind: 'done' })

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
      // leaving the sheet: he is not asked for any more
      if (!next) {
        paintAsked.value = false
        awayFromSheet.value = false
      }
    },
    paintAsked: computed(() => paintAsked.value),
    askRequest: computed(() => askRequest.value),
    paintFieldRequest: computed(() => paintFieldRequest.value),
    drawRequest: computed(() => drawRequest.value),
    askDraw() {
      drawRequest.value++
    },
    /** She was led to the sheet (not asked for there): she stays until the child sends her away or leaves. */
    stayAtSheet() {
      paintAsked.value = true
    },
    lyingDown: computed(() => lyingDown.value > 0),
    lieDown(on: boolean) {
      lyingDown.value = Math.max(0, lyingDown.value + (on ? 1 : -1))
    },
    askPaintField() {
      paintFieldRequest.value++
    },
    awayFromSheet: computed(() => awayFromSheet.value),
    tucked: computed(() => tucked.value),
    tuckIn(on: boolean) {
      tucked.value = on
    },
    /** The child asks for him at the painting sheet. */
    askAtSheet() {
      awayFromSheet.value = false
      paintAsked.value = true
      askRequest.value++
    },
    /** The child sends him away again. */
    sendAwayFromSheet() {
      awayFromSheet.value = true
      paintAsked.value = false
    },
    explainRequest: computed(() => explainRequest.value),
    tutorialRequest: computed(() => tutorialRequest.value),
    askTutorial() {
      tutorialRequest.value++
    },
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
    along: computed(() => state.along),
    setAlong(on: boolean) {
      state.along = on
      save()
    },
    voiceOn: computed(() => voiceOn.value),
    setVoiceOn(on: boolean) {
      voiceOn.value = on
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
    follow: computed(() => state.follow),
    setFollow(on: boolean) {
      state.follow = on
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
      voiceOn.value = false
      lastBefore = null
      spots.clear()
      onWalkScreen.value = false
      paintWithMe.value = false
      paintAsked.value = false
      askRequest.value = 0
      paintFieldRequest.value = 0
      drawRequest.value = 0
      tucked.value = false
      awayFromSheet.value = false
      lyingDown.value = 0
      sheet.value = null
      explainRequest.value = 0
      tutorialRequest.value = 0
      explaining.value = false
    }
  }
}
