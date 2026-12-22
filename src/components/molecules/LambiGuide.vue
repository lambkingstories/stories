<script setup lang="ts">
/**
 * Lamby, the lamb that lives in the app (Anton, 1.12./2.12.2026): one lamb for the whole app, with a life of his own. He lives on the tiles of the page: he sits
 * on the upper edge of a tile, hops from tile to tile, strolls a little along a tile, sits and looks around,
 * and says a tip. She never asks to be looked after (no hunger, nothing to feed; Anton 5.12.2026), and she is silent until the child switches her voice on. He is part of the page: when the page is scrolled he goes with his tile (he never follows the screen), so a child may have to look for him.
 * He is not busy while the page is being scrolled. A tap opens her small menu: explain this page, questions (buttons, nothing is typed), play (also her tricks), about her, and "go to your stall",
 * which keeps him on his tile until he is told to walk again. A finger moving over her (or three quick taps) pets her; held still and drawn, she is carried. On the screens of the games, the questions, the reader, the painting
 * sheet and the payments he is gone (he fades out and comes back).
 * The movement is made with CSS (a picture that glides, waddles and hops, with a soft shadow under it); when the animated poses are there (`maskottchen/neu/`) they take over.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import useChrome from '@/use/useChrome'
import useUserName from '@/use/useUserName'
import useLambi from '@/use/useLambi'
import { ALONG_SAYS } from '@/data/lambiAlong'
import { NOTICES, INVITES, MOODS, MOOD_ASK, PAGE_NAMES, REACT, TOURS, UI, INTRO, type Invite, type TourId } from '@/data/lambiTalk'
import { lambiMayWalkOn, nextTip, pickLine, toLang, withName } from '@/utils/lambiBrain'
import { noteVisit, takeNotice } from '@/use/useLambiNotice'
import { tabButton } from '@/utils/tabButton'
import useLambiPlayer from '@/use/useLambiPlayer'
import { freshOr } from '@/utils/lambiFresh'
import { HELP_UI, PAINT_GO, TOGETHER, areaForPage, type AreaId, type Question, type TogetherId } from '@/data/lambiHelp'
import LambiQuestions from '@/components/molecules/LambiQuestions.vue'
import LambiSound from '@/components/atoms/LambiSound.vue'
import { storyPlaying } from '@/use/useStoryVoice'
import { introSeen } from '@/utils/adventureIntro'
import useTapAway from '@/use/useTapAway'
import { COME_DELAY_MAX_MS, newTrip, pageIndex, seenAt, tripDone, tripPosition, type Trip } from '@/utils/lambiTrip'
import useLambiNeeds, { CARROT_MS, MEAL_MS, STAY_MS, type Need } from '@/use/useLambiNeeds'
import { hushLambi, speakLambi, lambiMouth, lambiTalking, soundIsOn } from '@/use/useLambiVoice'
import { isEvening, nextVerse } from '@/utils/lambiVerse'
import { HUNT_SIZE, pickScreen, pickTreasures, treasureImage, warmthOf, type TreasureId, type Warmth } from '@/utils/lambiTreasure'
import LambiVerse from '@/components/molecules/LambiVerse.vue'
import { journeys } from '@/data/adventures'
import useAdventure from '@/use/useAdventure'
import { dayKey } from '@/use/useActivity'
import { nextStageIndex } from '@/utils/adventureScore'
import { inBibleOrder } from '@/utils/continueJourney'
import useAdventureLock from '@/use/useAdventureLock'
import { prependBaseUrl } from '@/utils/function'
import { NEW_POSES, hasNewPose, newPoseUrl, oldPoseOf, oldPoseUrl, probeNewPose, speakingPose, type NewPose } from '@/utils/lambyPoses'

type Act = 'idle' | 'walk' | 'hop' | 'bounce' | 'pet'
type Trick = '' | 'salto' | 'dreh' | 'sprung' | 'tanz'
type Panel = '' | 'menu' | 'ask' | 'together' | 'pick' | 'verse'
interface Chip {
  key: string
  label: string
  /** How the button looks: the main one of the menu, the small ones, the quiet ones at its foot. */
  kind?: 'main' | 'soft' | 'quiet' | 'ask' | 'together'
  run: () => void
}
/** A tile of the page: its upper edge in the coordinates of the page (not of the screen). */
interface Tile {
  el: HTMLElement
  left: number
  /** The upper edge of the tile (for a spot of the page lamb: where its feet stood). */
  top: number
  /** Where his feet stand when he sits on it. */
  sitY: number
  width: number
  /** The empty place of the little lamb of a page: his home on that page. */
  spot: boolean
}

const { locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const { coloringMenuShown } = useChrome()
const lambi = useLambi()
// the name the child entered at the start (without one he does not say a name)
const { hasCustomName, userName } = useUserName()
const childName = computed(() => (hasCustomName.value ? userName.value.trim() : ''))
const lang = computed(() => toLang(String(locale.value)))
const ui = computed(() => UI[lang.value])

/** His size on the screen (px high): bigger on a tablet (Anton 3.12.2026: "make Lamby a bit bigger"). */
const SIZE = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) >= 600 ? 120 : 96
/** The least room above his feet: below this his head would be cut off at the top of the screen. */
const HEAD = SIZE + 30
/** How fast he walks (px per millisecond): a calm stroll, and a quicker walk when he shows the way. */
const STROLL = 0.045
const QUICK = 0.12

// ── where he is and what he does (all positions are in the coordinates of the page, measured from the layer he lives in)
const layerEl = ref<HTMLElement | null>(null)
/** The top of the layer on the screen (it is negative when the page is scrolled): turns a place of the page into a place of the screen. */
const layerTop = ref(0)
const pos = ref({ x: 0, y: 0 })
const moveStyle = ref('none')
const facing = ref<1 | -1>(1)
const pose = ref<NewPose>('sitzen')
const act = ref<Act>('idle')
const hopMs = ref(760)
const bubble = ref('')
const chips = ref<Chip[]>([])
const panel = ref<Panel>('')
const sparkles = ref(0)
/** The trick she is doing right now. */
const trick = ref<Trick>('')
/** A finger is stroking her, and how she leans into it (degrees). */
const petting = ref(false)
const lean = ref(0)
const modalOpen = ref(false)
const placed = ref(false)
/** The screen (the name of the route) he is on at the moment: on the other screens he is not there, until he comes over by himself (or is taken along). */
const homeRoute = ref('')
/** The game he plays with the child: tag (catch him), hide and seek (find him) or the treasure hunt (find what he has lost). */
const game = ref<'' | 'tag' | 'hide' | 'treasure'>('')
const catches = ref(0)
const hiding = ref(false)
const hideHint = ref('')
const TAG_GOAL = 3
/** Hide and seek: she hides this often. */
const HIDE_ROUNDS = 3
const hideFounds = ref(0)
/** Where he is hiding in the game (the name of a screen of the app): hide and seek goes through the whole app. */
const hideRoute = ref('')
/** The stars that come over his head when he has been caught. */
const stars = ref(0)
/** A finger holds him (he was picked up) / he has been put down somewhere and walks back to his place after a while. */
const holding = ref(false)
const dropped = ref(false)
/** For a moment after the child has left his screen he is still seen walking off at the side (while the screens slide). */
const lingering = ref(false)
/** He has walked off (or is on another screen) and has to walk in again when the child is back on his screen. */
const walkedOff = ref(false)
/**
 * The child has come to the screen where she hides, and her hiding place is not found yet: she is not drawn until it is (Anton 6.12.2026: she showed up for a moment at
 * the place she had on the screen before and then slipped away below).
 */
const settling = ref(false)
/** The start screen: the home of Lamby. After he has shown the way somewhere he walks back there. */
const HOME_ROUTE = 'app-main'
let returnTimer: ReturnType<typeof setTimeout> | undefined
let returnPending = false
/** The tile he sits on, and where on it (a share of its width). */
let perch: { el: HTMLElement; fx: number; spot: boolean } | null = null

// ── the pictures: the new set (without the Bible) where a file exists, else the old one. Walking, hopping and eating are small picture series.
const poseVersion = ref(0)
const frame = ref(0)
const hopPhase = ref(0)
const blinking = ref(false)
let frameTimer: ReturnType<typeof setInterval> | undefined
const have = (p: NewPose) => (poseVersion.value, hasNewPose(p) === true)
/** All the pictures of a series exist (else the series is not played and the pose stays, with the rocking of the old way). */
const seqOk = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => have(`${prefix}-${i + 1}` as NewPose)).every(Boolean)
const walkFrames = computed(() => seqOk('lauf', 4))
const hopFrames = computed(() => seqOk('huepf', 3))
/** What he is doing, as a picture (without the mouth). */
const stancePose = computed<NewPose>(() => {
  if (act.value === 'walk' && walkFrames.value) return `lauf-${frame.value + 1}` as NewPose
  if (act.value === 'hop' && hopFrames.value) return `huepf-${hopPhase.value + 1}` as NewPose
  if (act.value === 'pet' && have('streicheln')) return 'streicheln'
  if (act.value === 'bounce' && have('freuen')) return 'freuen'
  if (hiding.value && have('blick')) return 'blick'
  return pose.value
})
/** The picture that is on now: while he is heard, the mouth of that picture goes with the sound. */
const shownPose = computed<NewPose>(() => {
  const talks = lambiTalking.value ? speakingPose(stancePose.value, lambiMouth.value) : null
  const now = talks && have(talks) ? talks : stancePose.value
  return blinking.value && now === 'sitzen' && have('augen-zu') ? 'augen-zu' : now
})
const imgSrc = computed(() => (have(shownPose.value) ? newPoseUrl(shownPose.value) : oldPoseUrl(oldPoseOf(shownPose.value))))
/** The new `blick` picture already looks over an edge; the old way (cutting the sitting one in half) is only for when it is not there. */
const peeking = computed(() => hiding.value && !have('blick'))
watch(act, (a) => {
  clearInterval(frameTimer)
  frame.value = 0
  if (a === 'walk') frameTimer = setInterval(() => (frame.value = (frame.value + 1) % 4), 170)
})

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// (on the map of an adventure he comes along on the painted way itself, see `LambiPath`: no second lamb there)
const walkScreen = computed(() => lambiMayWalkOn(route.name, coloringMenuShown.value) && !(lambi.along.value && route.name === 'app-adventure-map') && !lambi.lyingDown.value)
const active = computed(() => lambi.enabled.value && walkScreen.value)
const pinned = computed(() => lambi.pinned.value)
/** "Wait here": he sits on his spot and says nothing by himself (Anton 5.12.2026). */

// ── timers (everything he does can be cut short by a tap)
let plan = 0
const timers = new Set<ReturnType<typeof setTimeout>>()
function wait(ms: number): Promise<boolean> {
  const mine = plan
  return new Promise((resolve) => {
    const t = setTimeout(() => {
      timers.delete(t)
      resolve(mine === plan)
    }, ms)
    timers.add(t)
  })
}
const moverEl = ref<HTMLElement | null>(null)
/**
 * Something else takes over while he is on his way: he stops where he is seen at this moment and stands. Without this the picture glided on to the old goal
 * while he already did something else, and the waiting that was cut off never set him down again ("he got stuck", Anton 3.12.2026).
 */
function freeze() {
  if (act.value !== 'walk' && act.value !== 'hop') return
  const el = moverEl.value
  const shown = el && typeof DOMMatrixReadOnly !== 'undefined' ? getComputedStyle(el).transform : ''
  if (shown && shown !== 'none') {
    const m = new DOMMatrixReadOnly(shown)
    moveStyle.value = 'none'
    pos.value = { x: m.m41, y: m.m42 }
  }
  act.value = 'idle'
}
function cancelPlan() {
  freeze()
  leap.value = false
  plan++
  dropped.value = false
  trick.value = ''
  petting.value = false
  for (const t of timers) clearTimeout(t)
  timers.clear()
}

// ── the tiles
const TILE_SELECTOR = '[data-lambi-perch], .read-hub .door, .lk-panel, .lk-card, .home-tile, [class*="tile"], [class*="-card"], section > button, .sheet-row'
const layerOrigin = () => {
  const r = layerEl.value?.getBoundingClientRect()
  return { left: r?.left ?? 0, top: r?.top ?? 0 }
}
const clampLeft = (x: number) => Math.max(SIZE * 0.5 + 10, Math.min(window.innerWidth - SIZE * 0.5 - 10, x))
/** All the tiles of the page (the whole page, not only what is on the screen now). */
function tiles(): Tile[] {
  const o = layerOrigin()
  const out: Tile[] = []
  for (const el of Array.from(document.querySelectorAll<HTMLElement>(TILE_SELECTOR)).slice(0, 160)) {
    if (el.closest('.z-bottom-nav, header, .lg, [role="dialog"]')) continue
    const r = el.getBoundingClientRect()
    if (r.width < 110 || r.height < 56 || r.left < -4 || r.right > window.innerWidth + 4) continue
    out.push({ el, left: r.left - o.left, top: r.top - o.top, width: r.width, sitY: r.top - o.top + 3, spot: false })
  }
  // the places of the little lambs of the page: that is where he is at home
  for (const { el } of lambi.spots.values()) {
    const r = el.getBoundingClientRect()
    if (r.width < 8 || r.height < 8 || r.left < -4 || r.right > window.innerWidth + 4) continue
    out.push({ el, left: r.left - o.left, top: r.bottom - o.top - 5, width: r.width, sitY: r.bottom - o.top - 2, spot: true })
  }
  return out
}
/** Where on the tile he sits: a share of its width, not too near the corners. */
const sitX = (t: Tile, fx: number) => clampLeft(t.left + t.width * fx)
const randomFx = () => 0.15 + Math.random() * 0.7
const screenY = (y: number) => y + layerTop.value
/** Is he on the screen right now (and not under the tab bar)? */
const onScreen = () => {
  const y = screenY(pos.value.y)
  // (his head must not be cut off at the top either)
  return y > HEAD - 20 && y < window.innerHeight - 110
}

/** He stays on his tile when the page changes under him (images that load, a window that is resized): only up and down, never sideways. */
function syncPerch() {
  if (!perch || !placed.value || act.value === 'walk' || act.value === 'hop') return
  if (!document.contains(perch.el)) {
    perch = null
    return
  }
  const o = layerOrigin()
  const r = perch.el.getBoundingClientRect()
  // the tile has been pushed out of the screen at the side (a carousel that is swiped): he stays where he is, he is not carried away with it
  if (r.right < 30 || r.left > window.innerWidth - 30) {
    perch = null
    return
  }
  const y = perch.spot ? r.bottom - o.top - 2 : r.top - o.top + 3
  if (Math.abs(y - pos.value.y) > 1.5) {
    moveStyle.value = 'none'
    pos.value = { x: pos.value.x, y }
  }
}

// ── movement: slow, with ease-in and ease-out
async function moveTo(x: number, y: number, speed = STROLL, hop = false, hopLength = 760, minMs = 900): Promise<boolean> {
  const dx = x - pos.value.x
  const dy = y - pos.value.y
  const dist = Math.hypot(dx, dy)
  if (dist < 6) return true
  if (Math.abs(dx) > 8) facing.value = dx >= 0 ? 1 : -1
  const ms = hop ? hopLength : Math.max(minMs, dist / speed)
  hopMs.value = ms
  moveStyle.value = `transform ${ms}ms cubic-bezier(0.45, 0.05, 0.55, 0.95)`
  act.value = hop ? 'hop' : 'walk'
  if (hop) {
    // crouch, in the air, landing
    hopPhase.value = 0
    void wait(ms * 0.2).then((ok) => ok && (hopPhase.value = 1))
    void wait(ms * 0.8).then((ok) => ok && (hopPhase.value = 2))
  }
  pos.value = { x, y }
  const ok = await wait(ms)
  if (ok) act.value = 'idle'
  return ok
}
/** How far one hop of a longer way goes (px). */
const HOP_STEP = 130
/**
 * A longer way (coming in, leaving, walking home): a row of little hops. A lamb that glided across the screen looked as if somebody pushed it
 * (Anton 3.12.2026: "all his movements have to be animated").
 */
async function travel(x: number, y: number, hopLength = 380): Promise<boolean> {
  const from = { ...pos.value }
  const dist = Math.hypot(x - from.x, y - from.y)
  if (dist < 6) return true
  if (reduced()) return moveTo(x, y, QUICK)
  const hops = Math.max(1, Math.round(dist / HOP_STEP))
  const mine = plan
  for (let i = 1; i <= hops; i++) {
    if (!(await moveTo(from.x + ((x - from.x) * i) / hops, from.y + ((y - from.y) * i) / hops, STROLL, true, hopLength)) || mine !== plan) return false
    // a short touch of the ground: the next hop starts its own movement
    if (i < hops && !(await wait(70))) return false
  }
  return true
}
function place(x: number, y: number) {
  moveStyle.value = 'none'
  pos.value = { x, y }
}
/** Two frames: a spot set without movement has to be drawn once before he moves from it (a timer as well: a screen that is not in front draws no frames). */
const frames = () =>
  new Promise<void>((resolve) => {
    const done = () => resolve()
    requestAnimationFrame(() => requestAnimationFrame(done))
    setTimeout(done, 120)
  })

/** He hops to another tile (and sits down on it). */
async function hopTo(t: Tile, fx = t.spot ? 0.5 : randomFx(), hopLength = 760): Promise<boolean> {
  perch = null
  const ok = await moveTo(sitX(t, fx), t.sitY, STROLL, true, hopLength)
  if (ok) perch = { el: t.el, fx, spot: t.spot }
  return ok
}

/** A big leap (tag, and when he jumps over to another screen): high in the air and quick. */
const leap = ref(false)
async function leapTo(x: number, y: number, ms = 440): Promise<boolean> {
  perch = null
  leap.value = true
  const ok = await moveTo(x, y, STROLL, true, ms)
  leap.value = false
  return ok
}
/** The screens of the tab bar and the name of their button. */
const ROUTE_TAB: Record<string, string> = { 'app-main': 'start', 'app-read': 'lesen', 'app-adventure': 'abenteuer', 'app-coloring': 'malen', 'app-profile': 'ich' }
/** Where her stall is: on the page "Spielen" (since 6.12.2026; before that under "Me"). She leaps onto its button, but does not jump or hide there by herself
 * (`ROUTE_TAB` is also the list of those screens, and each of them has a recorded name). */
const STALL_ROUTE = 'app-gameroom'
const LEAP_TAB: Record<string, string> = { ...ROUTE_TAB, [STALL_ROUTE]: 'spielen' }
/** Where her feet are when she sits on a thing: on its top edge, or right below it when it is so high on the screen that her head would be cut off
 * (the picture of the child in the header, which leads to "Me"). */
const seatY = (r: DOMRect, top: number, lift = 3) => (r.top - top + lift >= HEAD ? r.top - top + lift : r.bottom - top + SIZE + 6)
/** Leaps onto the button of a screen in the tab bar. `false` when there is none, or something else has taken over. */
async function leapOntoTab(target: string): Promise<boolean> {
  const tab = tabButton(LEAP_TAB[target] ?? '')
  if (!tab) return false
  layerTop.value = layerOrigin().top
  const o = layerOrigin()
  const r = tab.getBoundingClientRect()
  if (!(await leapTo(clampLeft(r.left + r.width / 2 - o.left), seatY(r, o.top, 4), 620))) return false
  tab.classList.add('lambi-ping')
  const ok = await wait(450)
  tab.classList.remove('lambi-ping')
  return ok
}
/** By himself he jumps over to another screen (Anton 3.12.2026): over its button in the bar. The child finds him there, or he comes back after a while. */
let lastJumpAway = 0
async function jumpAway() {
  // she does not leave the start page on her own
  if (!lambi.follow.value) return
  const here = String(route.name ?? '')
  const others = Object.keys(ROUTE_TAB).filter((r) => r !== here)
  const target = others[Math.floor(Math.random() * others.length)]!
  lastJumpAway = Date.now()
  const mine = plan
  pose.value = 'winken'
  const stays = say(pickLine(REACT.jumpAway![lang.value]).replace('{page}', PAGE_NAMES[target]![lang.value]), 2200)
  if (!(await wait(stays - 300)) || mine !== plan) return
  hush()
  sendTo(target, () => {
    clearTimeout(comeTimer)
    comeTimer = setTimeout(() => void comeOver(), 12000 + Math.random() * 8000)
  })
}

/** He hops back to where the child can see him (Anton 3.12.2026: "after explaining he was just gone, he should be there"). */
async function comeBack(line = '') {
  if (!active.value || !placed.value || pinned.value || game.value) return
  clearTimeout(comeTimer)
  const here = String(route.name ?? '')
  lingering.value = false
  walkedOff.value = false
  layerTop.value = layerOrigin().top
  // asking for help is no moment to run away to another page
  lastJumpAway = Date.now()
  if (here === homeRoute.value && onScreen()) {
    if (line) say(line, 3200)
    return
  }
  cancelPlan()
  const mine = plan
  place(Math.random() < 0.5 ? window.innerWidth + SIZE : -SIZE, window.innerHeight * 0.55 - layerTop.value)
  homeRoute.value = here
  if (!(await stepIn(mine))) return
  pose.value = 'winken'
  if (line) say(line, 3200)
  nextAction = Date.now() + 9000
}
/** Since when he has been out of sight on his screen (0: he can be seen). */
let outOfSight = 0

// ── what he says
let lastLine = ''
let bubbleTimer: ReturnType<typeof setTimeout> | undefined
let lastParts: string[] = []
/** "Sound on" was tapped: the line in the bubble is said now, and the bubble stays as long as it takes. */
function sayNow() {
  const heard = speakLambi(lastParts, lang.value)
  clearTimeout(bubbleTimer)
  bubbleTimer = setTimeout(
    () => {
      bubble.value = ''
      chips.value = []
    },
    Math.max(chips.value.length ? 9000 : 4200, heard + 600)
  )
}
/** Shows the bubble and says the line; gives back how long the bubble stays (never shorter than the recording). */
function say(text: string, ms = 4200, withChips: Chip[] = [], voiceParts: string[] = [text]): number {
  const spoken = withName(text, childName.value)
  lastParts = voiceParts
  const heard = speakLambi(voiceParts, lang.value)
  const stays = Math.max(withChips.length ? Math.max(ms, 9000) : ms, heard ? heard + 600 : 0)
  bubble.value = spoken
  chips.value = withChips
  lastLine = text
  clearTimeout(bubbleTimer)
  bubbleTimer = setTimeout(() => {
    bubble.value = ''
    chips.value = []
  }, stays)
  return stays
}
/** The bubble goes away; her voice stops with it, unless it is let finish (a change of page). */
function hush(finishSentence = false) {
  if (!finishSentence) hushLambi()
  clearTimeout(bubbleTimer)
  bubble.value = ''
  chips.value = []
}
// a short tap anywhere else: the bubble goes away, and she stops talking
useTapAway(
  () => !!bubble.value,
  () => {
    // (also in the middle of her introduction: that is enough of it then)
    if (introducing) {
      introducing = false
      lambi.markIntroduced()
      cancelPlan()
      pose.value = 'sitzen'
    }
    hush()
  }
)
// The bubble is placed by measure: above him, or under him when there is no room up there, and always wholly on the screen (never cut off at an edge, never
// behind the tab bar; Anton 3.12.2026). The little tail stays pointed at him.
const bubbleEl = ref<HTMLElement | null>(null)
const bubbleBelow = ref(false)
const bubbleNoTail = ref(false)
const bubbleStyle = ref<Record<string, string>>({})
/** The room that stays free at the top (the status bar of the phone) and at the foot (the tab bar). */
const TOP_EDGE = 44
const FOOT_EDGE = 96
const SIDE_EDGE = 8
function fitBubble() {
  const el = bubbleEl.value
  const anchor = el?.parentElement
  if (!el || !anchor) return
  const w = el.offsetWidth || 220
  const h = el.offsetHeight || (chips.value.length ? 190 : 90)
  const aw = anchor.offsetWidth || SIZE
  const ah = anchor.offsetHeight || SIZE
  // where he is going to be (not where he is in the middle of a walk), as a place on the screen
  const x = pos.value.x + layerOrigin().left
  const feet = screenY(pos.value.y)
  const seen = feet > 0 && feet < window.innerHeight + ah
  const gap = 12
  const roomAbove = feet - ah - gap - TOP_EDGE
  const roomBelow = window.innerHeight - FOOT_EDGE - feet - gap
  const below = roomAbove < h && roomBelow > roomAbove
  let left = x - w / 2
  let top = below ? feet + gap : feet - ah - gap - h
  // a lamb that has been scrolled away keeps his bubble with him; one that can be seen has it wholly on the screen
  if (seen) {
    left = Math.max(SIDE_EDGE, Math.min(window.innerWidth - SIDE_EDGE - w, left))
    top = Math.max(TOP_EDGE, Math.min(window.innerHeight - FOOT_EDGE - h, top))
  }
  bubbleBelow.value = below
  // pushed over him: the tail would point nowhere
  bubbleNoTail.value = below ? top < feet + gap - 6 : top + h > feet - ah - gap + 6
  bubbleStyle.value = {
    left: `${Math.round(left - (x - aw / 2))}px`,
    top: `${Math.round(top - (feet - ah))}px`,
    '--tail': `${Math.round(Math.max(18, Math.min(w - 18, x - left)))}px`
  }
}
watch([bubble, chips, () => pos.value.x, () => pos.value.y, layerTop], () => fitBubble(), { flush: 'post' })

// ── a life of his own: calm, with long pauses
let sessionStart = Date.now()
let lastScroll = 0
let lastTip = Date.now()
let nextAction = Date.now() + 6000
let moodAsked = false
const toldTips = new Set<string>()
const busy = () => lambiTalking.value || !!trip.value || act.value === 'walk' || act.value === 'hop' || act.value === 'pet' || petting.value || !!trick.value || !!bubble.value || !!panel.value || !!game.value || !!guide.value || holding.value || dropped.value

async function randomAction() {
  // "Lamby quieter" (the parents' switch): much longer rests, no jumping off to another page
  nextAction = Date.now() + (lambi.calm.value ? 30000 + Math.random() * 20000 : 9000 + Math.random() * 9000)
  // only what the child can see: a lamb that is somewhere else on the page keeps quiet until the page is scrolled to him
  if (!onScreen()) return
  // now and then he jumps over to another screen (not in the first moments, not more than about once a minute)
  const now = Date.now()
  if (!lambi.calm.value && now - sessionStart > 30000 && now - lastJumpAway > 90000 && !introducing && Math.random() < 0.3) {
    await jumpAway()
    return
  }
  // when it is time to say something, she often does (Anton 10.12.2026: "she hardly talks"): about every two minutes
  if (!lambi.calm.value && now - lastTip >= TIP_EVERY_MS && Math.random() < 0.55) {
    tip()
    return
  }
  const roll = Math.random()
  if (roll < 0.45) {
    // to a tile near him: the next one, mostly on the screen
    const here = perch?.el
    const near = tiles().filter((t) => t.el !== here && Math.hypot(sitX(t, 0.5) - pos.value.x, t.top - pos.value.y) < 560 && screenY(t.top) > HEAD && screenY(t.top) < window.innerHeight - 130)
    const t = near[Math.floor(Math.random() * near.length)]
    if (t) {
      pose.value = 'sitzen'
      await hopTo(t)
      return
    }
  }
  if (roll < 0.62 && perch && !perch.spot && perch.el.getBoundingClientRect().left > -4 && perch.el.getBoundingClientRect().right < window.innerWidth + 4) {
    // a stroll along the edge of his tile
    const fx = randomFx()
    const o = layerOrigin()
    const r = perch.el.getBoundingClientRect()
    pose.value = 'sitzen'
    if (await moveTo(clampLeft(r.left - o.left + r.width * fx), pos.value.y, STROLL)) if (perch) perch.fx = fx
    return
  }
  if (roll < 0.92) {
    pose.value = (['denken', 'winken', 'stift', 'sitzen'] as const)[Math.floor(Math.random() * 4)]!
    await wait(5500)
    pose.value = 'sitzen'
    return
  }
  tip()
}

const TIP_EVERY_MS = 100 * 1000
function tip() {
  const now = Date.now()
  if (now - lastTip < (lambi.calm.value ? 8 * 60 * 1000 : TIP_EVERY_MS)) return
  lastTip = now
  if (!moodAsked && now - sessionStart > 60000) {
    moodAsked = true
    askMood()
    return
  }
  // now and then he suggests something (rarely, and never twice in a row: see `invite`)
  if (Math.random() < 0.65 && invite()) return
  pose.value = (['winken', 'denken', 'stift', 'sitzen'] as const)[Math.floor(Math.random() * 4)]!
  say(nextTip(String(route.name ?? ''), lang.value, toldTips), 5200)
}

// ── she has noticed something (a stage, a story, a picture ...): one sentence about it, as soon as the child can see her again
let noticeFrom = 0
let lastNoticeLine = ''
function remark(now: number): boolean {
  if (now < noticeFrom || introducing) return false
  // "Lamby quieter": only a whole adventure is worth a word then
  const kind = takeNotice(now, lambi.calm.value ? ['journey'] : undefined)
  if (!kind) return false
  const line = pickLine(NOTICES[kind][lang.value], lastNoticeLine)
  lastNoticeLine = line
  lastTip = now
  nextAction = Math.max(nextAction, now + 9000)
  pose.value = kind === 'game' || kind === 'painted' || kind === 'story' ? 'winken' : 'freuen'
  say(line, 5200)
  return true
}

// ── suggestions: "shall we paint?", "shall we play tag?" ... not more than one in two minutes, none in the first moments, and none after a "not now" for a while
let lastInvite = 0
let quietUntil = 0
let declined = 0
function invite(): boolean {
  const now = Date.now()
  if (now < quietUntil || now - lastInvite < (lambi.calm.value ? 10 : 2) * 60 * 1000 || now - sessionStart < 45 * 1000) return false
  lastInvite = now
  // sometimes it is a memory verse of an adventure the child has finished
  if (verseWaiting() && Math.random() < 0.25) {
    offerVerse()
    return true
  }
  const inv = INVITES[Math.floor(Math.random() * INVITES.length)]!
  pose.value = 'winken'
  say(inv.text[lang.value], 12000, [
    { key: 'yes', label: ui.value.yes!, run: () => acceptInvite(inv) },
    {
      key: 'later',
      label: ui.value.later!,
      run: () => {
        hush()
        declined++
        // after the second "not now" he keeps quiet for a long time
        quietUntil = Date.now() + (declined >= 2 ? 25 : 10) * 60 * 1000
      }
    }
  ])
  return true
}
function acceptInvite(inv: Invite) {
  hush()
  if ('tour' in inv.act) showWay(inv.act.tour)
  else if ('paint' in inv.act) choose('paint')
  else choose(inv.act.game)
}

// ── "Adventure with Lamby": he comes along (on the map and in the games, see `data/lambiAlong.ts`)
function startAlong() {
  lambi.setAlong(true)
  lambi.unpin()
  closePanel()
  // the adventure the child was in last, as long as there is something left to do there
  const last = lambi.last.value
  const journey = last?.kind === 'adventure' ? journeys.find((j) => j.id === last.id) : undefined
  if (journey && !adventureLock.isClosed(journey.id)) {
    void router.push({ name: 'app-adventure-map', params: { journeyId: journey.id } })
    return
  }
  const line = ALONG_SAYS.pick[lang.value]
  if (String(route.name ?? '') !== 'app-adventure') void router.push({ name: 'app-adventure' })
  // on the very first visit the welcome of the page speaks (AdventureWelcome)
  if (introSeen()) setTimeout(() => say(line, 7000), 700)
}

// ── "Do you remember?" (Anton 3.12.2026): where the child was last. Kept while the child is there, asked once on the next opening of the app
const adventure = useAdventure()
const adventureLock = useAdventureLock()
function rememberPlace() {
  const name = String(route.name ?? '')
  const journeyId = String(route.params?.journeyId ?? '')
  const bookId = String(route.params?.bookId ?? '')
  if ((name === 'app-adventure-map' || name === 'app-adventure-stage') && journeyId) lambi.remember({ kind: 'adventure', id: journeyId })
  else if (name === 'app-reader' && bookId) lambi.remember({ kind: 'book', id: bookId })
}
watch(() => route.fullPath, rememberPlace)
watch(() => lambi.sheet.value?.key, (key) => key && lambi.remember({ kind: 'picture', id: '' }))

let recallDone = false
/** Asks "shall we go on?"; `false` when there is nothing to go back to. */
function recall(): boolean {
  if (recallDone) return false
  recallDone = true
  const last = lambi.takeLastBefore()
  if (!last || String(route.name ?? '') !== HOME_ROUTE) return false
  let line = ''
  let spoken = ''
  let go: () => void
  if (last.kind === 'adventure') {
    const journey = journeys.find((j) => j.id === last.id)
    // finished or closed for this child: there is nothing to go on with
    if (!journey || nextStageIndex(journey, adventure.progressOf(journey.id)) === null || adventureLock.isClosed(journey.id)) return false
    line = REACT.recallAdventure![lang.value][0]!.replace('{title}', journey.title)
    spoken = line
    go = () => void router.push({ name: 'app-adventure-map', params: { journeyId: journey.id } })
  } else if (last.kind === 'book') {
    line = spoken = REACT.recallBook![lang.value][0]!
    go = () => void router.push({ name: 'app-reader', params: { bookId: last.id } })
  } else {
    line = spoken = REACT.recallPicture![lang.value][0]!
    go = () => startGuide('meinebilder')
  }
  pose.value = 'winken'
  lastTip = Date.now()
  say(
    line,
    14000,
    [
      {
        key: 'yes',
        label: ui.value.yes!,
        run: () => {
          hush()
          go()
        }
      },
      { key: 'later', label: ui.value.later!, run: () => hush() }
    ],
    [spoken]
  )
  return true
}

// ── the evening: once a day he yawns, offers the good-night story and, if nothing happens, falls asleep. A tap wakes him.
const asleep = ref(false)
let sleepAt = 0
const SLEEP_AFTER_MS = 45000
function mayGetTired(now: number): boolean {
  const today = dayKey()
  return isEvening(new Date(now)) && lambi.tiredDay.value !== today && now - sessionStart > 60000 && String(route.name ?? '') !== 'app-goodnight'
}
function getTired() {
  cancelPlan()
  lambi.setTiredDay(dayKey())
  sleepAt = Date.now() + SLEEP_AFTER_MS
  pose.value = 'gaehnen'
  say(REACT.tired![lang.value][0]!, 14000, [
    {
      key: 'yes',
      label: ui.value.yes!,
      run: () => {
        sleepAt = 0
        void startGuide('gutenacht')
      }
    },
    {
      key: 'later',
      label: ui.value.later!,
      run: () => {
        hush()
        pose.value = 'gaehnen'
        sleepAt = Date.now() + SLEEP_AFTER_MS
      }
    }
  ])
}
function fallAsleep() {
  sleepAt = 0
  cancelPlan()
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  returnPending = false
  asleep.value = true
  act.value = 'idle'
  pose.value = 'schlafen'
  say(REACT.sleep![lang.value][0]!, 4200)
}
function wakeUp() {
  asleep.value = false
  pose.value = 'gaehnen'
  say(REACT.wake![lang.value][0]!, 9000, menuChips())
  nextAction = Date.now() + 12000
}

// ── a memory verse of a finished adventure
const verseId = ref('')
const finishedIds = () =>
  inBibleOrder(journeys)
    .filter((j) => {
      const p = adventure.progressOf(j.id)
      return !!p && Object.keys(p.stages).length > 0 && nextStageIndex(j, p) === null
    })
    .map((j) => j.id)
/** Is there a verse that has not been practised yet? (Then he brings it up by himself now and then.) */
const verseWaiting = () => finishedIds().some((id) => !lambi.verses.value.includes(id))
const hasVerse = computed(() => panel.value === 'together' && finishedIds().length > 0)
function openVerse() {
  const id = nextVerse(finishedIds(), lambi.verses.value)
  if (!id) return
  openPanel('verse')
  verseId.value = id
}
function offerVerse() {
  pose.value = 'winken'
  say(REACT.verseOffer![lang.value][0]!, 12000, [
    { key: 'yes', label: ui.value.yes!, run: () => openVerse() },
    { key: 'later', label: ui.value.later!, run: () => hush() }
  ])
}
function verseDone() {
  lambi.practised(verseId.value)
  sparkles.value++
}
function closeVerse() {
  closePanel()
  pose.value = 'freuen'
  say(pickLine(REACT.verseDone![lang.value]), 4200)
  void celebrate()
}

function askMood() {
  say(
    MOOD_ASK[lang.value],
    12000,
    MOODS.map((m) => ({
      key: m.id,
      label: `${m.icon} ${m.label[lang.value]}`,
      run: () => {
        const reaction: Chip[] = m.tour ? [{ key: 'go', label: ui.value.go!, run: () => void startGuide(m.tour!) }] : []
        say(m.reply[lang.value], 7000, reaction)
        pose.value = m.id === 'sad' ? 'traurig' : 'freuen'
        if (m.id !== 'sad') void celebrate()
      }
    }))
  )
}

async function celebrate() {
  sparkles.value++
  if (!reduced()) {
    act.value = 'bounce'
    await wait(700)
    if (act.value === 'bounce') act.value = 'idle'
  }
  pose.value = 'sitzen'
}

// ── touch: a tap opens the menu. A finger moving over her, or three quick taps, pets her. A long press (held still) picks her up: she can be carried anywhere
// and put down there, stays a while and walks back to her place.
/** So far has a finger to move over her before she is carried: then it is stroking. */
const STROKE_FROM = 14
/** Three taps within this time pet her. */
const TAPS_MS = 900
let taps: number[] = []
let strokeAt = { x: 0, y: 0 }
let strokeWay = 0
let pressTimer: ReturnType<typeof setTimeout> | undefined
let pressArmed = false
let petted = false
let pressStart = { x: 0, y: 0 }
let grabAt = { x: 0, y: 0 }
let pressId = -1
let pressEl: HTMLElement | null = null
/** The tile he sat on when he was picked up (he walks back to it). */
let backTo: { el: HTMLElement; fx: number; spot: boolean } | null = null
function onPressDown(e: PointerEvent) {
  petted = false
  petting.value = false
  clearTimeout(pressTimer)
  pressArmed = false
  // never in a game: a finger that stays a little longer on him is a catch (and not a pick-up, which stopped the game before).
  // In tag the touch itself counts at once: he is off so quickly that the finger would often not be on him any more when it is lifted
  if (game.value === 'tag') {
    petted = true
    caught()
    return
  }
  if (game.value) return
  pressStart = { x: e.clientX, y: e.clientY }
  pressId = e.pointerId
  pressEl = e.currentTarget as HTMLElement
  pressArmed = true
  strokeAt = { x: e.clientX, y: e.clientY }
  strokeWay = 0
  try {
    // (the stroke keeps going when the finger slides a little off her)
    pressEl.setPointerCapture(pressId)
  } catch {
    // (without it the stroke ends at her edge)
  }
  pressTimer = setTimeout(grab, 450)
}
function grab() {
  pressArmed = false
  petted = true
  asleep.value = false
  sleepAt = 0
  if (introducing) {
    introducing = false
    lambi.markIntroduced()
  }
  backTo = perch
  cancelPlan()
  hush()
  panel.value = ''
  act.value = 'idle'
  perch = null
  holding.value = true
  grabAt = { x: pos.value.x, y: pos.value.y }
  pose.value = 'staunen'
  try {
    pressEl?.setPointerCapture(pressId)
  } catch {
    // (a device without it: he is still carried while the finger stays on him)
  }
  say(pickLine(REACT.grab![lang.value]), 1800)
}
function onPressMove(e: PointerEvent) {
  if (petting.value) {
    stroke(e)
    return
  }
  if (!holding.value) {
    // a finger that moves over her before she is picked up strokes her
    if (pressArmed && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > STROKE_FROM) startStroke(e)
    return
  }
  const o = layerOrigin()
  layerTop.value = o.top
  const x = clampLeft(e.clientX - o.left)
  // his feet are a little under the finger, and he stays on the screen
  const feet = Math.max(HEAD, Math.min(window.innerHeight - 100, e.clientY + 30))
  if (Math.abs(x - pos.value.x) > 2) facing.value = x > pos.value.x ? 1 : -1
  moveStyle.value = 'none'
  pos.value = { x, y: feet - o.top }
}
function onPressUp() {
  clearTimeout(pressTimer)
  pressArmed = false
  if (petting.value) {
    endStroke()
    return
  }
  if (!holding.value) return
  try {
    pressEl?.releasePointerCapture(pressId)
  } catch {
    // (nothing to release)
  }
  drop()
}
/** The finger slides off before she is held: no pick-up (once she is held or stroked the finger is captured and stays with her). */
function onPressLeave() {
  if (holding.value || petting.value) return
  clearTimeout(pressTimer)
  pressArmed = false
}

/** He is put down: where the finger lets go. He stays there a little while, then walks back to the tile where he sat (or home). */
function drop() {
  holding.value = false
  // not carried at all (only held): she simply sits down again
  if (Math.hypot(pos.value.x - grabAt.x, pos.value.y - grabAt.y) < 16) {
    perch = backTo
    pose.value = 'sitzen'
    nextAction = Date.now() + 5000
    return
  }
  cancelPlan()
  dropped.value = true
  const mine = plan
  pose.value = 'sitzen'
  say(pickLine(REACT.drop![lang.value]), 3400)
  if (!reduced()) {
    act.value = 'bounce'
    void wait(700).then((ok) => ok && act.value === 'bounce' && (act.value = 'idle'))
  }
  void walkBackLater(mine)
}
async function walkBackLater(mine: number) {
  if (!(await wait(reduced() ? 3000 : 14000)) || mine !== plan) return
  dropped.value = false
  if (pinned.value || game.value || panel.value || !visible.value) return
  const old = backTo
  let target = old && document.contains(old.el) ? tiles().find((t) => t.el === old.el && screenY(t.sitY) > HEAD && screenY(t.sitY) < window.innerHeight - 120) : undefined
  target ??= homeTile()
  if (!target) return
  const fx = old && target.el === old.el ? old.fx : target.spot ? 0.5 : randomFx()
  pose.value = 'sitzen'
  if (await travel(sitX(target, fx), target.sitY)) perch = { el: target.el, fx, spot: target.spot }
  nextAction = Date.now() + 9000
}

// ── petting: she closes her eyes, leans into the finger and little stars rise
let lastSpark = 0
function startStroke(e: PointerEvent) {
  clearTimeout(pressTimer)
  pressArmed = false
  petted = true
  asleep.value = false
  sleepAt = 0
  stopTrip()
  cancelPlan()
  hush()
  panel.value = ''
  pose.value = 'sitzen'
  act.value = 'pet'
  petting.value = true
  lastSpark = Date.now()
  sparkles.value++
  stroke(e)
}
function stroke(e: PointerEvent) {
  const dx = e.clientX - strokeAt.x
  strokeWay += Math.abs(dx) + Math.abs(e.clientY - strokeAt.y)
  strokeAt = { x: e.clientX, y: e.clientY }
  if (dx) lean.value = Math.max(-9, Math.min(9, lean.value * 0.6 + dx * 0.7))
  if (Date.now() - lastSpark > 550) {
    lastSpark = Date.now()
    sparkles.value++
  }
}
function endStroke() {
  petting.value = false
  lean.value = 0
  enjoy()
}
/** What comes after a stroke (and what three quick taps do): she enjoys it a moment longer. */
function enjoy() {
  act.value = 'pet'
  sparkles.value++
  say(pickLine(REACT.pet![lang.value], lastLine), 3200)
  nextAction = Date.now() + 7000
  void wait(2200).then((ok) => {
    if (!ok || act.value !== 'pet') return
    act.value = 'idle'
    pose.value = 'sitzen'
  })
}
function pet() {
  cancelPlan()
  hush()
  panel.value = ''
  pose.value = 'sitzen'
  enjoy()
}

function onTap() {
  // on the way into her stall she is not held up
  if (goingHome) return
  // tapped on her way: she stops here
  stopTrip()
  if (petted) {
    petted = false
    return
  }
  if (panel.value || goingHome) return
  // a tap while he introduces himself: he has said hello, the child knows him now
  if (introducing) {
    introducing = false
    lambi.markIntroduced()
  }
  // in the games a tap on him is what the child is trying to do
  if (game.value === 'tag') {
    caught()
    return
  }
  if (game.value === 'hide') {
    if (hiding.value) found()
    return
  }
  if (game.value === 'treasure') {
    sayLost()
    return
  }
  // while he leads the way a tap on him says the step again
  if (guide.value) {
    guideEl?.classList.remove('lambi-here')
    guideEl = null
    void guideStep()
    return
  }
  if (asleep.value) {
    wakeUp()
    return
  }
  sleepAt = 0
  const now = Date.now()
  taps = [...taps.filter((t) => now - t < TAPS_MS), now]
  if (taps.length >= 3) {
    taps = []
    pet()
    return
  }
  cancelPlan()
  act.value = 'idle'
  pose.value = 'winken'
  if (!reduced()) {
    act.value = 'bounce'
    void wait(700).then(() => {
      if (act.value === 'bounce') act.value = 'idle'
    })
  }
  // now and then she just bleats; the menu is a window of picture tiles (Anton 9.12.2026, design A)
  const line = Math.random() < BAA_SHARE ? REACT.baa![lang.value] : REACT.found![lang.value]
  say(pickLine(line, lastLine), 3500)
  openPanel('menu')
}
/** How often a tap is answered with a bleat. */
const BAA_SHARE = 0.45
/** The menu of a tap (Anton 5.12.2026: finer and smaller; 6.12.2026 without "About you", which is found under the questions anyway): explaining the page first, then a few small things, and the quiet ones at the foot. */
function menuChips(): Chip[] {
  return [
    { key: 'explain', kind: 'main', label: ui.value.explainPage!, run: explainPage },
    { key: 'ask', kind: 'soft', label: helpUi.value.ask, run: openQuestions },
    { key: 'together', kind: 'soft', label: helpUi.value.together, run: () => openPanel('together') },
    // one switch (Anton 7.12.2026): she is on the start page; "come along" takes her through the app, "stay here" sends her back to it
    { key: 'follow', kind: 'quiet', label: lambi.follow.value ? helpUi.value.waitHere : helpUi.value.goOn, run: toggleFollow },
    { key: 'stay', kind: 'quiet', label: ui.value.stay!, run: () => void goToStall() }
  ]
}
/** The picture tiles of the menu (one word each), and the round buttons under them. */
const MENU_TILES: TogetherId[] = ['paint', 'adventure', 'story', 'night', 'quiz', 'puzzle', 'memory']
const menuTiles = computed(() => MENU_TILES.map((id) => TOGETHER.find((t) => t.id === id)!))
const menuRounds = computed(() => {
  const chip = (key: string) => menuChips().find((c) => c.key === key)!
  const follow = chip('follow')
  return [
    { key: 'ask', icon: 'maskottchen/neu/denken', label: helpUi.value.roundAsk, run: chip('ask').run },
    { key: 'explain', icon: 'maskottchen/neu/schild', label: helpUi.value.roundExplain, run: chip('explain').run },
    { key: 'tutorial', icon: 'maskottchen/neu/kompass', label: helpUi.value.roundTour, run: () => void startTutorial() },
    { key: 'follow', icon: 'maskottchen/neu/lauf-2', label: follow.label, run: follow.run }
  ]
})
const menuStay = computed(() => menuChips().find((c) => c.key === 'stay')!)
const isMenu = computed(() => chips.value.some((c) => c.kind === 'main'))
const upperChips = computed(() => (isMenu.value ? chips.value.filter((c) => c.kind !== 'quiet') : chips.value))
const footChips = computed(() => (isMenu.value ? chips.value.filter((c) => c.kind === 'quiet') : []))

// ── tricks: one after the other, each with its own little movement
const TRICKS: Exclude<Trick, ''>[] = ['salto', 'dreh', 'sprung', 'tanz']
const TRICK_MS: Record<Exclude<Trick, ''>, number> = { salto: 1500, dreh: 1500, sprung: 1300, tanz: 2600 }
let trickAt = 0
async function doTrick() {
  stopTrip()
  if (game.value) endGame(true)
  if (guide.value) endGuide()
  asleep.value = false
  sleepAt = 0
  closePanel()
  cancelPlan()
  hush()
  act.value = 'idle'
  pose.value = 'freuen'
  const name = TRICKS[trickAt++ % TRICKS.length]!
  const mine = plan
  const stays = say(REACT[`trick_${name}`]![lang.value][0]!, 1100)
  if (!(await wait(Math.max(900, stays - 500))) || mine !== plan) return
  // the bubble would stand in the way of the movement; what she is saying is finished
  hush(true)
  pose.value = name === 'salto' || name === 'sprung' ? 'huepf-2' : 'freuen'
  trick.value = name
  if (!(await wait(TRICK_MS[name])) || mine !== plan) return
  trick.value = ''
  pose.value = 'winken'
  sparkles.value++
  nextAction = Date.now() + 9000
  say(pickLine(REACT.trickDone![lang.value], lastLine), 7000, [{ key: 'trick', label: ui.value.trickAgain!, run: () => void doTrick() }])
}

function openPanel(p: Panel) {
  sleepAt = 0
  cancelPlan()
  hush()
  panel.value = p
}
function closePanel() {
  panel.value = ''
  nextAction = Date.now() + 6000
}

/** "I have a question": which part of the app it is about. */
const helpUi = computed(() => HELP_UI[lang.value])
const topic = ref<AreaId | null>(null)
function openTopic(id: AreaId | null) {
  topic.value = id
  panel.value = 'ask'
}
/** The questions open with the part of the app the child is on. */
function openQuestions() {
  openPanel('ask')
  topic.value = areaForPage(String(route.name ?? ''))
}
const picture = (icon: string) => prependBaseUrl(`images/${icon}.webp`)
const together = computed(() => TOGETHER.filter((t) => t.id !== 'verse' || hasVerse.value))
const togetherGroups = computed(() => [
  { id: 'app', title: helpUi.value.inApp, items: together.value.filter((t) => t.group === 'app') },
  { id: 'games', title: helpUi.value.withGames, items: together.value.filter((t) => t.group === 'games') },
  { id: 'lambi', title: helpUi.value.withLambi, items: together.value.filter((t) => t.group === 'lambi') }
])
/** Her tutorial: on the start page (the tab bar is there) she steps aside and the corner Lamby goes through the app (see `LambiCorner`). */
async function startTutorial() {
  closePanel()
  cancelPlan()
  hush()
  if (String(route.name ?? '') !== 'app-main') {
    await router.push({ name: 'app-main' })
    // (a plain timer: the change of screen cuts her own waits short)
    setTimeout(() => lambi.askTutorial(), 600)
    return
  }
  lambi.askTutorial()
}
/** "Explain this page": he steps aside and the corner Lamby points at the things of the screen (see `LambiCorner`). */
function explainPage() {
  closePanel()
  cancelPlan()
  hush()
  lambi.askExplain()
}

/** A question was tapped: the questions disappear and he answers in his speech bubble (with a way to go there, or to ask one more). */
function ask(question: Question) {
  const area = topic.value
  closePanel()
  cancelPlan()
  const next: Chip[] = []
  if (question.tour) {
    const id = question.tour
    next.push({ key: 'go', kind: 'together', label: ui.value.go!, run: () => showWay(id) })
  }
  if (question.trick) next.push({ key: 'trick', kind: 'together', label: ui.value.trick!, run: () => void doTrick() })
  next.push({ key: 'more', kind: 'ask', label: ui.value.another!, run: () => openTopic(area) })
  act.value = 'idle'
  pose.value = 'winken'
  say(question.a[lang.value], 14000, next)
}

/** "Come along" / "Stay here": whether she walks with the child through the app, or is only on the start page. */
function toggleFollow() {
  const on = !lambi.follow.value
  cancelPlan()
  hush()
  panel.value = ''
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  returnPending = false
  asleep.value = false
  sleepAt = 0
  act.value = 'idle'
  if (!on) lambi.setAlong(false)
  lambi.setFollow(on)
  // where she is now she stays until the child goes on
  homeRoute.value = String(route.name ?? '')
  pose.value = on ? 'winken' : 'sitzen'
  say(on ? helpUi.value.coming : helpUi.value.waiting, 3200)
  nextAction = Date.now() + 9000
}
/** May she be on this screen? The start page always; elsewhere only when she comes along (or on the adventure she goes with). */
const mayBeOn = (name: string) => name === HOME_ROUTE || lambi.follow.value || lambi.along.value

/** He says that he is glad to, and only when he has said it, it begins (he does not just run off). */
async function announce(line: string, then: () => void, calm = false) {
  stopTrip()
  if (game.value) endGame(true)
  if (guide.value) endGuide()
  asleep.value = false
  sleepAt = 0
  closePanel()
  cancelPlan()
  hush()
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  act.value = 'idle'
  pose.value = calm ? 'sitzen' : 'freuen'
  const mine = plan
  const stays = say(line, 2400)
  if (!(await wait(stays - 300)) || mine !== plan) return
  hush()
  then()
}
/** "Show me the way": "Come with me", then he leads. */
function showWay(id: TourId) {
  void announce(pickLine(REACT.come![lang.value]), () => startGuide(id))
}
/** Something to do together was chosen. */
function choose(id: TogetherId) {
  // (a trick announces itself)
  if (id === 'trick') {
    void doTrick()
    return
  }
  const line = TOGETHER.find((t) => t.id === id)!.say[lang.value]
  if (id === 'paint') {
    // first he asks what to paint on; he goes when that is chosen
    closePanel()
    cancelPlan()
    act.value = 'idle'
    pose.value = 'stift'
    say(line, 14000, [
      { key: 'paint-free', kind: 'together', label: ui.value.paintFree!, run: () => void announce(PAINT_GO.free[lang.value], () => startGuide('freimalen')) },
      { key: 'paint-book', kind: 'together', label: ui.value.paintBook!, run: () => void announce(PAINT_GO.book[lang.value], () => startGuide('buchmalen')) }
    ])
    return
  }
  // a family game: she comes along and sits at the table as the second player (the players page starts with one person and her)
  const GAME_ROUTE: Partial<Record<TogetherId, string>> = { memory: 'app-family-memory', quiz: 'app-family-quiz', order: 'app-family-order', wortreise: 'app-family-wortreise' }
  const gameRoute = GAME_ROUTE[id]
  if (gameRoute) {
    void announce(line, () => {
      useLambiPlayer().invite()
      void router.push({ name: gameRoute })
    })
    return
  }
  // the puzzle: she sits beside the board there and helps (no invitation as a second player is needed)
  if (id === 'puzzle') {
    void announce(line, () => void router.push({ name: 'app-family-puzzle' }))
    return
  }
  const begin: Partial<Record<TogetherId, () => void>> = {
    adventure: startAlong,
    story: () => startGuide('lesen'),
    night: () => {
      lambi.tuckIn(true)
      startGuide('gutenacht')
    },
    tag: () => void startTag(),
    hide: () => void startHide(),
    treasure: () => void startTreasure(),
    verse: openVerse
  }
  void announce(line, begin[id]!, id === 'night' || id === 'verse')
}

// ── "Go to your stall" (Anton 3.12.2026): she says so, leaps onto "Spielen" (her stall is there) and is gone until "Come out" is tapped in the stall
let goingHome = false
/** She is on her way to the stall because she is hungry (not because she was sent). */
let hungry: Need | null = null
function arrived() {
  if (!goingHome) return
  goingHome = false
  hush()
  lambi.pin(0, 0)
  if (hungry) {
    needs.setVisit(hungry)
    startMeal(hungry)
    hungry = null
  }
}
async function goToStall(need: Need | null = null) {
  hungry = need
  if (guide.value) endGuide()
  cancelPlan()
  hush()
  clearTimeout(comeTimer)
  act.value = 'idle'
  pose.value = 'winken'
  lambi.setAlong(false)
  goingHome = true
  const mine = plan
  // hungry she says nothing: she just goes (a line for it would need a recording)
  const stays = need ? 300 : say(pickLine(REACT.stay![lang.value]), 2200)
  if (!(await wait(stays - 200)) || mine !== plan) {
    arrived()
    return
  }
  hush()
  if (pageIndex(String(route.name ?? '')) === pageIndex(STALL_ROUTE)) {
    await leapOntoTab(STALL_ROUTE)
    arrived()
    return
  }
  sendTo(STALL_ROUTE, arrived)
}
watch(pinned, (now, before) => {
  // she is out again (the child let her out): she is not waited for any more
  if (before && !now) {
    clearTimeout(stayTimer)
    stayTimer = undefined
    if (!needs.busy.value) needs.setVisit(null)
  }
  // the child let her out of the stall during a meal: that was enough for now
  if (before && !now && needs.busy.value) {
    clearTimeout(mealTimer)
    needs.finish(needs.busy.value)
    needs.setVisit(null)
  }
  if (!before || now || !active.value) return
  if (!placed.value) {
    void firstAppear()
    return
  }
  homeRoute.value = ''
  void comeBack(pickLine(REACT.roam![lang.value]))
})

// ── hunger (Anton 6.12.2026): once an hour she goes to her stall to eat; in the stall (the page "Spielen") one can see her do it
const needs = useLambiNeeds()
let mealTimer: ReturnType<typeof setTimeout> | undefined
let needTimer: ReturnType<typeof setInterval> | undefined
/** After a carrot she stays for her "thank you", then she goes out. */
let stayTimer: ReturnType<typeof setTimeout> | undefined
function startMeal(kind: Need) {
  clearTimeout(mealTimer)
  clearTimeout(stayTimer)
  stayTimer = undefined
  needs.setBusy(kind)
  mealTimer = setTimeout(() => endMeal(kind), needs.food.value === 'karotte' ? CARROT_MS : reduced() ? 4000 : MEAL_MS[kind])
}
function goOutAgain() {
  stayTimer = undefined
  if (!needs.visit.value || needs.busy.value) return
  needs.setVisit(null)
  lambi.unpin()
}
function endMeal(kind: Need) {
  clearTimeout(mealTimer)
  needs.finish(kind)
  // she came for it: now she comes out again; if she was at home anyway, she stays there
  if (!needs.visit.value) return
  if (needs.food.value === 'karotte') stayTimer = setTimeout(goOutAgain, STAY_MS)
  else goOutAgain()
}
// the child has given her something to eat: she goes to the stall and eats (at home she does it where she is; with Lamby switched off nothing is seen, the time just counts)
watch(
  () => needs.fed.value.n,
  () => {
    const kind = needs.fed.value.kind
    if (needs.busy.value) return
    if (!lambi.enabled.value) {
      needs.finish(kind)
      return
    }
    if (lambi.pinned.value) {
      // also when she was at home: after the carrot she goes out (Anton 8.12.2026)
      needs.setVisit(kind)
      startMeal(kind)
      return
    }
    if (goingHome) return
    void goToStall(kind)
  }
)
function checkNeeds() {
  if (needs.busy.value) return
  // an app that was closed during a meal: she goes on with it
  if (lambi.pinned.value && needs.visit.value && !stayTimer) {
    startMeal(needs.visit.value)
    return
  }
  const kind = needs.due()
  if (!kind || !lambi.enabled.value || !lambi.introduced.value) return
  // already at home: she eats where she is
  if (lambi.pinned.value) {
    needs.ownMeal()
    startMeal(kind)
    return
  }
  if (!active.value || !placed.value || goingHome || busy() || asleep.value || guide.value || game.value || trip.value || lambi.along.value) return
  if (lambi.explaining.value || storyPlaying.value || modalOpen.value || document.visibilityState !== 'visible' || Date.now() - lastScroll < 1500) return
  needs.ownMeal()
  void goToStall(kind)
}

// ── leading the way (Anton 3.12.2026): he does not carry the child anywhere. He sits down on the next button that has to be tapped and frames it, the child
// taps it itself; on the screen of the place the thing that was looked for is framed for a moment.
const guide = ref<TourId | ''>('')
/** The element that is framed at the moment (the next button, or the thing that was looked for). */
let guideEl: HTMLElement | null = null
let guideFound: { el: HTMLElement; mark: boolean; then?: TourId; paints?: boolean; say: string } | null = null
let guideDone: ReturnType<typeof setTimeout> | undefined
let guidePicked = false
/** The titles that are offered ("which book?"). */
const pickItems = ref<{ title: string; el: HTMLElement }[]>([])
const pickAsk = ref('')

function unring() {
  guideEl?.classList.remove('lambi-here')
  guideEl = null
}
function startGuide(id: TourId) {
  stopTrip()
  if (game.value) endGame(true)
  asleep.value = false
  sleepAt = 0
  closePanel()
  cancelPlan()
  hush()
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  clearTimeout(guideDone)
  returnPending = false
  walkedOff.value = false
  unring()
  guideFound = null
  guidePicked = false
  lambi.setPaintWithMe(false)
  guide.value = id
  homeRoute.value = String(route.name ?? '')
  void guideStep()
}
function endGuide(silent = true) {
  clearTimeout(guideDone)
  unring()
  guideFound = null
  guide.value = ''
  if (panel.value === 'pick') panel.value = ''
  if (!silent) hush()
  nextAction = Date.now() + 12000
}
const find = (selector: string) =>
  selector.startsWith('tab:')
    ? tabButton(selector.slice(4))
    : document.querySelector<HTMLElement>(selector)
/** Frames the element, brings it into view and sits down on it. */
async function showAt(el: HTMLElement, line: string, isTab: boolean) {
  unring()
  guideEl = el
  el.classList.add('lambi-here')
  if (!isTab) el.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: reduced() ? 'auto' : 'smooth' })
  const mine = plan
  if (!(await wait(reduced() ? 60 : 650)) || mine !== plan || guideEl !== el) return
  layerTop.value = layerOrigin().top
  const o = layerOrigin()
  const r = el.getBoundingClientRect()
  const x = clampLeft(r.left + r.width / 2 - o.left)
  const y = seatY(r, o.top)
  perch = null
  pose.value = 'zeigen'
  if (!placed.value) placed.value = true
  if (onScreen()) await moveTo(x, y, QUICK)
  else place(x, y)
  if (mine !== plan || guideEl !== el) return
  // (below a thing at the very top she is not "on" it: she stays where she stands)
  perch = y > r.top - o.top + 3 ? null : { el, fx: 0.5, spot: false }
  pose.value = 'zeigen'
  say(line, 60000)
}
/** Since when something is framed without a word from him (his way to it was cut off). */
let wordless = 0
function checkGuide() {
  const lost = !!guide.value && !!guideEl && !bubble.value && !panel.value && !holding.value && act.value === 'idle'
  wordless = lost ? wordless || Date.now() : 0
  if (wordless && Date.now() - wordless > 2500) {
    wordless = 0
    unring()
    void guideStep()
  }
}
/** One step of the way: what is the next thing to tap on the screen as it is now? Called when it starts, on every tick and on every new screen. */
async function guideStep() {
  const id = guide.value
  if (!id || !active.value || modalOpen.value || panel.value) return
  const tour = TOURS[id]
  const here = String(route.name ?? '')
  homeRoute.value = here
  const there = here === tour.route
  let found: typeof guideFound = null
  if (there) {
    for (const m of tour.mark ?? []) {
      const el = find(m.find)
      if (el) {
        found = { el, mark: true, then: m.then, paints: m.paints, say: freshOr(m.fresh?.[lang.value], m.say[lang.value], lang.value) }
        break
      }
    }
    if (!found && tour.pick) {
      if (guidePicked) return
      const cards = Array.from(document.querySelectorAll<HTMLElement>(tour.pick.cards))
      const items = cards.map((el) => ({ el, title: el.querySelector(tour.pick!.title)?.textContent?.trim() ?? '' })).filter((c) => c.title)
      if (!items.length) return
      unring()
      hush()
      pickItems.value = items
      pickAsk.value = tour.pick.ask[lang.value]
      panel.value = 'pick'
      return
    }
    if (!found && !tour.mark) {
      endGuide()
      pose.value = 'freuen'
      say(tour.arrived[lang.value], 5000)
      return
    }
  } else {
    // the furthest button of the way that is on this screen
    for (let i = tour.steps.length - 1; i >= 0 && !found; i--) {
      const step = tour.steps[i]!
      for (const selector of step.find) {
        const el = find(selector)
        if (el) {
          found = { el, mark: false, say: freshOr(step.fresh?.[lang.value], step.say[lang.value], lang.value) }
          break
        }
      }
    }
  }
  if (!found || found.el === guideEl) return
  guideFound = found
  await showAt(found.el, found.say, !found.mark && !!found.el.closest('nav'))
  if (found.mark && guide.value === id && guideEl === found.el) {
    clearTimeout(guideDone)
    // (a button that only leads on stays framed until it is tapped)
    if (!found.then && !found.paints) guideDone = setTimeout(() => endGuide(false), 8000)
  }
}
/** The child chose a title: the card is brought into view and framed. */
async function pickCard(item: { title: string; el: HTMLElement }) {
  guidePicked = true
  panel.value = ''
  const id = guide.value
  guideFound = { el: item.el, mark: true, say: ui.value.here! }
  await showAt(item.el, ui.value.here!, false)
  if (guide.value !== id) return
  clearTimeout(guideDone)
  guideDone = setTimeout(() => endGuide(false), 9000)
}
/** A tap of the child on the framed thing. */
function onGuideTap(e: Event) {
  if (!guide.value || !guideEl || !(e.target instanceof Node) || !guideEl.contains(e.target)) return
  const found = guideFound
  // tapped while he was still on his way: he stops there and goes on from that place
  cancelPlan()
  unring()
  guideFound = null
  hush()
  if (!found?.mark) {
    // a button that leads on to the next screen: the change of screen takes over; on the same screen he looks again
    void wait(900).then((ok) => ok && void guideStep())
    return
  }
  if (found.paints) lambi.setPaintWithMe(true)
  if (found.then) {
    const next = found.then
    setTimeout(() => startGuide(next), 700)
    guide.value = ''
    return
  }
  endGuide()
}

// ── where he is at home on a screen: the place of the little lamb of the page, else a tile in the upper part of the screen (so that he can be seen)
function homeTile(): Tile | undefined {
  const all = tiles()
  const seen = (t: Tile) => screenY(t.sitY) > HEAD && screenY(t.sitY) < window.innerHeight - 130
  const home = all.filter((t) => t.spot && seen(t))
  const upper = all.filter((t) => !t.spot && seen(t) && screenY(t.top) < window.innerHeight * 0.62)
  const anyOnScreen = all.filter((t) => seen(t))
  // only places the child can see (a page without one: he sits in the upper part of the screen)
  const pool = home.length ? home : upper.length ? upper : anyOnScreen
  return pool[Math.floor(Math.random() * pool.length)]
}

/** The first appearance when the app starts: he sits at home on the screen where the app is. */
async function firstAppear() {
  cancelPlan()
  hush()
  panel.value = ''
  if (!active.value || pinned.value) return
  if (!mayBeOn(String(route.name ?? ''))) {
    homeRoute.value = HOME_ROUTE
    placed.value = true
    seatNeeded = true
    return
  }
  homeRoute.value = String(route.name ?? '')
  const mine = plan
  await wait(reduced() ? 150 : 950)
  if (mine !== plan) return
  await nextTick()
  layerTop.value = layerOrigin().top
  const pick = homeTile()
  if (pick) {
    const fx = pick.spot ? 0.5 : randomFx()
    place(sitX(pick, fx), pick.sitY)
    perch = { el: pick.el, fx, spot: pick.spot }
  } else {
    place(clampLeft(window.innerWidth * 0.72), HEAD + 90 - layerTop.value)
  }
  placed.value = true
  pose.value = 'sitzen'
  await frames()
  if (mine !== plan) return
  const known = lambi.introduced.value
  await maybeIntro()
  if (mine !== plan) return
  nextAction = Date.now() + 8000
  // only a child who knows him already, and only when he is not in his stall
  if (known && !game.value && (await wait(reduced() ? 200 : 900)) && recall()) nextAction = Date.now() + 16000
}

/** He is on a new screen because he was taken along ("come with me"): he goes to his place and says what is here. */
async function settle() {
  const mine = plan
  await wait(reduced() ? 100 : 950)
  if (mine !== plan) return
  await nextTick()
  layerTop.value = layerOrigin().top
  perch = null
  const pick = homeTile()
  if (pick) await hopTo(pick)
  else await moveTo(clampLeft(window.innerWidth * 0.72), HEAD + 90 - layerTop.value, QUICK)
  if (mine !== plan) return
  pose.value = 'winken'
  // he arrives without a word
  lastTip = Date.now()
  nextAction = Date.now() + 12000
  // and later he walks back to the start screen
  if (String(route.name ?? '') !== HOME_ROUTE) scheduleReturn()
}

// ── the screens: he stays where he is when the child changes the screen. He is not on the new screen at once: sometimes he comes over by himself (walking in
// from the side), sometimes he stays on his screen, and the child finds him again when going back there
let comeTimer: ReturnType<typeof setTimeout> | undefined
function scheduleCome() {
  clearTimeout(comeTimer)
  // asleep, at home, or not asked to come along: she does not come over
  if (pinned.value || asleep.value || !mayBeOn(String(route.name ?? ''))) return
  // always (Anton 3.12.2026: he should be there); a moment, then she sets off
  // (quickly: the child waits three seconds at most for her on the main page, five on the others; the time she needs to set off is part of that, see `lambiTrip.ts`)
  comeTimer = setTimeout(() => void comeOver(), 250 + Math.random() * (COME_DELAY_MAX_MS - 250))
}
async function comeOver() {
  const here = String(route.name ?? '')
  if (!active.value || pinned.value || !mayBeOn(here) || here === homeRoute.value || game.value || goingHome || trip.value?.route === here) return
  // outside the screen first, then shown: else he flashed at his old place for a moment
  cancelPlan()
  sendTo(here)
}

/** He steps in from the side of the screen to a place that can be seen. `false` when something else has taken over meanwhile. */
async function stepIn(mine: number): Promise<boolean> {
  walkedOff.value = false
  lingering.value = false
  perch = null
  await nextTick()
  layerTop.value = layerOrigin().top
  const pick = homeTile()
  const fromRight = Math.random() < 0.5
  place(fromRight ? window.innerWidth + SIZE : -SIZE, pick ? pick.sitY : HEAD + 90 - layerTop.value)
  facing.value = fromRight ? -1 : 1
  pose.value = 'sitzen'
  await frames()
  if (mine !== plan) return false
  if (pick) {
    const fx = pick.spot ? 0.5 : randomFx()
    if (await travel(sitX(pick, fx), pick.sitY)) perch = { el: pick.el, fx, spot: pick.spot }
  } else {
    await travel(clampLeft(window.innerWidth * 0.72), HEAD + 90 - layerTop.value)
  }
  return mine === plan
}

/** He walks in from the side of the screen to a place that can be seen, and says hello (a first meeting: the introduction). */
async function walkIn(greet: boolean) {
  cancelPlan()
  const mine = plan
  if (!(await stepIn(mine))) return
  pose.value = 'winken'
  if (!lambi.introduced.value) {
    await maybeIntro()
  }
  lastTip = Date.now()
  nextAction = Date.now() + 12000
}

/** The child has left his screen: he walks off at the side while the screens slide, so that he is seen going. */
async function leave() {
  const mine = plan
  perch = null
  lingering.value = true
  act.value = 'idle'
  const toRight = pos.value.x > window.innerWidth / 2
  await travel(toRight ? window.innerWidth + SIZE : -SIZE, pos.value.y, 320)
  if (mine !== plan) return
  lingering.value = false
  walkedOff.value = true
}

/** After he has shown the way: some time later he walks slowly out of the screen and back to the start screen (his home). */
function scheduleReturn() {
  clearTimeout(returnTimer)
  returnPending = true
  returnTimer = setTimeout(() => void returnHome(), 30000)
}
async function returnHome() {
  const here = String(route.name ?? '')
  returnPending = false
  if (homeRoute.value === HOME_ROUTE || pinned.value) return
  // a game is on: later
  if (game.value) {
    scheduleReturn()
    return
  }
  // he is in the middle of something (a game, a window, a talk): a little later
  if (here === homeRoute.value && (game.value || panel.value || bubble.value || act.value !== 'idle')) {
    scheduleReturn()
    return
  }
  sendTo(HOME_ROUTE)
}

// ── her way to another page (Anton 5.12.2026): it takes some seconds, the longer the farther. On a page on the way she is seen walking across; when she has
// arrived she sits there (and hops about) and is found there.
/** The way she is on (null: she is somewhere). */
const trip = ref<Trip | null>(null)
/** The child can see her on her way at the moment. */
const onTheWay = ref(false)
/** She has arrived while the child was elsewhere: she takes a seat when the page is shown. */
let seatNeeded = false
let tripThen: (() => void) | undefined
let tripTimer: ReturnType<typeof setInterval> | undefined
const TRIP_TICK = 100
/**
 * The height of the page she walks along, fixed when she comes into sight. It used to be worked out again at every step from the screen, so a page that was
 * scrolled pulled her along in jumps (Anton 6.12.2026): she stays with the page now, like when she stands.
 */
let tripY: number | null = null
function sendTo(target: string, then?: () => void) {
  const now = Date.now()
  const from = trip.value ? tripPosition(trip.value, now) : pageIndex(homeRoute.value || String(route.name ?? ''))
  cancelPlan()
  clearTimeout(comeTimer)
  perch = null
  seatNeeded = false
  lingering.value = false
  walkedOff.value = false
  tripThen = then
  tripY = null
  trip.value = newTrip(from, target, now)
  homeRoute.value = ''
  onTheWay.value = false
  clearInterval(tripTimer)
  tripTimer = setInterval(tripStep, TRIP_TICK)
  tripStep()
}
/** The way ends where she is (she is tapped, or something else begins). */
function stopTrip() {
  if (!trip.value) return
  clearInterval(tripTimer)
  const seen = onTheWay.value
  tripY = null
  trip.value = null
  tripThen = undefined
  // whatever began now, she is not on her way into the stall any more
  goingHome = false
  onTheWay.value = false
  homeRoute.value = String(route.name ?? '')
  act.value = 'idle'
  moveStyle.value = 'none'
  if (!seen) seatNeeded = true
}
function tripStep() {
  const way = trip.value
  if (!way) return
  const now = Date.now()
  const here = String(route.name ?? '')
  if (tripDone(way, now)) {
    arriveFromTrip(way, here)
    return
  }
  const share = active.value ? seenAt(way, pageIndex(here), now) : null
  if (share === null) {
    onTheWay.value = false
    tripY = null
    return
  }
  layerTop.value = layerOrigin().top
  // along the foot of the screen, above the tab bar, from one edge to the other (the height is taken once)
  if (!onTheWay.value || tripY === null) tripY = window.innerHeight - 112 - layerTop.value
  const next = { x: share * (window.innerWidth + SIZE) - SIZE / 2, y: tripY }
  moveStyle.value = onTheWay.value ? `transform ${TRIP_TICK + 20}ms linear` : 'none'
  pos.value = next
  facing.value = way.to >= way.from ? 1 : -1
  act.value = 'walk'
  pose.value = 'sitzen'
  placed.value = true
  onTheWay.value = true
}
function arriveFromTrip(way: Trip, here: string) {
  clearInterval(tripTimer)
  tripY = null
  const then = tripThen
  tripThen = undefined
  trip.value = null
  homeRoute.value = way.route
  act.value = 'idle'
  moveStyle.value = 'none'
  const watched = onTheWay.value && here === way.route
  onTheWay.value = false
  nextAction = Date.now() + 6000
  lastTip = Date.now()
  if (here !== way.route) {
    seatNeeded = true
  } else if (watched) {
    // the child saw her come: she hops up to a tile and sits down
    const pick = homeTile()
    if (pick) void hopTo(pick)
    else void travel(clampLeft(window.innerWidth * 0.72), HEAD + 90 - layerTop.value)
  } else {
    void takeSeat()
  }
  then?.()
}
/** She is simply there: sitting on a tile of the page. */
async function takeSeat() {
  seatNeeded = false
  await nextTick()
  layerTop.value = layerOrigin().top
  const pick = homeTile()
  const fx = pick?.spot ? 0.5 : randomFx()
  if (pick) {
    place(sitX(pick, fx), pick.sitY)
    perch = { el: pick.el, fx, spot: pick.spot }
  } else place(clampLeft(window.innerWidth * 0.72), HEAD + 90 - layerTop.value)
  placed.value = true
  act.value = 'idle'
  pose.value = 'sitzen'
}

/**
 * While the game of tag is on, a clear pane lies over the app, except the bar of the screens at the foot (Anton 6.12.2026): the child can only tap Lamby (and "Stop") and the bar, and a tap
 * that misses shows a small ring. It is not there while he has fled to another screen, and not when a window is open.
 */
const blocked = computed(() => game.value === 'tag' && active.value && !modalOpen.value && !tagRoute.value)
/** The bar of the screens at the foot stays free: the child follows him over it when he flees to another screen (Anton 6.12.2026). */
const navRoom = ref(0)
function measureNav() {
  const r = document.querySelector('nav.z-bottom-nav')?.getBoundingClientRect()
  navRoom.value = r && r.height > 0 && r.top < window.innerHeight ? Math.max(0, Math.round(window.innerHeight - r.top + 4)) : 0
}
watch(blocked, (on) => on && void nextTick(measureNav))
const rings = ref<{ id: number; x: number; y: number }[]>([])
let ringId = 0
function miss(e: PointerEvent) {
  const ring = { id: ++ringId, x: e.clientX, y: e.clientY }
  rings.value = [...rings.value.slice(-5), ring]
  setTimeout(() => (rings.value = rings.value.filter((r) => r.id !== ring.id)), 600)
}

// ── games: tag (he hops from tile to tile and the child catches him five times) and hide and seek (he hides on a tile, on any screen of the app, only his head
// can be seen). A game goes on when the child changes the screen: tag follows him, hide and seek is played through the whole app.
const HIDE_ROUTES = ['app-main', 'app-read', 'app-adventure', 'app-coloring', 'app-profile']

/** A game is over (won, stopped, found): he lives on where he is and walks home later. */
function finishGame() {
  settling.value = false
  clearHunt()
  game.value = ''
  tagRoute.value = ''
  leap.value = false
  hiding.value = false
  hideHint.value = ''
  hideRoute.value = ''
  cancelPlan()
  nextAction = Date.now() + 10000
  if (homeRoute.value !== HOME_ROUTE) scheduleReturn()
}
function endGame(silent = false) {
  const was = game.value
  if (!was) return
  finishGame()
  if (!silent) say(pickLine(REACT.tagStop![lang.value]), 2600)
}
function beginGame(kind: 'tag' | 'hide' | 'treasure') {
  closePanel()
  cancelPlan()
  hush()
  lambi.unpin()
  clearTimeout(returnTimer)
  returnPending = false
  clearTimeout(comeTimer)
  clearHunt()
  game.value = kind
  tagRoute.value = ''
  tagHops = 0
  leap.value = false
  catches.value = 0
  hideFounds.value = 0
  lastCatch = 0
  hiding.value = false
  hideHint.value = ''
  hideRoute.value = ''
  stopTrip()
  act.value = 'idle'
  pose.value = 'winken'
}
async function startTag() {
  beginGame('tag')
  say(pickLine(REACT.tagStart![lang.value]), 4200)
  const mine = plan
  if (!(await wait(3000))) return
  await tagLoop(mine)
}
/** A place far from where he is: one of the farthest tiles on the screen, else a free spot. */
function farPlace(): { x: number; y: number; tile?: Tile; fx: number } {
  const here = perch?.el
  const from = pos.value
  const fx = randomFx()
  const seen = tiles().filter((t) => t.el !== here && screenY(t.sitY) > HEAD && screenY(t.sitY) < window.innerHeight - 120)
  const far = seen
    .map((t) => ({ t, d: Math.hypot(sitX(t, fx) - from.x, t.sitY - from.y) }))
    .filter((c) => c.d > 220)
    .sort((a, b) => b.d - a.d)
    .slice(0, 4)
  const pick = far[Math.floor(Math.random() * far.length)]?.t
  if (pick) return { x: sitX(pick, fx), y: pick.sitY, tile: pick, fx }
  // no tile far enough: across the screen, to the other side and the other half
  const o = layerOrigin()
  const w = window.innerWidth
  const h = window.innerHeight
  const x = clampLeft(from.x + o.left > w / 2 ? 50 + Math.random() * (w * 0.3) : w * 0.65 + Math.random() * (w * 0.3))
  const y = (screenY(from.y) > h / 2 ? 150 + Math.random() * (h * 0.22) : h * 0.55 + Math.random() * (h * 0.22)) - o.top
  return { x, y, fx }
}
/** Where he has fled to in the game of tag (another screen): there the child has to follow him. */
const tagRoute = ref('')
let tagHops = 0
async function tagLoop(mine: number) {
  while (game.value === 'tag' && mine === plan) {
    pose.value = 'sitzen'
    tagHops++
    // after a catch or two he also flees to another screen, over its button in the bar
    const here = String(route.name ?? '')
    if (catches.value >= 1 && tagHops >= 9 && Math.random() < 0.25 && ROUTE_TAB[here]) {
      const others = Object.keys(ROUTE_TAB).filter((r) => r !== here)
      const target = others[Math.floor(Math.random() * others.length)]!
      const stays = say(pickLine(REACT.tagFled![lang.value]).replace('{page}', PAGE_NAMES[target]![lang.value]), 1600)
      tagHops = 0
      // he finishes his sentence before he is off
      if (!(await wait(stays - 300)) || mine !== plan) return
      if (await leapOntoTab(target)) {
        if (mine !== plan) return
        hush()
        tagRoute.value = target
        homeRoute.value = target
        walkedOff.value = true
        return
      }
      if (mine !== plan) return
    }
    const p = farPlace()
    if (await leapTo(p.x, p.y, Math.max(260, 360 - catches.value * 25))) if (p.tile) perch = { el: p.tile.el, fx: p.fx, spot: p.tile.spot }
    if (mine !== plan) return
    // he stays only for a blink, shorter with every catch (Anton 3.12.2026: "he should stay only very briefly in one place")
    await wait(tagRest(catches.value))
  }
}
/** How long he sits between two leaps (ms). */
const tagRest = (done: number) => Math.max(200, 450 - done * 60)
let lastCatch = 0
function caught() {
  // one touch is one catch
  const now = Date.now()
  if (now - lastCatch < 500) return
  lastCatch = now
  catches.value++
  sparkles.value++
  // the stars come over his head
  stars.value++
  if (catches.value >= TAG_GOAL) {
    finishGame()
    pose.value = 'winken'
    say(pickLine(REACT.tagDone![lang.value]), 5000)
    void celebrate()
    return
  }
  const left = String(TAG_GOAL - catches.value)
  const first = pickLine(REACT.tagCatch![lang.value])
  const second = pickLine(REACT.tagLeft![lang.value]).replace('{n}', left)
  // (not over what she is still saying)
  if (!lambiTalking.value) say(`${first} ${second}`, 1900, [], [first, second])
  // and off he is again at once
  cancelPlan()
  const mine = plan
  void wait(250).then((ok) => void (ok && tagLoop(mine)))
}

/** Found, but the game goes on: she says so and hides again. */
async function hideOnceMore() {
  cancelPlan()
  hiding.value = false
  hideHint.value = ''
  hideRoute.value = ''
  act.value = 'idle'
  pose.value = 'freuen'
  const stays = say(REACT.hideAgain![lang.value][hideFounds.value - 1]!, 3000)
  const mine = plan
  if (!(await wait(stays + 200)) || mine !== plan || game.value !== 'hide') return
  await hideAway()
}
async function startHide() {
  beginGame('hide')
  const stays = say(pickLine(REACT.hideStart![lang.value]), 3400)
  const mine = plan
  if (!(await wait(stays + 200)) || mine !== plan) return
  await hideAway()
}
/** He goes away to hide: on a screen of the app (mostly another one than the child is on, so that the child has to look through the app). */
async function hideAway() {
  const here = String(route.name ?? '')
  const others = HIDE_ROUTES.filter((r) => r !== here)
  const target = Math.random() < 0.7 && others.length ? others[Math.floor(Math.random() * others.length)]! : HIDE_ROUTES.includes(here) ? here : others[0]!
  hush()
  hideRoute.value = target
  hiding.value = true
  const wasHere = here === homeRoute.value
  homeRoute.value = target
  if (target === here) {
    placeHidden()
    return
  }
  // he walks off at the side (the child sees him go), and is on the other screen
  if (wasHere && visible.value) await leave()
  walkedOff.value = false
}
/** He sits at a tile where only his head looks over the edge: a tile that is not on the screen right now (else a far one). */
function placeHidden() {
  walkedOff.value = false
  lingering.value = false
  act.value = 'idle'
  hush()
  const o = layerOrigin()
  layerTop.value = o.top
  const all = tiles().filter((t) => !t.spot)
  const off = all.filter((t) => t.sitY + o.top < -10 || t.sitY + o.top > window.innerHeight + 90)
  const far = [...all].sort((a, b) => Math.hypot(b.left - pos.value.x, b.sitY - pos.value.y) - Math.hypot(a.left - pos.value.x, a.sitY - pos.value.y))
  const pool = off.length ? off : far.slice(0, 3)
  const t = pool[Math.floor(Math.random() * pool.length)]
  perch = null
  const fx = randomFx()
  if (t) {
    place(sitX(t, fx), t.sitY)
    perch = { el: t.el, fx, spot: false }
  } else {
    // no tile on this page: he sits low on the screen
    place(clampLeft(60 + Math.random() * (window.innerWidth - 120)), window.innerHeight * 0.6 - o.top)
  }
  pose.value = 'sitzen'
  hiding.value = true
}
function hideTip() {
  const here = String(route.name ?? '')
  if (here !== hideRoute.value) {
    // not on the right screen: which screen it is
    hideHint.value = pickLine(REACT.hideOnPage![lang.value]).replace('{page}', PAGE_NAMES[hideRoute.value]?.[lang.value] ?? '')
  } else {
    const y = screenY(pos.value.y)
    hideHint.value = pickLine(y < 40 ? REACT.hintAbove![lang.value] : y > window.innerHeight - 90 ? REACT.hintBelow![lang.value] : REACT.hintNear![lang.value])
  }
  const mine = hideHint.value
  setTimeout(() => {
    if (hideHint.value === mine) hideHint.value = ''
  }, 4500)
}
function found() {
  sparkles.value++
  stars.value++
  hideFounds.value++
  if (hideFounds.value < HIDE_ROUNDS) {
    void hideOnceMore()
    return
  }
  finishGame()
  pose.value = 'winken'
  say(pickLine(REACT.hideFound![lang.value]), 5000)
  void celebrate()
}
function giveUpHiding() {
  const here = String(route.name ?? '')
  const wasHere = here === homeRoute.value
  if (wasHere) {
    const y = pos.value.y + layerTop.value
    window.scrollBy({ top: y - window.innerHeight / 2, behavior: 'smooth' })
  }
  finishGame()
  if (!wasHere) {
    // he was hiding on another screen: he comes over to the child
    homeRoute.value = here
    void walkIn(true)
    return
  }
  hiding.value = false
  pose.value = 'winken'
  say(pickLine(REACT.hideStop![lang.value]), 4000)
}

/** The child has changed the screen during a game: it goes on. Tag follows him to the new screen; hide and seek goes on where he hides. */
/** The game waits while the welcome (or a window that follows it) is open; another change of the page ends the waiting. */
async function resumeAfterWelcome() {
  cancelPlan()
  do {
    if (!(await wait(600))) return
  } while (document.querySelector('[role="dialog"][aria-modal="true"]'))
  if (game.value) await resumeGame()
}
async function resumeGame() {
  const here = String(route.name ?? '')
  cancelPlan()
  const mine = plan
  // (an interrupted wait must not leave her hidden for good)
  if (game.value !== 'hide') settling.value = false
  if (game.value === 'tag') {
    // he has fled to another screen: only there he is found again
    if (tagRoute.value && here !== tagRoute.value) return
    tagRoute.value = ''
    // he is gone from the old screen at once, and runs in from the side on the new one
    place(pos.value.x > window.innerWidth / 2 ? window.innerWidth + SIZE : -SIZE, pos.value.y)
    homeRoute.value = here
    if (!(await wait(reduced() ? 100 : 800))) return
    if (!(await stepIn(mine))) return
    pose.value = 'winken'
    say(pickLine(REACT.tagAgain![lang.value]).replace('{n}', String(TAG_GOAL - catches.value)), 2800)
    if (!(await wait(2400))) return
    await tagLoop(mine)
    return
  }
  if (game.value === 'treasure') {
    // he comes along to the new screen and looks with the child
    placeThing(null)
    warmth = ''
    homeRoute.value = here
    place(pos.value.x > window.innerWidth / 2 ? window.innerWidth + SIZE : -SIZE, pos.value.y)
    if (!(await wait(reduced() ? 100 : 800))) return
    await stepIn(mine)
    return
  }
  if (game.value === 'hide') {
    if (!hiding.value) {
      // he had not hidden yet: he hides now
      if (!(await wait(reduced() ? 100 : 600))) return
      await hideAway()
      return
    }
    // the child is on the screen where he hides: he is there again, hidden at a tile of this screen
    if (here === hideRoute.value && (await wait(reduced() ? 100 : 900))) {
      await nextTick()
      placeHidden()
    }
    settling.value = false
  }
}

// ── the treasure hunt: three things one after the other, each on a tile of one of the five screens. The child looks, he says cold, warm or hot
/** The things of this hunt that are still lost (the first one is looked for now). */
const lost = ref<TreasureId[]>([])
/** The screen the thing lies on. */
const huntRoute = ref('')
/** Where it is drawn (in the coordinates of the page), or null while its screen is not shown. */
const thing = ref<{ x: number; y: number } | null>(null)
let thingTile: { el: HTMLElement; fx: number } | null = null
const warmthNow = ref<Warmth | ''>('')
let warmth: Warmth | '' = ''
let warmthSaid = 0
const foundCount = computed(() => HUNT_SIZE - lost.value.length)

function placeThing(tile: { el: HTMLElement; fx: number } | null) {
  thingTile = tile
  if (!tile) thing.value = null
}
function clearHunt() {
  placeThing(null)
  lost.value = []
  huntRoute.value = ''
  warmth = ''
  warmthNow.value = ''
}
/** What scrolls this tile: a part of the page that scrolls by itself, else the page. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  let box = el.parentElement
  while (box && box !== document.body && box !== document.documentElement) {
    // (a row that is swiped sideways also says "auto" here: only a part as tall as a page counts)
    if (box.clientHeight > window.innerHeight * 0.55 && box.scrollHeight > box.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(box).overflowY)) return box
    box = box.parentElement
  }
  return document.scrollingElement as HTMLElement | null
}
/** Can a thing on this tile be brought between the pill at the top and the tab bar by scrolling? (Its foot is on the upper edge of the tile.) */
function reachable(el: HTMLElement): boolean {
  const top = el.getBoundingClientRect().top
  const sc = scrollerOf(el)
  const done = sc?.scrollTop ?? 0
  const left = sc ? Math.max(0, sc.scrollHeight - sc.clientHeight - done) : 0
  return top - left < window.innerHeight - 100 && top + done > 250
}
function sayLost() {
  const id = lost.value[0]
  if (!id) return
  pose.value = 'traurig'
  say(REACT[`lost_${id}`]![lang.value][0]!, 3600)
  warmthSaid = Date.now() + 2600
}
async function startTreasure() {
  beginGame('treasure')
  lost.value = pickTreasures()
  huntRoute.value = pickScreen(HIDE_ROUTES, String(route.name ?? ''))
  sayLost()
}
/** When the child came to the screen that is shown. */
let screenSince = 0
watch(
  () => route.name,
  () => (screenSince = Date.now())
)
/** Called on every tick and when the page is scrolled: the thing is put on a tile of its screen, and he says how close it is. */
function lookFor() {
  if (game.value !== 'treasure' || !lost.value.length) return
  const onIts = String(route.name ?? '') === huntRoute.value
  const o = layerOrigin()
  // while the screens are still sliding, the tiles of the old one are there too: wait until the new one stands
  if (onIts && Date.now() - screenSince < 900) return
  if (!onIts) placeThing(null)
  else {
    // a tile that has gone (or is hidden now) is no hiding place any more
    if (!thingTile || !document.contains(thingTile.el) || !thingTile.el.getBoundingClientRect().width) {
      thingTile = null
      const all = tiles().filter((t) => !t.spot && reachable(t.el))
      // not to be seen at once: a tile outside the screen when there is one
      const off = all.filter((t) => t.sitY + o.top < 40 || t.sitY + o.top > window.innerHeight - 60)
      const pool = off.length ? off : all
      const t = pool[Math.floor(Math.random() * pool.length)]
      if (t) placeThing({ el: t.el, fx: randomFx() })
    }
    if (thingTile) {
      const r = thingTile.el.getBoundingClientRect()
      thing.value = { x: clampLeft(r.left - o.left + r.width * thingTile.fx), y: r.top - o.top + 6 }
    } else {
      // a screen without tiles: low on the screen
      thing.value = { x: window.innerWidth * 0.3, y: window.innerHeight * 0.7 - o.top }
    }
  }
  const next = warmthOf(onIts, thing.value ? thing.value.y + o.top - 24 : 0, window.innerHeight)
  const now = Date.now()
  warmthNow.value = next
  // said when it changes, but never in a hurry one word over the other
  if (next !== warmth && now - warmthSaid > 2200) {
    warmth = next
    warmthSaid = now
    if (!lambiTalking.value) speakLambi([REACT[`warm_${next}`]![lang.value][0]!], lang.value)
  }
}
function treasureTip() {
  const here = String(route.name ?? '')
  if (here === huntRoute.value && thing.value) {
    // the upper edge of its tile (where it lies) is brought to the middle of the screen
    const el = thingTile?.el
    const sc = el ? scrollerOf(el) : null
    if (el && sc) sc.scrollBy?.({ top: el.getBoundingClientRect().top - window.innerHeight * 0.5, behavior: reduced() ? 'auto' : 'smooth' })
    return
  }
  say(REACT.treasurePage![lang.value][0]!.replace('{page}', PAGE_NAMES[huntRoute.value]![lang.value]), 3600)
  warmthSaid = Date.now() + 2600
}
function takeThing() {
  const id = lost.value[0]
  if (!id) return
  sparkles.value++
  stars.value++
  placeThing(null)
  lost.value = lost.value.slice(1)
  warmth = ''
  warmthNow.value = ''
  if (!lost.value.length) {
    finishGame()
    pose.value = 'freuen'
    say(REACT.treasureDone![lang.value][0]!, 5200)
    void celebrate()
    return
  }
  pose.value = 'freuen'
  const stays = say(REACT[`found_${id}`]![lang.value][0]!, 2600)
  huntRoute.value = pickScreen(HIDE_ROUTES, String(route.name ?? ''), huntRoute.value)
  warmthSaid = Date.now() + stays + 5000
  void wait(stays + 300).then((ok) => void (ok && sayLost()))
}

/** The first time he appears on any screen he introduces himself (three bubbles); when the child taps him in between, that is enough, he does not start over. */
let introducing = false
async function maybeIntro() {
  if (lambi.introduced.value || introducing) return
  await intro()
}
async function intro() {
  const mine = plan
  introducing = true
  pose.value = 'winken'
  for (const line of INTRO[lang.value]) {
    const stays = say(line, 3600)
    if (!(await wait(stays + 200)) || mine !== plan) {
      introducing = false
      return
    }
  }
  introducing = false
  lambi.markIntroduced()
  pose.value = 'sitzen'
}

// ── the clock
let tickTimer: ReturnType<typeof setInterval> | undefined
function tick() {
  // now and then he blinks (only when he sits quietly and the picture with closed eyes exists)
  if (act.value === 'idle' && pose.value === 'sitzen' && !blinking.value && Math.random() < 0.1 && have('augen-zu')) {
    blinking.value = true
    setTimeout(() => (blinking.value = false), 160)
  }
  modalOpen.value = !!document.querySelector('[role="dialog"][aria-modal="true"]')
  if (!active.value || !placed.value) return
  layerTop.value = layerOrigin().top
  syncPerch()
  if (guide.value) {
    checkGuide()
    void guideStep()
  }
  lookFor()
  if (modalOpen.value || document.visibilityState !== 'visible') return
  const now = Date.now()
  // scrolled away (or under the tab bar) and nobody is scrolling: after a while he comes after the child
  const lost = !busy() && !pinned.value && !asleep.value && !lambi.explaining.value && String(route.name ?? '') === homeRoute.value && !onScreen() && now - lastScroll > 2000
  outOfSight = lost ? outOfSight || now : 0
  if (outOfSight && now - outOfSight > 12000) {
    outOfSight = 0
    void comeBack()
    return
  }
  // asleep or told to stay: he does nothing but breathe
  if (pinned.value || asleep.value || storyPlaying.value) return
  if (sleepAt && now >= sleepAt && !panel.value && !game.value && !guide.value && !holding.value && act.value === 'idle') {
    fallAsleep()
    return
  }
  if (sleepAt) return
  if (!busy() && !lambi.calm.value && onScreen() && now - lastScroll > 1500 && mayGetTired(now)) {
    getTired()
    return
  }
  // something to say about what the child has just done
  if (!busy() && onScreen() && now - lastScroll > 1500 && remark(now)) return
  // the page is being scrolled (or has been a moment ago): he keeps still
  if (busy() || now - lastScroll < 1500 || reduced()) return
  if (now >= nextAction) void randomAction()
}
let scrollRaf = 0
function onScroll() {
  lastScroll = Date.now()
  if (scrollRaf) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0
    layerTop.value = layerOrigin().top
    // a page that scrolls inside itself (the Malen start page) does not move the layer: he is kept on his tile at every frame, not only at the next tick, so he does not jump
    syncPerch()
    lookFor()
  })
}
function onResize() {
  layerTop.value = layerOrigin().top
  if (blocked.value) measureNav()
  syncPerch()
}

watch(
  () => [route.name, coloringMenuShown.value, lambi.enabled.value] as const,
  (now, before) => {
    const wasHere = placed.value && before && String(before[0] ?? '') === homeRoute.value && lambiMayWalkOn(before[0], !!before[1]) && !!before[2]
    lambi.setWalkScreen(walkScreen.value)
    cancelPlan()
    hush(true)
    panel.value = ''
    clearTimeout(comeTimer)
    lingering.value = false
    holding.value = false
    // switched off in the settings: the game is over, and he leads nobody any more
    if (!lambi.enabled.value) {
      endGame(true)
      endGuide()
    }
    // on her way: it goes on, and on the new page she may be seen walking
    if (trip.value && !guide.value && !game.value) {
      onTheWay.value = false
      if (active.value) {
        void wait(reduced() ? 100 : 500).then((ok) => ok && tripStep())
        // the child went somewhere else: a moment later she turns that way
        if (trip.value.route !== String(route.name ?? '') && !goingHome && !pinned.value && lambiMayWalkOn(route.name, coloringMenuShown.value)) scheduleCome()
      }
      return
    }
    if (!active.value) return
    const here = String(route.name ?? '')
    // just arrived on a screen: no talk at once
    lastTip = Date.now()
    noticeFrom = Date.now() + 2500
    nextAction = Math.max(nextAction, Date.now() + 15000)
    if (!placed.value) {
      void firstAppear()
      return
    }
    // he is leading the way: on the new screen he looks for the next button
    if (guide.value) {
      unring()
      guideFound = null
      guidePicked = false
      homeRoute.value = here
      void wait(reduced() ? 150 : 900).then((ok) => ok && void guideStep())
      return
    }
    // a game goes on over the screens (on the screens where he does not walk it waits)
    if (game.value) {
      clearTimeout(returnTimer)
      returnPending = false
      // hidden on this very screen: she is there only when her hiding place is found, not before
      settling.value = game.value === 'hide' && hiding.value && here === hideRoute.value
      // the first welcome of the adventures speaks: the game goes on when it is closed
      if (here === 'app-adventure' && !introSeen()) void resumeAfterWelcome()
      else void resumeGame()
      return
    }
    // not asked to come along: she stays on the start page (also after she has shown something on another page)
    if (!lambi.follow.value && !lambi.along.value && !goingHome && here !== homeRoute.value) {
      clearTimeout(returnTimer)
      returnPending = false
      homeRoute.value = HOME_ROUTE
      if (here === HOME_ROUTE) void wait(reduced() ? 100 : 500).then((ok) => ok && void takeSeat())
      else seatNeeded = true
      return
    }
    // he is walking home after showing something: leaving this screen ends the trip (he is at the start screen now)
    if (returnPending) {
      clearTimeout(returnTimer)
      returnPending = false
      if (!pinned.value) sendTo(HOME_ROUTE)
      return
    }
    if (here === homeRoute.value) {
      if (seatNeeded) {
        void wait(reduced() ? 100 : 600).then((ok) => ok && void takeSeat())
        return
      }
      // he is on this screen: where he was (a guided arrival: he goes to his place and says what is here)
      if (walkedOff.value && !pinned.value) void wait(reduced() ? 100 : 700).then((ok) => {
          if (ok) void walkIn(false)
        })
      else
        void wait(reduced() ? 100 : 900).then((ok) => {
          if (!ok) return
          syncPerch()
          // the introduction was cut short by a change of screen: he finishes it now
          void maybeIntro()
        })
      return
    }
    // he is on another screen: the child sees him walk off at the side, and sometimes he comes over by himself
    scheduleCome()
  }
)

onMounted(() => {
  // find out which of the new pictures exist (one after the other, so that the screen is not held up)
  NEW_POSES.forEach((p, i) => setTimeout(() => probeNewPose(p, () => poseVersion.value++), 400 + i * 120))
  lambi.setWalkScreen(walkScreen.value)
  sessionStart = Date.now()
  noticeFrom = Date.now() + 5000
  noteVisit()
  tickTimer = setInterval(tick, 500)
  needTimer = setInterval(checkNeeds, 15000)
  setTimeout(checkNeeds, 3000)
  window.addEventListener('scroll', onScroll, { passive: true, capture: true })
  window.addEventListener('resize', onResize)
  document.addEventListener('click', onGuideTap, true)
  void firstAppear()
})
onBeforeUnmount(() => {
  cancelPlan()
  clearInterval(frameTimer)
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  clearInterval(tripTimer)
  clearTimeout(bubbleTimer)
  clearTimeout(pressTimer)
  clearInterval(tickTimer)
  clearInterval(needTimer)
  clearTimeout(mealTimer)
  cancelAnimationFrame(scrollRaf)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', onResize)
  document.removeEventListener('click', onGuideTap, true)
  clearTimeout(guideDone)
  unring()
})

watch(
  () => lambi.explaining.value,
  (on) => {
    if (!active.value) return
    if (on) {
      cancelPlan()
      hush()
      panel.value = ''
      clearTimeout(comeTimer)
      return
    }
    // (a moment, so that the screen has settled after the explaining)
    void wait(reduced() ? 60 : 350).then((ok) => ok && mayBeOn(String(route.name ?? '')) && void comeBack())
  }
)

// the layer
const visible = computed(() => placed.value && active.value && !lambi.explaining.value && !settling.value && (String(route.name ?? '') === homeRoute.value || lingering.value || onTheWay.value) && !modalOpen.value && !pinned.value)
const moverStyle = computed(() => ({ transform: `translate3d(${pos.value.x}px, ${pos.value.y}px, 0)`, transition: moveStyle.value, '--hop-ms': `${hopMs.value}ms` }))
const sparkle = prependBaseUrl('images/abenteuer/ui/sternglanz.webp')
/** The words in the game pill: how many catches, or what to do while he hides (also on a screen where he is not). */
const pillText = computed(() => {
  if (guide.value) return ui.value.guiding!
  if (game.value === 'treasure') {
    // short, so that the pill stays small: how close (the word is heard as a whole sentence) and how many
    const count = `${foundCount.value}/${HUNT_SIZE}`
    return warmthNow.value ? `${ui.value[`pill_${warmthNow.value}`]} · ${count}` : count
  }
  if (game.value === 'tag' && tagRoute.value) return ui.value.tagAway!.replace('{page}', PAGE_NAMES[tagRoute.value]![lang.value])
  if (game.value === 'tag') return ui.value.caught!.replace('{n}', String(catches.value)).replace('{total}', String(TAG_GOAL))
  if (hideHint.value) return hideHint.value
  return `${hiding.value && String(route.name ?? '') !== hideRoute.value ? ui.value.seekAway! : ui.value.seek!} · ${Math.min(hideFounds.value + 1, HIDE_ROUNDS)}/${HIDE_ROUNDS}`
})
</script>

<template lang="pug">
  //- the layer is part of the page (it scrolls with it); it is always there, and he is shown in it
  div(ref="layerEl" class="lg-layer" :class="{ 'is-tag': blocked }" data-test="lambi-layer")
    //- the clear pane of the game of tag: nothing but Lamby can be tapped; a tap beside him shows a ring
    div(v-if="blocked" class="lg-blocker" data-test="tag-blocker" :style="{ bottom: `${navRoom}px` }" @pointerdown.prevent="miss" @click.stop.prevent)
      span(v-for="r in rings" :key="r.id" class="lg-miss" :style="{ left: `${r.x}px`, top: `${r.y}px` }" aria-hidden="true")
    //- the lost thing of the treasure hunt: it lies on a tile of the page and is tapped
    button(v-if="active && thing && lost.length && !modalOpen" type="button" class="lg-thing" data-test="lambi-thing" :aria-label="ui.treasure" :style="{ transform: `translate3d(${thing.x}px, ${thing.y}px, 0)` }" @click.stop="takeThing")
      img(class="lg-thing-img" :src="prependBaseUrl(treasureImage(lost[0]))" alt="" draggable="false")
    transition(name="lg-appear")
      div(v-if="visible" class="lg" data-test="lambi")
        div(ref="moverEl" class="lg-mover" :style="moverStyle")
          div(class="lg-anchor")
            span(class="lg-shadow" :class="{ 'is-hop': act === 'hop' || act === 'bounce', 'is-held': holding }" aria-hidden="true")
            div(class="lg-arc" :class="{ 'is-hop': act === 'hop', 'is-leap': leap }")
              button(
                type="button"
                class="lg-body"
                :class="{ 'is-peek': peeking }"
                :aria-label="ui.name"
                data-test="lambi-body"
                @click.stop="onTap"
                @pointerdown="onPressDown"
                @pointermove="onPressMove"
                @pointerup="onPressUp"
                @pointerleave="onPressLeave"
                @pointercancel="onPressUp"
                @contextmenu.prevent
              )
                span(class="lg-trick" :class="trick ? `is-${trick}` : ''" :style="petting ? { transform: `rotate(${lean}deg) scale(1.04, 0.97)` } : undefined" :data-trick="trick || undefined")
                  span(class="lg-flip" :class="{ 'is-left': facing === -1 }")
                    img(class="lg-img" :class="[`is-${act}`, { 'is-held': holding, 'has-frames': (act === 'walk' && walkFrames) || (act === 'hop' && hopFrames) }]" :src="imgSrc" alt="" draggable="false" :style="{ height: SIZE + 'px' }")
            img(v-for="n in 3" v-show="sparkles" :key="`${sparkles}-${n}`" :src="sparkle" alt="" class="lg-sparkle" :style="{ '--n': n }" aria-hidden="true")
            //- the stars over his head when he has been caught (or found)
            img(v-for="n in 7" v-show="stars" :key="`star-${stars}-${n}`" :src="sparkle" alt="" class="lg-star" :style="{ '--n': n }" aria-hidden="true")
            div(v-if="bubble" ref="bubbleEl" class="lg-bubble" :class="{ below: bubbleBelow, 'no-tail': bubbleNoTail }" :style="bubbleStyle" role="status")
              p(class="lg-text") {{ bubble }}
              div(v-if="upperChips.length" class="lg-chips" :class="{ 'is-menu': isMenu }")
                button(v-for="c in upperChips" :key="c.key" type="button" class="lg-chip" :class="c.kind ? `is-${c.kind}` : ''" :data-test="`chip-${c.key}`" @click.stop="c.run()") {{ c.label }}
              //- at the foot: the quiet things, and her voice (on every bubble as long as she is mute, in the menu also to switch her off)
              div(v-if="isMenu || !soundIsOn()" class="lg-foot")
                button(v-for="c in footChips" :key="c.key" type="button" class="lg-link" :data-test="`chip-${c.key}`" @click.stop="c.run()") {{ c.label }}
                LambiSound(:lang="lang" @on="sayNow")
  //- while a game is on: how it stands, and a way to stop it (on the screen, not in the page)
  div(v-if="active && (game || (guide && !panel)) && !modalOpen" class="lg-pill" :class="{ 'is-over': blocked }" role="status" data-test="lambi-game")
    span(class="lg-pill-text") {{ pillText }}
    button(v-if="game === 'hide'" type="button" class="lg-pill-btn" @click="hideTip") {{ ui.hint }}
    button(v-if="game === 'hide'" type="button" class="lg-pill-btn" @click="giveUpHiding") {{ ui.giveUp }}
    button(v-if="game === 'treasure'" type="button" class="lg-pill-btn" data-test="treasure-tip" @click="treasureTip") {{ ui.hint }}
    button(v-if="game === 'tag' || game === 'treasure'" type="button" class="lg-pill-btn" @click="endGame()") {{ ui.stop }}
    button(v-if="guide" type="button" class="lg-pill-btn" data-test="guide-stop" @click="endGuide(false)") {{ ui.stop }}
  //- the windows (they stay on the screen): the questions (buttons only), what to do together, the way
  div(v-if="visible && panel" class="lg-sheet" :class="`is-${panel}`" role="dialog" :aria-label="ui.title" data-test="lambi-panel")
    button(type="button" class="lg-close" :aria-label="ui.close" @click="panel === 'pick' ? endGuide(false) : closePanel()") ✕
    //- asking and doing something together are two windows of their own, each with its own button in her menu (Anton 6.12.2026: simple, not
    //- two things in one window)
    LambiQuestions(v-if="panel === 'ask'" :lang="lang" :area="topic" tutorial @update:area="openTopic" @ask="ask" @tutorial="startTutorial")
    //- the menu: picture tiles with one word each, and four round buttons under them (Anton 9.12.2026)
    template(v-if="panel === 'menu'")
      h2(class="lg-h lg-h--menu") {{ helpUi.togetherTitle }}
      div(class="lg-tiles")
        button(v-for="item in menuTiles" :key="item.id" type="button" class="lg-tile" :class="`is-${item.id}`" :data-test="`play-${item.id}`" @click="choose(item.id)")
          img(class="lg-tile-img" :src="picture(item.icon)" alt="" draggable="false")
          span(class="lg-tile-name") {{ item.label[lang] }}
        button(type="button" class="lg-tile is-more" data-test="menu-more" @click="openPanel('together')")
          img(class="lg-tile-img" :src="picture('icons/navi/spielen')" alt="" draggable="false")
          span(class="lg-tile-name") {{ helpUi.menuMore }}
      div(class="lg-rounds")
        button(v-for="r in menuRounds" :key="r.key" type="button" class="lg-round" :data-test="`chip-${r.key}`" @click="r.run()")
          img(class="lg-round-img" :src="picture(r.icon)" alt="" draggable="false")
          span(class="lg-round-name") {{ r.label }}
      div(class="lg-menu-foot")
        button(type="button" class="lg-link" data-test="chip-stay" @click="menuStay.run()") {{ menuStay.label }}
        LambiSound(:lang="lang" @on="sayNow")
    template(v-else-if="panel === 'together'")
      h2(class="lg-h") {{ helpUi.togetherTitle }}
      template(v-for="g in togetherGroups" :key="g.id")
        h3(class="lg-sub") {{ g.title }}
        div(class="lg-acts")
          button(v-for="item in g.items" :key="item.id" type="button" class="lg-act" :data-test="`play-${item.id}`" @click="choose(item.id)")
            span(class="lg-act-round")
              img(class="lg-act-img" :src="picture(item.icon)" alt="" draggable="false")
            span(class="lg-act-name") {{ item.label[lang] }}
    template(v-else-if="panel === 'verse'")
      LambiVerse(:key="verseId" :journeyId="verseId" @done="verseDone" @close="closeVerse")
    template(v-else-if="panel === 'pick'")
      h2(class="lg-h") {{ pickAsk }}
      div(class="lg-suggest")
        button(v-for="(p, i) in pickItems" :key="i" type="button" class="lg-sug" data-test="pick-item" @click="pickCard(p)") {{ p.title }}
</template>

<style lang="sass">
// (not scoped: the button he points at gets a frame from outside)
.lambi-here
  outline: 4px solid #ffc43d !important
  outline-offset: 3px
  animation: lambi-here 1.1s ease-in-out infinite

@keyframes lambi-here
  0%, 100%
    outline-color: #ffc43d
    filter: drop-shadow(0 0 2px rgba(255, 196, 61, 0.5))
  50%
    outline-color: #ff9f1c
    filter: drop-shadow(0 0 10px rgba(255, 196, 61, 0.95))

// the layer is a part of the page (absolute, not fixed): when the page is scrolled it goes with it, and so does he
.lg-layer
  position: absolute
  left: 0
  top: 0
  width: 100%
  height: 0
  z-index: 36
  pointer-events: none

.lg
  position: absolute
  left: 0
  top: 0
  width: 100%
  height: 0
  pointer-events: none

.lg-appear-enter-active,
.lg-appear-leave-active
  transition: opacity 0.5s ease

.lg-appear-enter-from,
.lg-appear-leave-to
  opacity: 0

.lg-mover
  position: absolute
  left: 0
  top: 0
  will-change: transform

.lg-anchor
  position: absolute
  left: 0
  top: 0
  width: max-content
  transform: translate(-50%, -100%)

// the soft shadow on the ground under him: it follows him, and gets smaller when he is in the air
.lg-shadow
  position: absolute
  left: 50%
  bottom: -4px
  width: 62%
  height: 12px
  margin-left: -31%
  border-radius: 50%
  background: radial-gradient(ellipse at center, rgba(30, 24, 10, 0.32) 0%, rgba(30, 24, 10, 0) 70%)
  pointer-events: none

  &.is-hop
    animation: lg-shadow var(--hop-ms, 760ms) ease-in-out 1

.lg-shadow.is-held
  opacity: 0.55
  transform: translateY(14px) scale(0.7)

.lg-arc.is-hop
  animation: lg-arc var(--hop-ms, 760ms) cubic-bezier(0.3, 0.1, 0.4, 1) 1

.lg-arc.is-hop.is-leap
  animation-name: lg-leap

.lg-body
  display: block
  // a bigger area to hit than the picture (the finger of a child): the padding is taken back with a negative margin
  padding: 12px
  margin: -12px
  border: 0
  background: transparent
  pointer-events: auto
  cursor: pointer
  // a finger on him moves him (long press) and does not scroll the page
  touch-action: none
  -webkit-tap-highlight-color: transparent
  -webkit-touch-callout: none
  user-select: none
  -webkit-user-select: none

// the wrapper of the tricks and of the leaning while she is stroked
.lg-trick
  display: block
  transform-origin: 50% 60%
  transition: transform 0.14s ease-out

  &.is-salto
    animation: lg-salto 1.5s cubic-bezier(0.4, 0.1, 0.5, 1) 1

  &.is-dreh
    animation: lg-dreh 1.5s ease-in-out 1

  &.is-sprung
    animation: lg-sprung 1.3s ease-in-out 1

  &.is-tanz
    transform-origin: 50% 100%
    animation: lg-tanz 2.6s ease-in-out 1

// turning round is a short, soft movement (not a jump)
.lg-flip
  display: block
  transition: transform 0.28s ease

  &.is-left
    transform: scaleX(-1)

.lg-img
  display: block
  width: auto
  // (the base style of the app gives pictures `max-width: 100%`: in a box that is as wide as its content that makes the picture 0 px wide)
  max-width: none
  transform-origin: 50% 100%
  filter: drop-shadow(0 3px 2px rgba(40, 30, 10, 0.22))
  user-select: none
  -webkit-user-select: none
  animation: lg-breathe 4.8s ease-in-out infinite

  &.is-walk
    animation: lg-waddle 0.9s ease-in-out infinite

    &.has-frames
      animation: none

  &.is-hop
    animation: none

  &.is-bounce
    animation: lg-bounce 0.7s cubic-bezier(0.3, 0.7, 0.4, 1) 1

  &.is-pet
    animation: lg-pet 0.9s ease-in-out infinite

  // picked up: a little bigger, tilted, a shadow far below him
  &.is-held
    animation: lg-held 0.5s ease-in-out infinite
    filter: drop-shadow(0 14px 6px rgba(40, 30, 10, 0.3))

// the stars over his head (catch, found): they fly up and apart and fade
.lg-star
  position: absolute
  left: 50%
  top: -6px
  width: 30px
  height: 30px
  margin-left: -15px
  max-width: none
  z-index: 3
  pointer-events: none
  animation: lg-star 1.5s ease-out 1 both
  animation-delay: calc(var(--n) * 70ms)

.lg-sparkle
  position: absolute
  left: 50%
  top: 10%
  width: 26px
  height: 26px
  margin-left: -13px
  pointer-events: none
  animation: lg-spark 1.3s ease-out 1 both
  animation-delay: calc(var(--n) * 110ms)

.lg-bubble
  position: absolute
  left: 0
  top: 0
  width: max-content
  max-width: min(232px, 70vw)
  white-space: normal
  box-sizing: border-box
  padding: 9px 11px
  border-radius: 18px
  border: 1px solid rgba(31, 58, 95, 0.16)
  background: #fffdf8
  color: #1f2a3a
  box-shadow: 0 8px 24px -8px rgba(20, 24, 32, 0.3)
  pointer-events: auto
  animation: lg-fade 0.25s ease-out

  // the tail points at him (`--tail`: where he is under the bubble)
  &::after
    content: ''
    position: absolute
    top: 100%
    left: var(--tail, 50%)
    width: 12px
    height: 12px
    margin: -7px 0 0 -6px
    transform: rotate(45deg)
    background: #fffdf8
    border-right: 1px solid rgba(31, 58, 95, 0.16)
    border-bottom: 1px solid rgba(31, 58, 95, 0.16)

  &.below::after
    top: auto
    bottom: 100%
    margin: 0 0 -7px -6px
    transform: rotate(225deg)

  &.no-tail::after
    display: none

.lg-text
  margin: 0
  font-weight: 600
  font-size: 0.9rem
  line-height: 1.3
  text-align: center

.lg-chips
  display: flex
  flex-wrap: wrap
  gap: 5px
  justify-content: center
  margin-top: 8px

// the menu: three big buttons one below the other (explain this page, a question, do something together)
.lg-chips.is-menu
  display: grid
  grid-template-columns: 1fr
  gap: 6px
  min-width: 214px

  .lg-chip
    min-height: 40px
    padding: 0 12px
    font-size: 0.88rem
    white-space: nowrap

.lg-chip
  min-height: 34px
  padding: 0 11px
  border: 1px solid rgba(29, 106, 106, 0.28)
  border-radius: 999px
  background: #fff
  color: #175454
  font: inherit
  font-weight: 700
  font-size: 0.82rem
  cursor: pointer
  touch-action: manipulation

  &:active
    background: #d9eeea

.lg-chip.is-main
  grid-column: 1 / -1
  min-height: 38px
  border-color: transparent
  background: #dff0ec

.lg-chip.is-together
  border-color: rgba(184, 134, 11, 0.35)
  background: #fff6dc
  color: #5a4200

// the menu is a little wider, so that the words at its foot stay in one line each
.lg-bubble:has(.is-menu)
  max-width: min(264px, 82vw)

.lg-foot
  white-space: nowrap
  display: flex
  align-items: center
  justify-content: flex-end
  gap: 2px
  margin-top: 6px

.lg-link
  min-height: 30px
  padding: 0 6px
  border: 0
  background: transparent
  color: #6a7383
  font: inherit
  font-size: 0.72rem
  font-weight: 700
  cursor: pointer
  touch-action: manipulation

  &:last-of-type
    margin-right: auto

// hide and seek: only his head and the upper body look over the edge of the tile (the part that is clipped cannot be tapped)
.lg-body.is-peek
  clip-path: inset(0 0 50% 0)

// the game pill: on the screen, under the header
// during the game of tag the layer (and Lamby with it) lies over the whole app, and the pane in it takes every tap that is not his
.lg-layer.is-tag
  z-index: 1400

.lg-blocker
  position: fixed
  inset: 0 0 auto 0
  pointer-events: auto
  background: transparent
  -webkit-tap-highlight-color: transparent
  user-select: none

// the ring of a tap that missed
.lg-miss
  position: fixed
  width: 46px
  height: 46px
  margin: -23px 0 0 -23px
  border-radius: 50%
  border: 4px solid rgba(255, 196, 61, 0.95)
  box-shadow: 0 0 10px rgba(255, 159, 28, 0.6)
  pointer-events: none
  animation: lg-miss 600ms ease-out forwards

@keyframes lg-miss
  0%
    transform: scale(0.35)
    opacity: 1
  100%
    transform: scale(1.25)
    opacity: 0

@media (prefers-reduced-motion: reduce)
  .lg-miss
    animation: lg-miss-still 600ms linear forwards

@keyframes lg-miss-still
  0%
    opacity: 1
  100%
    opacity: 0

.lg-pill
  position: fixed
  z-index: 47
  left: 50%
  top: calc(env(safe-area-inset-top, 0px) + 74px)
  transform: translateX(-50%)
  width: max-content
  display: flex
  align-items: center
  gap: 8px
  max-width: calc(100vw - 24px)
  padding: 6px 8px 6px 14px
  border-radius: 999px
  border: 2px solid #1f3a5f
  background: #fffdf6
  color: #1f2a3a
  box-shadow: 0 4px 14px rgba(20, 24, 32, 0.25)
  pointer-events: auto
  font-weight: 800
  font-size: 0.95rem

.lg-pill.is-over
  z-index: 1500

.lg-pill-btn
  min-height: 40px
  padding: 0 12px
  border: 0
  border-radius: 999px
  background: var(--lk-accent, #1d6a6a)
  color: var(--lk-on-accent, #fff)
  font: inherit
  font-weight: 800
  font-size: 0.9rem
  cursor: pointer
  touch-action: manipulation

// the windows
// a calm card above the tab bar, only as high as it needs to be
.lg-sheet
  position: fixed
  z-index: 48
  left: 10px
  right: 10px
  bottom: calc(env(safe-area-inset-bottom, 0px) + 96px)
  max-width: 460px
  max-height: min(74vh, calc(100vh - 150px))
  overflow-y: auto
  margin: 0 auto
  box-sizing: border-box
  padding: 12px
  border-radius: 24px
  border: 1px solid rgba(31, 58, 95, 0.12)
  background: var(--lk-surface, #fffdf6)
  color: var(--lk-text, #1f2a3a)
  box-shadow: 0 18px 44px -10px rgba(20, 24, 32, 0.45)
  pointer-events: auto
  animation: lg-fade 0.25s ease-out

// the menu of a tap: big picture tiles, one word each, and four round buttons under them
.lg-sheet.is-menu
  max-width: 720px
  padding: 18px 16px 12px

.lg-h--menu
  margin: 0 44px 12px 4px
  font-size: 1.35rem

.lg-tiles
  display: grid
  grid-template-columns: repeat(4, minmax(0, 1fr))
  gap: 10px

.lg-tile
  --tile: #2f5fb0
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 6px
  min-height: 96px
  padding: 8px 4px
  border: 0
  border-radius: 20px
  background: var(--tile)
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.16)
  color: #fff
  font: inherit
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &:active
    transform: translateY(2px)

  &.is-paint, &.is-puzzle
    --tile: #a8567a

  &.is-adventure
    --tile: #23808a

  &.is-story
    --tile: #b45a1f

  &.is-night
    --tile: #3b4c8f

  &.is-quiz
    --tile: #2f5fb0

  &.is-memory
    --tile: #7a5a30

  &.is-more
    --tile: #7d52a6

.lg-tile-img
  width: 52px
  height: 52px
  max-width: none
  object-fit: contain
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.3))

.lg-tile-name
  font-size: 0.82rem
  font-weight: 800
  line-height: 1.1
  text-align: center

.lg-rounds
  display: flex
  justify-content: center
  gap: 12px
  margin-top: 14px

.lg-round
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 2px
  width: 78px
  height: 78px
  padding: 0
  border: 2px solid var(--lk-line, #cfe0da)
  border-radius: 50%
  background: #fff
  color: var(--lk-text, #1f2a3a)
  font: inherit
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.12)
  cursor: pointer
  touch-action: manipulation

.lg-round-img
  width: 40px
  height: 40px
  max-width: none
  object-fit: contain

.lg-round-name
  font-size: 0.68rem
  font-weight: 800
  line-height: 1

.lg-menu-foot
  display: flex
  align-items: center
  justify-content: center
  gap: 14px
  margin-top: 8px

@media (min-width: 700px) and (min-height: 600px)
  .lg-sheet.is-menu
    max-width: 880px
    padding: 24px 22px 16px

  .lg-tile
    min-height: 150px
    gap: 10px

  .lg-tile-img
    width: 84px
    height: 84px

  .lg-tile-name
    font-size: 1.2rem

  .lg-round
    width: 116px
    height: 116px
    gap: 4px

  .lg-round-img
    width: 66px
    height: 66px

  .lg-round-name
    font-size: 1rem

  .lg-h--menu
    font-size: 1.7rem

.lg-close
  position: absolute
  top: 10px
  right: 8px
  width: 40px
  height: 40px
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)
  font-size: 1.05rem
  font-weight: 800
  cursor: pointer

.lg-h
  margin: 0 40px 8px 0
  font-size: 0.98rem
  font-weight: 800

.lg-reply
  margin: 0 0 10px
  padding: 10px 12px
  border-radius: 14px
  background: var(--lk-surface-2, #f2efe4)

  p
    margin: 0
    font-weight: 700
    line-height: 1.3

.lg-reply-actions
  display: flex
  flex-wrap: wrap
  gap: 8px
  margin-top: 8px

.lg-go
  min-height: 46px
  padding: 0 18px
  border: 0
  border-radius: 999px
  background: var(--lk-accent, #1d6a6a)
  color: var(--lk-on-accent, #fff)
  font: inherit
  font-weight: 800
  cursor: pointer

.lg-suggest
  display: flex
  flex-wrap: wrap
  gap: 8px

.lg-sug
  min-height: 44px
  padding: 0 14px
  border: 1.5px solid var(--lk-line, #cfd6dd)
  border-radius: 999px
  background: #fff
  color: #1f2a3a
  font: inherit
  font-size: 0.95rem
  font-weight: 700
  cursor: pointer
  touch-action: manipulation

.lg-tours
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 8px

// "Explain this page": the whole width, filled, so that it is not taken for one of the topics
.lg-tour.is-page
  grid-column: 1 / -1
  background: var(--lk-accent, #1d6a6a)
  color: #fff

.lg-sub
  margin: 10px 0 6px
  font-size: 0.9rem
  font-weight: 800
  color: var(--lk-muted, #5f6a7a)

.lg-acts
  display: grid
  grid-template-columns: repeat(4, 1fr)
  gap: 8px 4px

.lg-act
  display: flex
  flex-direction: column
  align-items: center
  gap: 3px
  padding: 0
  border: 0
  background: transparent
  color: var(--lk-text, #1f2a3a)
  font: inherit
  cursor: pointer
  touch-action: manipulation

.lg-act-round
  display: grid
  place-items: center
  width: 48px
  height: 48px
  border-radius: 50%
  background: #fbf3dc

.lg-act:active .lg-act-round
  background: #ffe8a6

.lg-act-img
  width: 34px
  height: 34px
  max-width: none
  object-fit: contain

.lg-act-name
  font-size: 0.7rem
  font-weight: 600
  line-height: 1.1
  text-align: center

.lg-back
  display: block
  min-height: 44px
  margin-top: 10px
  padding: 0 14px
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)
  font: inherit
  font-weight: 800
  cursor: pointer

.lg-tour
  min-height: 52px
  padding: 6px 10px
  border: 2px solid var(--lk-accent, #1d6a6a)
  border-radius: 16px
  background: #fff
  color: var(--lk-accent, #1d6a6a)
  font: inherit
  font-size: 0.92rem
  font-weight: 800
  cursor: pointer

// the lost thing: its foot stands on the upper edge of the tile; it twinkles now and then
.lg-thing
  position: absolute
  left: -30px
  top: -52px
  z-index: 49
  width: 60px
  height: 60px
  padding: 4px
  border: 0
  background: transparent
  cursor: pointer
  pointer-events: auto
  -webkit-tap-highlight-color: transparent

.lg-thing-img
  width: 100%
  height: 100%
  object-fit: contain
  filter: drop-shadow(0 3px 2px rgba(20, 30, 50, 0.35))
  animation: lg-twinkle 2.6s ease-in-out infinite

@keyframes lg-twinkle
  0%, 80%, 100%
    transform: none
    filter: drop-shadow(0 3px 2px rgba(20, 30, 50, 0.35))
  90%
    transform: scale(1.12) rotate(-6deg)
    filter: drop-shadow(0 0 8px rgba(255, 206, 80, 0.95))

@keyframes lg-breathe
  0%, 100%
    transform: scale(1, 1)
  50%
    transform: scale(1.01, 1.025)

// a slow, rolling waddle: a little rocking from foot to foot and a soft bob
@keyframes lg-waddle
  0%, 100%
    transform: rotate(-2.5deg) translateY(0) scale(1.01, 0.985)
  25%
    transform: rotate(0) translateY(-3px) scale(0.99, 1.01)
  50%
    transform: rotate(2.5deg) translateY(0) scale(1.01, 0.985)
  75%
    transform: rotate(0) translateY(-3px) scale(0.99, 1.01)

// the hop: a little crouch, the jump, and the landing with a soft squash
@keyframes lg-arc
  0%
    transform: translateY(0) scale(1, 1)
  15%
    transform: translateY(2px) scale(1.04, 0.94)
  50%
    transform: translateY(-42px) scale(0.97, 1.04)
  85%
    transform: translateY(0) scale(1.04, 0.95)
  100%
    transform: translateY(0) scale(1, 1)

@keyframes lg-leap
  0%
    transform: translateY(0) scale(1, 1)
  12%
    transform: translateY(4px) scale(1.08, 0.88)
  50%
    transform: translateY(-120px) scale(0.95, 1.08) rotate(-8deg)
  88%
    transform: translateY(0) scale(1.07, 0.9)
  100%
    transform: translateY(0) scale(1, 1)

@keyframes lg-shadow
  0%, 100%
    transform: scale(1)
    opacity: 1
  50%
    transform: scale(0.6)
    opacity: 0.5

@keyframes lg-bounce
  0%
    transform: scale(1, 1)
  20%
    transform: scale(1.08, 0.9)
  50%
    transform: translateY(-16px) scale(0.96, 1.07)
  80%
    transform: translateY(0) scale(1.05, 0.96)
  100%
    transform: scale(1, 1)

@keyframes lg-pet
  0%, 100%
    transform: scale(1, 1) rotate(0)
  50%
    transform: scale(1.03, 0.97) rotate(2deg)

// a somersault: she crouches, rolls once in the air and lands softly
@keyframes lg-salto
  0%
    transform: translate(0, 0) rotate(0) scale(1, 1)
  14%
    transform: translate(0, 4px) rotate(-8deg) scale(1.08, 0.88)
  40%
    transform: translate(10px, -66px) rotate(140deg) scale(0.96, 0.96)
  62%
    transform: translate(16px, -62px) rotate(262deg) scale(0.96, 0.96)
  84%
    transform: translate(6px, 0) rotate(360deg) scale(1.08, 0.9)
  100%
    transform: translate(0, 0) rotate(360deg) scale(1, 1)

@keyframes lg-dreh
  0%, 100%
    transform: translateY(0) scaleX(1)
  16%
    transform: translateY(-14px) scaleX(0.1)
  32%
    transform: translateY(-22px) scaleX(-1)
  48%
    transform: translateY(-22px) scaleX(0.1)
  64%
    transform: translateY(-18px) scaleX(1)
  76%
    transform: translateY(-10px) scaleX(0.1)
  88%
    transform: translateY(0) scaleX(-1)

@keyframes lg-sprung
  0%
    transform: translateY(0) scale(1, 1)
  18%
    transform: translateY(6px) scale(1.14, 0.82)
  50%
    transform: translateY(-128px) scale(0.92, 1.1)
  82%
    transform: translateY(0) scale(1.14, 0.84)
  92%
    transform: translateY(-12px) scale(0.98, 1.03)
  100%
    transform: translateY(0) scale(1, 1)

@keyframes lg-tanz
  0%, 100%
    transform: translate(0, 0) rotate(0)
  12%
    transform: translate(-14px, -8px) rotate(-14deg)
  25%
    transform: translate(0, 0) rotate(0)
  37%
    transform: translate(14px, -8px) rotate(14deg)
  50%
    transform: translate(0, 0) rotate(0)
  62%
    transform: translate(-14px, -14px) rotate(-14deg)
  75%
    transform: translate(0, 0) rotate(0)
  87%
    transform: translate(14px, -14px) rotate(14deg)

@keyframes lg-held
  0%, 100%
    transform: translateY(-8px) scale(1.12) rotate(-4deg)
  50%
    transform: translateY(-11px) scale(1.14) rotate(4deg)

@keyframes lg-star
  0%
    opacity: 0
    transform: translate(0, 10px) scale(0.3) rotate(0deg)
  25%
    opacity: 1
  100%
    opacity: 0
    transform: translate(calc((var(--n) - 4) * 26px), calc(-46px - var(--n) * 4px)) scale(1.15) rotate(220deg)

@keyframes lg-spark
  0%
    opacity: 0
    transform: translate(0, 0) scale(0.4)
  30%
    opacity: 1
  100%
    opacity: 0
    transform: translate(calc((var(--n) - 2) * 34px), -56px) scale(1.1)

@keyframes lg-fade
  from
    opacity: 0
  to
    opacity: 1

@media (prefers-reduced-motion: reduce)
  .lg-img,
  .lg-trick,
  .lg-trick.is-salto,
  .lg-trick.is-dreh,
  .lg-trick.is-sprung,
  .lg-trick.is-tanz,
  .lg-img.is-walk,
  .lg-img.is-bounce,
  .lg-img.is-pet,
  .lg-arc.is-hop,
  .lg-arc.is-hop.is-leap,
  .lg-shadow.is-hop,
  .lg-sparkle
    animation: none

  .lg-flip,
  .lg-appear-enter-active,
  .lg-appear-leave-active
    transition: none

  .lg-bubble,
  .lg-sheet
    animation: none
</style>
