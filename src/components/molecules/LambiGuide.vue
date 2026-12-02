<script setup lang="ts">
/**
 * Lambi, the lamb that lives in the app (Anton, 1.12./2.12.2026): one lamb for the whole app, with a life of his own. He lives on the tiles of the page: he sits
 * on the upper edge of a tile, hops from tile to tile, strolls a little along a tile, sits and looks around, now and then has a snack (a carrot, an apple, grass),
 * and says a tip. He is part of the page: when the page is scrolled he goes with his tile (he never follows the screen), so a child may have to look for him.
 * He is not busy while the page is being scrolled. A tap opens his small menu: questions (buttons, nothing is typed), feeding, "show me the way", and "stay here",
 * which keeps him on his tile until he is told to walk again. Holding a finger on him pets him. On the screens of the games, the questions, the reader, the painting
 * sheet and the payments he is gone (he fades out and comes back).
 * The movement is made with CSS (a picture that glides, waddles and hops, with a soft shadow under it); when the animated poses are there (`maskottchen/neu/`) they take over.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import useChrome from '@/use/useChrome'
import useUserName from '@/use/useUserName'
import useLambi from '@/use/useLambi'
import { FOODS, INVITES, MOODS, MOOD_ASK, PAGE_NAMES, REACT, SUGGESTIONS, TOURS, UI, INTRO, type FoodId, type Invite, type TourId } from '@/data/lambiTalk'
import { answerOf, lambiMayWalkOn, matchFaq, nextTip, pickLine, toLang, withName } from '@/utils/lambiBrain'
import { prependBaseUrl } from '@/utils/function'
import { NEW_POSES, hasNewPose, newPoseUrl, oldPoseOf, oldPoseUrl, probeNewPose, type NewPose } from '@/utils/lambyPoses'

type Act = 'idle' | 'walk' | 'hop' | 'eat' | 'bounce' | 'pet'
type Panel = '' | 'ask' | 'feed' | 'show' | 'play'
interface Chip {
  key: string
  label: string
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

/** His size on the screen (px high). */
const SIZE = 76
const TAB_INDEX: Record<string, number> = { start: 0, lesen: 1, abenteuer: 2, malen: 3, ich: 4 }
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
const snack = ref<FoodId | null>(null)
const sparkles = ref(0)
const modalOpen = ref(false)
const placed = ref(false)
/** The screen (the name of the route) he is on at the moment: on the other screens he is not there, until he comes over by himself (or is taken along). */
const homeRoute = ref('')
/** The game he plays with the child: tag (catch him) or hide and seek (find him). */
const game = ref<'' | 'tag' | 'hide'>('')
const catches = ref(0)
const hiding = ref(false)
const hideHint = ref('')
const TAG_GOAL = 5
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
/** The start screen: the home of Lambi. After he has shown the way somewhere he walks back there. */
const HOME_ROUTE = 'app-main'
let returnTimer: ReturnType<typeof setTimeout> | undefined
let returnPending = false
/** Foods whose picture is not there (yet): a symbol stands in its place. */
const foodMissing = ref<Record<string, boolean>>({})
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
const eatFrames = computed(() => seqOk('essen', 2))
/** The picture that is on now. */
const shownPose = computed<NewPose>(() => {
  if (act.value === 'walk' && walkFrames.value) return `lauf-${frame.value + 1}` as NewPose
  if (act.value === 'hop' && hopFrames.value) return `huepf-${hopPhase.value + 1}` as NewPose
  if (act.value === 'eat' && eatFrames.value) return `essen-${frame.value + 1}` as NewPose
  if (act.value === 'pet' && have('streicheln')) return 'streicheln'
  if (act.value === 'bounce' && have('freuen')) return 'freuen'
  if (hiding.value && have('blick')) return 'blick'
  if (blinking.value && have('augen-zu')) return 'augen-zu'
  return pose.value
})
const imgSrc = computed(() => (have(shownPose.value) ? newPoseUrl(shownPose.value) : oldPoseUrl(oldPoseOf(shownPose.value))))
/** The new `blick` picture already looks over an edge; the old way (cutting the sitting one in half) is only for when it is not there. */
const peeking = computed(() => hiding.value && !have('blick'))
watch(act, (a) => {
  clearInterval(frameTimer)
  frame.value = 0
  if (a === 'walk') frameTimer = setInterval(() => (frame.value = (frame.value + 1) % 4), 170)
  else if (a === 'eat') frameTimer = setInterval(() => (frame.value = (frame.value + 1) % 2), 280)
})

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
const walkScreen = computed(() => lambiMayWalkOn(route.name, coloringMenuShown.value))
const active = computed(() => lambi.enabled.value && walkScreen.value)
const pinned = computed(() => lambi.pinned.value)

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
function cancelPlan() {
  plan++
  dropped.value = false
  for (const t of timers) clearTimeout(t)
  timers.clear()
}

// ── the tiles
const TILE_SELECTOR = '[data-lambi-perch], .lk-panel, .lk-card, .home-tile, [class*="tile"], [class*="-card"], section > button, .sheet-row'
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
    if (el.closest('nav, header, .lg, [role="dialog"]')) continue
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
  return y > 60 && y < window.innerHeight - 110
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

// ── what he says
let lastLine = ''
let bubbleTimer: ReturnType<typeof setTimeout> | undefined
function say(text: string, ms = 4200, withChips: Chip[] = []) {
  const spoken = withName(text, childName.value)
  bubble.value = spoken
  chips.value = withChips
  lastLine = text
  clearTimeout(bubbleTimer)
  bubbleTimer = setTimeout(() => {
    bubble.value = ''
    chips.value = []
  }, withChips.length ? Math.max(ms, 9000) : ms)
}
function hush() {
  clearTimeout(bubbleTimer)
  bubble.value = ''
  chips.value = []
}
// (the bubble opens under him when he sits near the top of the screen, and leans away from the side edges)
const bubbleBelow = computed(() => screenY(pos.value.y) < 200)
const bubbleSide = computed(() => (pos.value.x < 120 ? 'left' : pos.value.x > window.innerWidth - 120 ? 'right' : 'mid'))

// ── a life of his own: calm, with long pauses
let sessionStart = Date.now()
let lastScroll = 0
let lastTip = Date.now()
let nextAction = Date.now() + 6000
let moodAsked = false
let lastHungry = 0
const toldTips = new Set<string>()
const busy = () => act.value === 'walk' || act.value === 'hop' || act.value === 'eat' || act.value === 'pet' || !!bubble.value || !!panel.value || !!game.value || holding.value || dropped.value

async function randomAction() {
  nextAction = Date.now() + 9000 + Math.random() * 9000
  // only what the child can see: a lamb that is somewhere else on the page keeps quiet until the page is scrolled to him
  if (!onScreen()) return
  const roll = Math.random()
  if (roll < 0.45) {
    // to a tile near him: the next one, mostly on the screen
    const here = perch?.el
    const near = tiles().filter((t) => t.el !== here && Math.hypot(sitX(t, 0.5) - pos.value.x, t.top - pos.value.y) < 560 && screenY(t.top) > 100 && screenY(t.top) < window.innerHeight - 130)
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
  if (roll < 0.8) {
    await snackTime()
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

/** A snack between meals (a carrot, an apple, a tuft of grass): the food is in front of him, shrinks while he chews, and he looks happy after it. */
async function snackTime() {
  const mine = plan
  const food = (['carrot', 'apple', 'grass'] as const)[Math.floor(Math.random() * 3)]!
  pose.value = 'sitzen'
  snack.value = food
  act.value = 'eat'
  if (!(await wait(3600)) || mine !== plan) {
    snack.value = null
    return
  }
  snack.value = null
  act.value = 'idle'
  await celebrate()
}

function tip() {
  const now = Date.now()
  if (now - lastTip < 60000) return
  lastTip = now
  if (lambi.hunger(now) > 0.85 && now - lastHungry > 20 * 60 * 1000) {
    lastHungry = now
    say(pickLine(REACT.hungry![lang.value]), 6000, [{ key: 'feed', label: ui.value.feed!, run: () => openPanel('feed') }])
    return
  }
  if (!moodAsked && now - sessionStart > 60000) {
    moodAsked = true
    askMood()
    return
  }
  // now and then he suggests something (rarely, and never twice in a row: see `invite`)
  if (Math.random() < 0.4 && invite()) return
  pose.value = (['winken', 'denken', 'stift', 'sitzen'] as const)[Math.floor(Math.random() * 4)]!
  say(nextTip(String(route.name ?? ''), lang.value, toldTips), 5200)
}

// ── suggestions: "shall we paint?", "shall we play tag?" ... not more than one in four minutes, none in the first minutes, and none after a "not now" for a while
let lastInvite = 0
let quietUntil = 0
let declined = 0
function invite(): boolean {
  const now = Date.now()
  if (now < quietUntil || now - lastInvite < 4 * 60 * 1000 || now - sessionStart < 90 * 1000) return false
  lastInvite = now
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
  if ('tour' in inv.act) void guideTo(inv.act.tour)
  else if (inv.act.game === 'tag') void startTag()
  else void startHide()
}

function askMood() {
  say(
    MOOD_ASK[lang.value],
    12000,
    MOODS.map((m) => ({
      key: m.id,
      label: `${m.icon} ${m.label[lang.value]}`,
      run: () => {
        const reaction: Chip[] = m.tour ? [{ key: 'go', label: ui.value.go!, run: () => void guideTo(m.tour!) }] : []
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

// ── touch: a tap opens the menu. A long press picks him up: he can be carried anywhere and put down there, stays a while and walks back to his place.
// Held without moving he is petted.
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
  clearTimeout(pressTimer)
  pressArmed = false
  // never in a game: a finger that stays a little longer on him is a catch (and not a pick-up, which stopped the game before)
  if (game.value) return
  pressStart = { x: e.clientX, y: e.clientY }
  pressId = e.pointerId
  pressEl = e.currentTarget as HTMLElement
  pressArmed = true
  pressTimer = setTimeout(grab, 450)
}
function grab() {
  pressArmed = false
  petted = true
  if (introducing) {
    introducing = false
    lambi.markIntroduced()
  }
  backTo = perch
  cancelPlan()
  hush()
  panel.value = ''
  snack.value = null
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
  if (!holding.value) {
    // a finger that moves before he is held is no press (no pick-up, no tap)
    if (pressArmed && Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 12) {
      pressArmed = false
      clearTimeout(pressTimer)
      petted = true
    }
    return
  }
  const o = layerOrigin()
  layerTop.value = o.top
  const x = clampLeft(e.clientX - o.left)
  // his feet are a little under the finger, and he stays on the screen
  const feet = Math.max(120, Math.min(window.innerHeight - 100, e.clientY + 30))
  if (Math.abs(x - pos.value.x) > 2) facing.value = x > pos.value.x ? 1 : -1
  moveStyle.value = 'none'
  pos.value = { x, y: feet - o.top }
}
function onPressUp() {
  clearTimeout(pressTimer)
  pressArmed = false
  if (!holding.value) return
  try {
    pressEl?.releasePointerCapture(pressId)
  } catch {
    // (nothing to release)
  }
  drop()
}
/** The finger slides off before he is held: no pick-up (once he is held the finger is captured and stays on him). */
function onPressLeave() {
  if (holding.value) return
  clearTimeout(pressTimer)
  pressArmed = false
}

/** He is put down: where the finger lets go. He stays there a little while, then walks back to the tile where he sat (or home). */
function drop() {
  holding.value = false
  // not carried at all (held still): that is petting
  if (Math.hypot(pos.value.x - grabAt.x, pos.value.y - grabAt.y) < 16) {
    perch = backTo
    pet()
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
  let target = old && document.contains(old.el) ? tiles().find((t) => t.el === old.el && screenY(t.sitY) > 100 && screenY(t.sitY) < window.innerHeight - 120) : undefined
  target ??= homeTile()
  if (!target) return
  const fx = old && target.el === old.el ? old.fx : target.spot ? 0.5 : randomFx()
  pose.value = 'sitzen'
  if (await moveTo(sitX(target, fx), target.sitY, STROLL * 1.7)) perch = { el: target.el, fx, spot: target.spot }
  nextAction = Date.now() + 9000
}

function pet() {
  cancelPlan()
  hush()
  panel.value = ''
  snack.value = null
  pose.value = 'sitzen'
  act.value = 'pet'
  sparkles.value++
  say(pickLine(REACT.pet![lang.value], lastLine), 3200)
  void wait(1300).then((ok) => ok && act.value === 'pet' && (act.value = 'idle'))
}

function onTap() {
  if (petted) {
    petted = false
    return
  }
  if (panel.value) return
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
  cancelPlan()
  snack.value = null
  act.value = 'idle'
  pose.value = 'winken'
  if (!reduced()) {
    act.value = 'bounce'
    void wait(700).then(() => {
      if (act.value === 'bounce') act.value = 'idle'
    })
  }
  const hungry = lambi.hunger() > 0.85
  say(pickLine(hungry ? REACT.hungry![lang.value] : REACT.found![lang.value], lastLine), 9000, [
    { key: 'ask', label: ui.value.ask!, run: () => openPanel('ask') },
    { key: 'feed', label: ui.value.feed!, run: () => openPanel('feed') },
    { key: 'show', label: ui.value.show!, run: () => openPanel('show') },
    { key: 'play', label: ui.value.play!, run: () => openPanel('play') },
    pinned.value ? { key: 'roam', label: ui.value.roam!, run: () => roam() } : { key: 'stay', label: ui.value.stay!, run: () => stay() }
  ])
}

function openPanel(p: Panel) {
  cancelPlan()
  hush()
  panel.value = p
}
function closePanel() {
  panel.value = ''
  nextAction = Date.now() + 6000
}

/** A question was tapped: the questions disappear and he answers in his speech bubble (with a way to go there, or to ask one more). */
function ask(text: string) {
  const faq = matchFaq(text, lang.value)
  closePanel()
  const next: Chip[] = []
  if (faq?.tour) {
    const id = faq.tour
    next.push({ key: 'go', label: ui.value.go!, run: () => void guideTo(id) })
  }
  if (faq?.feed) next.push({ key: 'feed', label: ui.value.feed!, run: () => openPanel('feed') })
  next.push({ key: 'more', label: ui.value.another!, run: () => openPanel('ask') })
  pose.value = faq ? 'winken' : 'denken'
  say(answerOf(faq, lang.value), 14000, next)
}

// ── "Stay here": he stays on his tile
function stay() {
  cancelPlan()
  hush()
  clearTimeout(comeTimer)
  snack.value = null
  act.value = 'idle'
  pose.value = 'sitzen'
  lambi.pin(0, 0)
  say(pickLine(REACT.stay![lang.value]), 3000)
}
function roam() {
  cancelPlan()
  hush()
  lambi.unpin()
  pose.value = 'winken'
  say(pickLine(REACT.roam![lang.value]), 3400)
  nextAction = Date.now() + 6000
  void celebrate()
}

// ── feeding
async function feed(id: FoodId) {
  closePanel()
  cancelPlan()
  if (!lambi.feed()) {
    pose.value = 'sitzen'
    say(pickLine(REACT.full![lang.value]), 4200)
    return
  }
  pose.value = 'sitzen'
  snack.value = id
  act.value = 'eat'
  say(pickLine(REACT.eat![lang.value]), 3400)
  const ok = await wait(3200)
  snack.value = null
  if (ok) {
    act.value = 'idle'
    await celebrate()
  }
}

// ── "Come with me": he walks to the tab, the app goes there, and in the new room he sits on a tile and says what is there
const arrivedSay = ref('')
async function guideTo(id: TourId) {
  const tour = TOURS[id]
  closePanel()
  cancelPlan()
  hush()
  pose.value = 'zeigen'
  say(pickLine(REACT.come![lang.value]), 2600)
  const mine = plan
  const same = String(route.name ?? '') === tour.route
  const tab = tour.tab !== undefined ? document.querySelectorAll<HTMLElement>('nav.z-bottom-nav button.z-nav-btn')[TAB_INDEX[tour.tab] ?? -1] : undefined
  if (tab && !reduced() && !same && onScreen()) {
    const o = layerOrigin()
    const r = tab.getBoundingClientRect()
    perch = null
    await moveTo(clampLeft(r.left + r.width / 2 - o.left), r.top - o.top - 4, QUICK)
    if (mine !== plan) return
    tab.classList.add('lambi-ping')
    await wait(900)
    tab.classList.remove('lambi-ping')
    if (mine !== plan) return
  }
  arrivedSay.value = tour.arrived[lang.value]
  // he comes along: the new screen is his screen
  homeRoute.value = tour.route
  if (same) {
    await settle()
    return
  }
  await router.push({ name: tour.route }).catch(() => undefined)
}

// ── where he is at home on a screen: the place of the little lamb of the page, else a tile in the upper part of the screen (so that he can be seen)
function homeTile(): Tile | undefined {
  const all = tiles()
  const seen = (t: Tile) => screenY(t.sitY) > 100 && screenY(t.sitY) < window.innerHeight - 130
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
  if (!active.value) return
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
    place(clampLeft(window.innerWidth * 0.72), 190 - layerTop.value)
  }
  placed.value = true
  pose.value = 'sitzen'
  await frames()
  if (mine !== plan) return
  await maybeIntro()
  nextAction = Date.now() + 8000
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
  else await moveTo(clampLeft(window.innerWidth * 0.72), 190 - layerTop.value, QUICK)
  if (mine !== plan) return
  pose.value = 'winken'
  const text = arrivedSay.value || pickLine(REACT.arrive![lang.value])
  arrivedSay.value = ''
  say(text, 5200)
  // after what he has said on arrival he is quiet for a while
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
  // told to stay: he never comes over
  if (pinned.value) return
  if (Math.random() < 0.3) return
  comeTimer = setTimeout(() => void comeOver(), 3500 + Math.random() * 5000)
}
async function comeOver() {
  const here = String(route.name ?? '')
  if (!active.value || pinned.value || here === homeRoute.value || game.value) return
  homeRoute.value = here
  await walkIn(true)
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
  place(fromRight ? window.innerWidth + SIZE : -SIZE, pick ? pick.sitY : 190 - layerTop.value)
  facing.value = fromRight ? -1 : 1
  pose.value = 'sitzen'
  await frames()
  if (mine !== plan) return false
  if (pick) {
    const fx = pick.spot ? 0.5 : randomFx()
    if (await moveTo(sitX(pick, fx), pick.sitY, STROLL * 1.8)) perch = { el: pick.el, fx, spot: pick.spot }
  } else {
    await moveTo(clampLeft(window.innerWidth * 0.72), 190 - layerTop.value, STROLL * 1.8)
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
  } else if (greet) {
    say(pickLine(REACT.arrive![lang.value]), 4200)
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
  await moveTo(toRight ? window.innerWidth + SIZE : -SIZE, pos.value.y, 0.3, false, 760, 600)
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
  if (here === homeRoute.value && visible.value) {
    cancelPlan()
    perch = null
    const toRight = pos.value.x > window.innerWidth / 2
    await moveTo(toRight ? window.innerWidth + SIZE : -SIZE, pos.value.y, STROLL, false, 760, 1500)
  }
  homeRoute.value = HOME_ROUTE
  walkedOff.value = true
  clearTimeout(comeTimer)
}

// ── games: tag (he hops from tile to tile and the child catches him five times) and hide and seek (he hides on a tile, on any screen of the app, only his head
// can be seen). A game goes on when the child changes the screen: tag follows him, hide and seek is played through the whole app.
const HIDE_ROUTES = ['app-main', 'app-read', 'app-adventure', 'app-coloring', 'app-profile']

/** A game is over (won, stopped, found): he lives on where he is and walks home later. */
function finishGame() {
  game.value = ''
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
function beginGame(kind: 'tag' | 'hide') {
  closePanel()
  cancelPlan()
  hush()
  lambi.unpin()
  clearTimeout(returnTimer)
  returnPending = false
  clearTimeout(comeTimer)
  game.value = kind
  catches.value = 0
  hiding.value = false
  hideHint.value = ''
  hideRoute.value = ''
  act.value = 'idle'
  snack.value = null
  pose.value = 'winken'
}
async function startTag() {
  beginGame('tag')
  say(pickLine(REACT.tagStart![lang.value]), 4200)
  const mine = plan
  if (!(await wait(3000))) return
  await tagLoop(mine)
}
async function tagLoop(mine: number) {
  while (game.value === 'tag' && mine === plan) {
    const here = perch?.el
    const near = tiles().filter((t) => t.el !== here && screenY(t.sitY) > 100 && screenY(t.sitY) < window.innerHeight - 120 && Math.hypot(sitX(t, 0.5) - pos.value.x, t.sitY - pos.value.y) > 130)
    const t = near[Math.floor(Math.random() * near.length)]
    pose.value = 'sitzen'
    if (t) {
      await hopTo(t, randomFx(), 560)
    } else {
      // a page with hardly any tile: he hops to a free place on the screen
      perch = null
      const o = layerOrigin()
      const x = clampLeft(60 + Math.random() * (window.innerWidth - 120))
      const y = 170 + Math.random() * (window.innerHeight - 170 - 160) - o.top
      await moveTo(x, y, STROLL, true, 560)
    }
    if (mine !== plan) return
    await wait(Math.max(700, 1900 - catches.value * 260))
  }
}
function caught() {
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
  say(`${pickLine(REACT.tagCatch![lang.value])} ${pickLine(REACT.tagLeft![lang.value]).replace('{n}', left)}`, 1900)
}

async function startHide() {
  beginGame('hide')
  say(pickLine(REACT.hideStart![lang.value]), 3400)
  const mine = plan
  if (!(await wait(3600)) || mine !== plan) return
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
async function resumeGame() {
  const here = String(route.name ?? '')
  cancelPlan()
  const mine = plan
  if (game.value === 'tag') {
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
  }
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
    say(line, 3600)
    if (!(await wait(3800)) || mine !== plan) {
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
  if (modalOpen.value || document.visibilityState !== 'visible') return
  const now = Date.now()
  // told to stay: he does nothing but breathe
  if (pinned.value) return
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
  })
}
function onResize() {
  layerTop.value = layerOrigin().top
  syncPerch()
}

watch(
  () => [route.name, coloringMenuShown.value, lambi.enabled.value] as const,
  (now, before) => {
    const wasHere = placed.value && before && String(before[0] ?? '') === homeRoute.value && lambiMayWalkOn(before[0], !!before[1]) && !!before[2]
    lambi.setWalkScreen(walkScreen.value)
    cancelPlan()
    hush()
    panel.value = ''
    clearTimeout(comeTimer)
    lingering.value = false
    holding.value = false
    // switched off in the settings: the game is over
    if (!lambi.enabled.value) endGame(true)
    if (!active.value) return
    const here = String(route.name ?? '')
    if (!placed.value) {
      void firstAppear()
      return
    }
    // a game goes on over the screens (on the screens where he does not walk it waits)
    if (game.value) {
      clearTimeout(returnTimer)
      returnPending = false
      void resumeGame()
      return
    }
    // he is walking home after showing something: leaving this screen ends the trip (he is at the start screen now)
    if (returnPending) {
      clearTimeout(returnTimer)
      returnPending = false
      if (wasHere && !pinned.value && here !== homeRoute.value) void leave()
      homeRoute.value = HOME_ROUTE
      walkedOff.value = true
      if (here === HOME_ROUTE) void walkIn(false)
      return
    }
    if (here === homeRoute.value) {
      // he is on this screen: where he was (a guided arrival: he goes to his place and says what is here)
      if (arrivedSay.value) void settle()
      else if (walkedOff.value && !pinned.value) void wait(reduced() ? 100 : 700).then((ok) => {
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
    if (wasHere && !pinned.value) void leave()
    scheduleCome()
  }
)

onMounted(() => {
  // find out which of the new pictures exist (one after the other, so that the screen is not held up)
  NEW_POSES.forEach((p, i) => setTimeout(() => probeNewPose(p, () => poseVersion.value++), 400 + i * 120))
  lambi.setWalkScreen(walkScreen.value)
  sessionStart = Date.now()
  tickTimer = setInterval(tick, 500)
  window.addEventListener('scroll', onScroll, { passive: true, capture: true })
  window.addEventListener('resize', onResize)
  void firstAppear()
})
onBeforeUnmount(() => {
  cancelPlan()
  clearInterval(frameTimer)
  clearTimeout(comeTimer)
  clearTimeout(returnTimer)
  clearTimeout(bubbleTimer)
  clearTimeout(pressTimer)
  clearInterval(tickTimer)
  cancelAnimationFrame(scrollRaf)
  window.removeEventListener('scroll', onScroll, true)
  window.removeEventListener('resize', onResize)
})

// the layer
const visible = computed(() => placed.value && active.value && (String(route.name ?? '') === homeRoute.value || lingering.value) && !modalOpen.value)
const moverStyle = computed(() => ({ transform: `translate3d(${pos.value.x}px, ${pos.value.y}px, 0)`, transition: moveStyle.value, '--hop-ms': `${hopMs.value}ms` }))
const sparkle = prependBaseUrl('images/abenteuer/ui/sternglanz.webp')
const tourList = Object.entries(TOURS) as [TourId, (typeof TOURS)[TourId]][]
/** The words in the game pill: how many catches, or what to do while he hides (also on a screen where he is not). */
const pillText = computed(() => {
  if (game.value === 'tag') return ui.value.caught!.replace('{n}', String(catches.value)).replace('{total}', String(TAG_GOAL))
  if (hideHint.value) return hideHint.value
  return hiding.value && String(route.name ?? '') !== hideRoute.value ? ui.value.seekAway! : ui.value.seek!
})
const snackFood = computed(() => FOODS.find((f) => f.id === snack.value) ?? null)
</script>

<template lang="pug">
  //- the layer is part of the page (it scrolls with it); it is always there, and he is shown in it
  div(ref="layerEl" class="lg-layer" data-test="lambi-layer")
    transition(name="lg-appear")
      div(v-if="visible" class="lg" data-test="lambi")
        div(class="lg-mover" :style="moverStyle")
          div(class="lg-anchor")
            span(class="lg-shadow" :class="{ 'is-hop': act === 'hop' || act === 'bounce', 'is-held': holding }" aria-hidden="true")
            div(class="lg-arc" :class="{ 'is-hop': act === 'hop' }")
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
                span(class="lg-flip" :class="{ 'is-left': facing === -1 }")
                  img(class="lg-img" :class="[`is-${act}`, { 'is-held': holding, 'has-frames': (act === 'walk' && walkFrames) || (act === 'hop' && hopFrames) || (act === 'eat' && eatFrames) }]" :src="imgSrc" alt="" draggable="false" :style="{ height: SIZE + 'px' }")
            //- the snack in front of him: it gets smaller while he chews
            span(v-if="snackFood" class="lg-snack" :class="{ 'is-left': facing === -1 }" aria-hidden="true")
              img(v-if="!foodMissing[snackFood.id]" class="lg-snack-img" :src="prependBaseUrl(snackFood.image)" alt="" draggable="false" @error="foodMissing[snackFood.id] = true")
              span(v-else class="lg-snack-emoji") {{ snackFood.emoji }}
            img(v-for="n in 3" v-show="sparkles" :key="`${sparkles}-${n}`" :src="sparkle" alt="" class="lg-sparkle" :style="{ '--n': n }" aria-hidden="true")
            //- the stars over his head when he has been caught (or found)
            img(v-for="n in 7" v-show="stars" :key="`star-${stars}-${n}`" :src="sparkle" alt="" class="lg-star" :style="{ '--n': n }" aria-hidden="true")
            div(v-if="bubble" class="lg-bubble" :class="[`side-${bubbleSide}`, { below: bubbleBelow }]" role="status")
              p(class="lg-text") {{ bubble }}
              div(v-if="chips.length" class="lg-chips")
                button(v-for="c in chips" :key="c.key" type="button" class="lg-chip" @click.stop="c.run()") {{ c.label }}
  //- while a game is on: how it stands, and a way to stop it (on the screen, not in the page)
  div(v-if="active && game && !modalOpen" class="lg-pill" role="status" data-test="lambi-game")
    span(class="lg-pill-text") {{ pillText }}
    button(v-if="game === 'hide'" type="button" class="lg-pill-btn" @click="hideTip") {{ ui.hint }}
    button(v-if="game === 'hide'" type="button" class="lg-pill-btn" @click="giveUpHiding") {{ ui.giveUp }}
    button(v-else type="button" class="lg-pill-btn" @click="endGame()") {{ ui.stop }}
  //- the windows (they stay on the screen): the questions (buttons only), feeding, the way
  div(v-if="visible && panel" class="lg-sheet" :class="`is-${panel}`" role="dialog" :aria-label="ui.title" data-test="lambi-panel")
    button(type="button" class="lg-close" :aria-label="ui.close" @click="closePanel") ✕
    template(v-if="panel === 'ask'")
      h2(class="lg-h") {{ ui.title }}
      div(class="lg-suggest")
        button(v-for="s in SUGGESTIONS[lang]" :key="s" type="button" class="lg-sug" @click="ask(s)") {{ s }}
    template(v-else-if="panel === 'feed'")
      h2(class="lg-h") {{ ui.feedTitle }}
      div(class="lg-foods")
        button(v-for="f in FOODS" :key="f.id" type="button" class="lg-food" :data-test="`food-${f.id}`" @click="feed(f.id)")
          img(v-if="!foodMissing[f.id]" class="lg-food-img" :src="prependBaseUrl(f.image)" alt="" draggable="false" @error="foodMissing[f.id] = true")
          span(v-else class="lg-food-emoji" aria-hidden="true") {{ f.emoji }}
          span(class="lg-food-name") {{ ui[f.id] }}
    template(v-else-if="panel === 'play'")
      h2(class="lg-h") {{ ui.playTitle }}
      div(class="lg-tours")
        button(type="button" class="lg-tour" data-test="play-tag" @click="startTag") {{ ui.tag }}
        button(type="button" class="lg-tour" data-test="play-hide" @click="startHide") {{ ui.hide }}
        button(type="button" class="lg-tour" data-test="play-paint" @click="guideTo('malen')") {{ ui.paint }}
        button(type="button" class="lg-tour" data-test="play-adventure" @click="guideTo('abenteuer')") {{ ui.adventure }}
        button(type="button" class="lg-tour" data-test="play-stories" @click="guideTo('lesen')") {{ ui.stories }}
    template(v-else-if="panel === 'show'")
      h2(class="lg-h") {{ ui.where }}
      div(class="lg-tours")
        button(v-for="[id, t] in tourList" :key="id" type="button" class="lg-tour" :data-test="`tour-${id}`" @click="guideTo(id)") {{ t.label[lang] }}
</template>

<style lang="sass">
// (not scoped: the tab button he points at gets a ring from outside)
.lambi-ping
  animation: lambi-ping 0.9s ease-out 1

@keyframes lambi-ping
  0%
    box-shadow: 0 0 0 0 rgba(255, 196, 61, 0.9)
  100%
    box-shadow: 0 0 0 18px rgba(255, 196, 61, 0)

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

  &.is-eat
    animation: lg-chew 0.5s ease-in-out infinite

    &.has-frames
      animation: none

  &.is-bounce
    animation: lg-bounce 0.7s cubic-bezier(0.3, 0.7, 0.4, 1) 1

  &.is-pet
    animation: lg-pet 0.9s ease-in-out infinite

  // picked up: a little bigger, tilted, a shadow far below him
  &.is-held
    animation: lg-held 0.5s ease-in-out infinite
    filter: drop-shadow(0 14px 6px rgba(40, 30, 10, 0.3))

// the snack: at his hooves, in front of his mouth; it is eaten up while he chews (it shrinks in small bites)
.lg-snack
  position: absolute
  left: 62%
  bottom: 8px
  width: 34px
  height: 34px
  pointer-events: none
  transform-origin: 0 100%
  animation: lg-bite 3.4s steps(6, end) 1 forwards

  &.is-left
    left: auto
    right: 62%

.lg-snack-img,
.lg-snack-emoji
  display: block
  width: 34px
  height: 34px
  max-width: none
  object-fit: contain
  font-size: 1.9rem
  line-height: 34px
  text-align: center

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
  bottom: calc(100% + 6px)
  left: 50%
  transform: translateX(-50%)
  width: max-content
  max-width: min(240px, 70vw)
  box-sizing: border-box
  padding: 9px 13px
  border-radius: 16px
  border: 2px solid #1f3a5f
  background: #fffdf6
  color: #1f2a3a
  box-shadow: 0 4px 14px rgba(20, 24, 32, 0.22)
  pointer-events: auto
  animation: lg-fade 0.25s ease-out

  &::after
    content: ''
    position: absolute
    top: 100%
    left: 50%
    width: 12px
    height: 12px
    margin: -7px 0 0 -6px
    transform: rotate(45deg)
    background: #fffdf6
    border-right: 2px solid #1f3a5f
    border-bottom: 2px solid #1f3a5f

  &.below
    top: calc(100% + 6px)
    bottom: auto

    &::after
      top: auto
      bottom: 100%
      margin: 0 0 -7px -6px
      transform: rotate(225deg)

  &.side-left
    left: -10px
    transform: none

    &::after
      left: 40px

  &.side-right
    left: auto
    right: -10px
    transform: none

    &::after
      left: auto
      right: 36px

.lg-text
  margin: 0
  font-weight: 700
  font-size: 0.98rem
  line-height: 1.28
  text-align: center

.lg-chips
  display: flex
  flex-wrap: wrap
  gap: 6px
  justify-content: center
  margin-top: 8px

.lg-chip
  min-height: 40px
  padding: 0 12px
  border: 2px solid var(--lk-accent, #1d6a6a)
  border-radius: 999px
  background: #fff
  color: var(--lk-accent, #1d6a6a)
  font: inherit
  font-weight: 800
  font-size: 0.92rem
  cursor: pointer
  touch-action: manipulation

  &:active
    background: var(--lk-accent, #1d6a6a)
    color: #fff

// hide and seek: only his head and the upper body look over the edge of the tile (the part that is clipped cannot be tapped)
.lg-body.is-peek
  clip-path: inset(0 0 50% 0)

// the game pill: on the screen, under the header
.lg-pill
  position: fixed
  z-index: 47
  left: 50%
  top: calc(env(safe-area-inset-top, 0px) + 74px)
  transform: translateX(-50%)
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
.lg-sheet
  position: fixed
  z-index: 48
  left: 12px
  right: 12px
  max-width: 520px
  max-height: calc(100vh - 140px)
  overflow-y: auto
  margin: 0 auto
  box-sizing: border-box
  padding: 16px 14px 14px
  border-radius: 22px
  border: 2px solid #1f3a5f
  background: var(--lk-surface, #fffdf6)
  color: var(--lk-text, #1f2a3a)
  box-shadow: 0 14px 40px rgba(20, 24, 32, 0.35)
  pointer-events: auto
  animation: lg-fade 0.25s ease-out
  top: calc(env(safe-area-inset-top, 0px) + 12px)

.lg-close
  position: absolute
  top: 6px
  right: 8px
  width: 44px
  height: 44px
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)
  font-size: 1.1rem
  font-weight: 800
  cursor: pointer

.lg-h
  margin: 0 40px 10px 0
  font-size: 1.15rem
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

.lg-foods
  display: grid
  grid-template-columns: repeat(4, 1fr)
  gap: 8px

.lg-food
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 4px
  min-height: 92px
  padding: 8px 4px
  border: 2px solid var(--lk-line, #cfd6dd)
  border-radius: 16px
  background: #fff
  color: #1f2a3a
  font: inherit
  cursor: pointer
  touch-action: manipulation

  &:active
    border-color: var(--lk-accent, #1d6a6a)

.lg-food-img
  width: 44px
  height: 44px
  max-width: none
  object-fit: contain

.lg-food-emoji
  font-size: 2rem
  line-height: 1.2

.lg-food-name
  font-size: 0.8rem
  font-weight: 800

.lg-tours
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 8px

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

@keyframes lg-shadow
  0%, 100%
    transform: scale(1)
    opacity: 1
  50%
    transform: scale(0.6)
    opacity: 0.5

@keyframes lg-chew
  0%, 100%
    transform: scale(1, 1) rotate(0)
  50%
    transform: scale(1.025, 0.955) rotate(-1.5deg)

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

@keyframes lg-bite
  0%
    transform: scale(1) rotate(0)
    opacity: 1
  100%
    transform: scale(0.1) rotate(8deg)
    opacity: 0.2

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
  .lg-img.is-walk,
  .lg-img.is-eat,
  .lg-img.is-bounce,
  .lg-img.is-pet,
  .lg-arc.is-hop,
  .lg-shadow.is-hop,
  .lg-snack,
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
