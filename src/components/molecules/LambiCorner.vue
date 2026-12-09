<script setup lang="ts">
/**
 * Lamby where he does not walk about (Anton 3.12.2026): at the painting sheet, in the adventures, in the reader and on the start screens of the games he sits
 * quietly in a corner, as himself. At the painting sheet only when the child asks for him (a tile in the menu of the sheet, Anton 6.12.2026). A tap on him asks what he can do: explain the buttons (the child taps one, or lets him go through all of them; the thing he
 * speaks about is framed), say what the task is, or have a painting idea. He cheers when something goes well. He can be pushed to another place with a finger.
 * On the walking screens the roaming Lamby asks this component for the explaining ("explain this page"). Switched off, or in his stall, he is not there.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { CONTROLS, CORNER_UI, FALLBACK, SAID, TASKS, TUTORIAL, type Control, type LambiScene } from '@/data/lambiControls'
import { paintLines, PAINT_HELLO_SAID, PAINT_UI } from '@/data/lambiPaint'
import { ALONG_SAYS, ALONG_UI } from '@/data/lambiAlong'
import LambiQuestions from '@/components/molecules/LambiQuestions.vue'
import LambiSound from '@/components/atoms/LambiSound.vue'
import { storyPlaying } from '@/use/useStoryVoice'
import useTapAway from '@/use/useTapAway'
import { HELP_UI, areaForPage, type AreaId, type Question } from '@/data/lambiHelp'
import { REACT, UI } from '@/data/lambiTalk'
import { clipsFor, hushLambi, lambiMouth, lambiTalking, soundIsOn, speakLambi } from '@/use/useLambiVoice'
import { PAINTED_SAYS } from '@/data/lambiPlay'
import useChrome from '@/use/useChrome'
import useLambi from '@/use/useLambi'
import useUserName from '@/use/useUserName'
import { pickLine, toLang, withName } from '@/utils/lambiBrain'
import { tabButton } from '@/utils/tabButton'
import { heard } from '@/utils/lambiFresh'
import { newPoseUrl, oldPoseOf, oldPoseUrl, speakingPose, type NewPose } from '@/utils/lambyPoses'

const { locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const lambi = useLambi()
const { coloringMenuShown } = useChrome()
const { hasCustomName, userName } = useUserName()
const lang = computed(() => toLang(String(locale.value)))
const ui = computed(() => CORNER_UI[lang.value])

/** Bigger on a tablet. */
const SIZE = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) >= 600 ? 104 : 84
const STORE = 'lk-lambi-corner'
const OFFERED = 'lk-lambi-offered'

/** The corner screen he is on, or null: then he is not in a corner (the roaming Lamby may be there instead). */
const cornerScene = computed<LambiScene | null>(() => {
  const name = String(route.name ?? '')
  // (Anton 7.12.2026: she is on the start page; elsewhere only when asked: "come along", "adventure with Lamby", or called to the sheet)
  const along = lambi.follow.value || lambi.along.value
  if (name === 'app-coloring') {
    const asked = lambi.paintAsked.value || lambi.paintWithMe.value || (lambi.follow.value && !lambi.awayFromSheet.value)
    return lambi.sheet.value && !coloringMenuShown.value && asked ? 'sheet' : null
  }
  if (!along) return null
  if (name === 'app-adventure-stage') return 'stage'
  if (name === 'app-reader' || name === 'app-book-read' || name === 'app-book-preview') return 'reader'
  if (name === 'app-big-game' || (name.startsWith('app-family-') && name !== 'app-family')) return 'play'
  return null
})
/** The kind of the screen also where he walks about (for "explain this page"). */
const walkScene = computed<LambiScene>(() => {
  const name = String(route.name ?? '')
  if (name === 'app-main') return 'main'
  if (name === 'app-read') return 'read'
  if (name === 'app-adventure') return 'adventure'
  if (name === 'app-coloring') return 'coloring'
  if (name === 'app-profile') return 'profile'
  if (name === 'app-settings') return 'settings'
  if (name === 'app-gameroom') return 'games'
  if (name === 'app-family') return 'family'
  if (name === 'app-games-adventure' || name === 'app-games-stage') return 'gamelist'
  if (name === 'app-goodnight') return 'goodnight'
  if (name === 'app-jesus') return 'jesus'
  if (name === 'app-collection') return 'collection'
  return 'other'
})
const scene = computed<LambiScene>(() => cornerScene.value ?? walkScene.value)
/** What she can explain on this screen (a new thing only once its words are recorded). */
const controls = computed(() => CONTROLS[scene.value].filter((c) => !c.fresh || heard(c.say[lang.value], lang.value)))
const on = computed(() => lambi.enabled.value && !lambi.pinned.value)

type Mode = 'idle' | 'menu' | 'say' | 'explain' | 'ask'
const mode = ref<Mode>('idle')
const text = ref('')
const buttons = ref<{ key: string; label: string; run: () => void; kind?: 'main' | 'ask' | 'together' }[]>([])
/** The part of the app whose questions are shown (null: the parts). */
const area = ref<AreaId | null>(null)
/** A quiet word that goes away by itself and takes no touches (a cheer). */
const passing = ref(false)
const pose = ref<NewPose>('sitzen')
const hop = ref(false)
/** On the games: only at their start screens, never over the playing field. */
const free = ref(true)
/** A window of the app is open over the screen. */
const covered = ref(false)

let closer: ReturnType<typeof setTimeout> | undefined
let greeter: ReturnType<typeof setTimeout> | undefined
let tick: ReturnType<typeof setInterval> | undefined
let hopper: ReturnType<typeof setTimeout> | undefined

const shown = computed(() => on.value && !!cornerScene.value && free.value && !covered.value && mode.value !== 'explain' && mode.value !== 'ask')

// ── where he sits
interface Place {
  side: 'left' | 'right'
  /** Pixels from the foot of the screen to his feet. */
  up: number
}
const saved = ref<Partial<Record<LambiScene, Place>>>(readPlaces())
function readPlaces(): Partial<Record<LambiScene, Place>> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') as Partial<Record<LambiScene, Place>>
  } catch {
    return {}
  }
}
const auto = ref<Place>({ side: 'left', up: 90 })
const dragPos = ref<{ x: number; y: number } | null>(null)
const place = computed(() => saved.value[scene.value] ?? auto.value)
const maxUp = () => Math.max(8, window.innerHeight - SIZE - 70)

/** His own corner when the child has not moved him: out of the way of the tools. */
function autoPlace(): Place {
  const h = window.innerHeight
  const nav = document.querySelector<HTMLElement>('nav.z-bottom-nav')?.getBoundingClientRect()
  const foot = nav && nav.height > 0 && nav.top < h ? h - nav.top : 0
  if (scene.value === 'sheet') {
    const box = document.querySelector<HTMLElement>('.sh:not(.collapsed)')?.getBoundingClientRect()
    const bar = document.querySelector<HTMLElement>('.tb')
    const boxUp = box && box.height > 0 && box.width > window.innerWidth * 0.5 ? h - box.top + 4 : 12
    return { side: bar?.classList.contains('edge-left') ? 'right' : 'left', up: Math.round(boxUp) }
  }
  if (scene.value === 'reader') return { side: 'left', up: foot + 56 }
  // low in the corner, beside the pinned button in the middle: higher up he would sit on the words of a question
  return { side: 'right', up: foot + 2 }
}
const unitStyle = computed(() => {
  if (dragPos.value) return { left: `${dragPos.value.x - SIZE / 2}px`, top: `${dragPos.value.y - SIZE / 2}px` } as Record<string, string>
  const p = place.value
  return { [p.side]: '4px', bottom: `${Math.min(p.up, maxUp())}px` } as Record<string, string>
})
/** Pushed high up, his bubble hangs under him. */
const bubbleBelow = computed(() => window.innerHeight - place.value.up - SIZE < 250)

let press: { x: number; y: number; id: number } | null = null
let moved = false
function onDown(e: PointerEvent) {
  press = { x: e.clientX, y: e.clientY, id: e.pointerId }
  moved = false
  try {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  } catch {
    // (without it he still follows while the finger stays on him)
  }
}
function onMove(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return
  if (!moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 10) return
  moved = true
  quiet()
  dragPos.value = { x: e.clientX, y: e.clientY }
}
function onUp() {
  press = null
  const d = dragPos.value
  if (!d) return
  dragPos.value = null
  const next: Place = { side: d.x < window.innerWidth / 2 ? 'left' : 'right', up: Math.round(Math.max(8, Math.min(maxUp(), window.innerHeight - d.y - SIZE / 2))) }
  saved.value = { ...saved.value, [scene.value]: next }
  try {
    localStorage.setItem(STORE, JSON.stringify(saved.value))
  } catch {
    /* the place is simply not kept */
  }
}
function onTap() {
  if (moved) {
    moved = false
    return
  }
  const now = Date.now()
  taps = [...taps.filter((t) => now - t < 900), now]
  if (taps.length >= 3) {
    taps = []
    pet()
    return
  }
  // (also while he is saying something: the tap asks what he can do)
  if (mode.value === 'menu') {
    quiet()
    return
  }
  menu()
}
// she listens while a story is told at the reader (Anton 6.12.2026): she looks up, and when it is over after a good while she is glad for a moment
let listenSince = 0
let listenTimer: ReturnType<typeof setTimeout> | undefined
watch(storyPlaying, (playing) => {
  if (cornerScene.value !== 'reader' || mode.value !== 'idle') return
  clearTimeout(listenTimer)
  if (playing) {
    listenSince = Date.now()
    pose.value = 'blick'
    return
  }
  const long = listenSince > 0 && Date.now() - listenSince > 20000
  listenSince = 0
  if (!long || !shown.value) {
    pose.value = 'sitzen'
    return
  }
  hopOnce()
  listenTimer = setTimeout(() => mode.value === 'idle' && (pose.value = 'sitzen'), 1600)
})

let taps: number[] = []
let petter: ReturnType<typeof setTimeout> | undefined
/** Three quick taps: she closes her eyes and enjoys it. */
function pet() {
  quiet()
  say(pickLine(REACT.pet![lang.value]), 2800, [], true)
  pose.value = 'streicheln'
  hop.value = true
  clearTimeout(petter)
  petter = setTimeout(() => {
    hop.value = false
    pose.value = 'sitzen'
  }, 2400)
}

// ── what he says
function quiet() {
  hushLambi()
  clearTimeout(closer)
  mode.value = 'idle'
  passing.value = false
  buttons.value = []
  pose.value = 'sitzen'
}
/** A timer that closes a bubble must never close the explaining or the tour (Anton 10.12.2026: it vanished, and so did Lamby, after "Sound on"). */
function quietBubble() {
  if (mode.value === 'explain' || mode.value === 'ask') return
  quiet()
}
let lastSpoken = ''
function sayNow() {
  if (mode.value === 'menu' || !lastSpoken) return
  const heard = speakLambi([lastSpoken], lang.value)
  // in the explaining the words stay as long as the child wants: only the voice is switched on
  if (mode.value === 'explain') return
  clearTimeout(closer)
  closer = setTimeout(quietBubble, Math.max(6000, heard + 600))
}
function say(line: string, ms: number, withButtons: typeof buttons.value = [], isPassing = false, spoken = line) {
  clearTimeout(closer)
  lastSpoken = spoken
  const heard = speakLambi([spoken], lang.value)
  text.value = withName(line, hasCustomName.value ? userName.value : '')
  buttons.value = withButtons
  passing.value = isPassing
  mode.value = 'say'
  // never shorter than the recording
  closer = setTimeout(quietBubble, Math.max(ms, heard ? heard + 600 : 0))
}
/** She paints one field (the painting app does it); her words about it only when they are recorded. */
function paintField() {
  quiet()
  lambi.askPaintField()
  afterPainting()
}
/** She draws a little picture on the free sheet (the painting app does it with the chosen pen and colour). */
function draw() {
  quiet()
  lambi.askDraw()
  pose.value = 'stift'
  // her words come when the picture is done
  setTimeout(afterPainting, 4200)
}
function afterPainting() {
  if (mode.value !== 'idle') return
  pose.value = 'freuen'
  const line = PAINTED_SAYS[lang.value]
  if (clipsFor([line], lang.value).length) say(line, 3000, [], true)
  else setTimeout(() => mode.value === 'idle' && (pose.value = 'sitzen'), 1600)
}
function menu() {
  const s = scene.value
  // explaining first (Anton 5.12.2026), then the small ones
  const list: typeof buttons.value = [{ key: 'explain', kind: 'main', label: ui.value.explain, run: startExplain }]
  if (TASKS[s]) list.push({ key: 'task', label: ui.value.task, run: () => void task() })
  list.push({ key: 'ask', label: UI[lang.value].menuAsk!, run: () => openAsk(areaForPage(String(route.name ?? ''))) })
  if (s === 'sheet') {
    list.push({ key: 'idea', kind: 'together', label: ui.value.idea, run: idea })
    // she paints one empty field in the colour that is chosen (the painting app does it); only in a picture of a coloring book: a free sheet has no fields
    if (lambi.sheet.value?.page) list.push({ key: 'paint-field', kind: 'together', label: ui.value.paintField, run: paintField })
    // on an empty sheet she draws something to start with (Anton 6.12.2026: "Lamby soll auch malen können")
    else list.push({ key: 'draw', kind: 'together', label: ui.value.draw, run: draw })
    // asked for, so he can be sent away again
    list.push({ key: 'bye', label: ui.value.bye, run: () => (quiet(), lambi.sendAwayFromSheet()) })
  }
  // a tip in the game of a stage: she presses the game's own "Help me" (only when the game shows one right now)
  if (s === 'stage' && gameRuns() && helpButton()) list.push({ key: 'tip', kind: 'together', label: ui.value.tip, run: () => (quiet(), help()) })
  if (s === 'stage')
    list.push(
      lambi.along.value
        ? { key: 'alone', kind: 'together', label: ALONG_UI[lang.value].alone, run: () => (quiet(), lambi.setAlong(false)) }
        : { key: 'join', kind: 'together', label: ALONG_UI[lang.value].join, run: join }
    )
  clearTimeout(closer)
  buttons.value = list
  passing.value = false
  mode.value = 'menu'
  pose.value = 'winken'
  closer = setTimeout(quiet, 15000)
}

// ── coming along in the adventures: help after a while without success, gladness about the steps in between
/** So long without a step forward in a running game before he offers help (the games show their own "Help me" after 15 seconds without a finger). */
const HELP_AFTER = 30000
const HELP_AGAIN = 60000
const GLAD_EVERY = 12000
let waitingSince = 0
let offers = 0
let gladAt = 0
let gladTurn = 0
const gameRuns = () => scene.value === 'stage' && !!document.querySelector('.stage-hint--run')
/** The button "Help me" of the game that is played, when it shows one right now. */
const helpButton = () =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('.stage-card--game button')).find((b) => /^(hilf mir|hilfe|help me|help|ayúdame|ayuda)$/i.test((b.textContent ?? '').trim()) && !b.disabled)

function join() {
  quiet()
  lambi.setAlong(true)
  waitingSince = 0
  say(ui.value.along, 5000, [], true)
}
function help() {
  const button = helpButton()
  if (!button) {
    void task()
    return
  }
  button.click()
  pose.value = 'zeigen'
  say(ALONG_SAYS.watch[lang.value], 3500, [], true)
}
function watchGame() {
  if (!lambi.along.value || !gameRuns()) {
    waitingSince = 0
    offers = 0
    return
  }
  const now = Date.now()
  if (!waitingSince) {
    waitingSince = now
    return
  }
  if (offers >= 2 || mode.value !== 'idle' || !shown.value || storyPlaying.value) return
  if (now - waitingSince < (offers ? HELP_AGAIN : HELP_AFTER)) return
  offers++
  waitingSince = now
  pose.value = 'winken'
  say(ALONG_SAYS.offer[lang.value], 9000, [
    { key: 'help-yes', label: ALONG_UI[lang.value].yes, run: help },
    { key: 'help-no', label: ALONG_UI[lang.value].no, run: quiet }
  ])
}
/** A step forward in the game: the waiting starts again, and now and then he says so. */
function glad() {
  if (!lambi.along.value || lambi.waiting.value || storyPlaying.value) return
  const now = Date.now()
  waitingSince = now
  if (!shown.value || mode.value === 'menu' || now - gladAt < GLAD_EVERY) return
  gladAt = now
  hopOnce()
  say((gladTurn++ % 2 ? ALONG_SAYS.more : ALONG_SAYS.good)[lang.value], 1800, [], true)
}
function hopOnce() {
  pose.value = 'freuen'
  hop.value = true
  clearTimeout(hopper)
  hopper = setTimeout(() => (hop.value = false), 900)
}

// painting ideas
let ideaAt = 0
const lines = computed(() => paintLines(lambi.sheet.value?.page ?? null, lang.value))
function idea() {
  const line = lines.value[ideaAt % lines.value.length]!
  ideaAt++
  pose.value = 'stift'
  // (the greeting of a picture of a book names its title: for the ear there is a line without it)
  const named = !!lambi.sheet.value?.page?.title && line === lines.value[0]
  say(line, 20000, [{ key: 'more', label: PAINT_UI[lang.value].another, run: idea }], false, named ? PAINT_HELLO_SAID[lang.value] : line)
}

// ── explaining: the screen is covered with a clear pane, a tap on it asks "what is that?"
const frame = ref<{ left: number; top: number; width: number; height: number } | null>(null)
const talk = ref('')
const talkTop = ref(false)
/** The list of "show me everything", and where he is in it (-1: the child taps itself). */
const tour = ref<Control[]>([])
const tourAt = ref(-1)
/** Opened for one thing only ("what do I have to do?"). */
const single = ref(false)

function nodes(find: string): HTMLElement[] {
  if (find.startsWith('tab:')) {
    const el = tabButton(find.slice(4))
    return el ? [el] : []
  }
  return Array.from(document.querySelectorAll<HTMLElement>(find))
}
/** The first of them that can be seen (or scrolled to). */
function seen(find: string): HTMLElement | null {
  for (const el of nodes(find)) {
    const r = el.getBoundingClientRect()
    if (r.width < 4 || r.height < 4 || r.right < 4 || r.left > window.innerWidth - 4) continue
    if (el.closest('[aria-hidden="true"]') || getComputedStyle(el).visibility === 'hidden') continue
    // a slide that is next to the one that is shown is not seen, even when it lies inside the width of the screen
    const track = el.closest('.hero-track')?.getBoundingClientRect()
    if (track && (r.left + r.width / 2 < track.left || r.left + r.width / 2 > track.right)) continue
    return el
  }
  return null
}
const reachable = (c: Control) => !!seen(c.find) || (!!c.open && !!seen(c.open))

const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
let turn = 0
/** The tutorial is walking to another screen. */
let walking = false
/** Frames the thing and says what it is. Opens the folded bar first when that is needed. */
async function point(c: Control): Promise<boolean> {
  const mine = ++turn
  // a step of the tutorial on another screen: she goes there first (the change of screen must not end the tour)
  if (c.go && String(route.name ?? '') !== c.go) {
    walking = true
    try {
      await router.push({ name: c.go })
      await pause(900)
    } finally {
      walking = false
    }
    if (mine !== turn || mode.value !== 'explain') return false
  }
  if (c.open) {
    const opener = seen(c.open)
    if (opener) {
      opener.click()
      await pause(450)
    }
  }
  // a step of her tutorial without a thing on the screen: only her words
  if (!c.find) {
    frame.value = null
    talkTop.value = false
    explain(c.say[lang.value])
    return true
  }
  const el = seen(c.find)
  if (!el || mine !== turn || mode.value !== 'explain') return false
  const before = el.getBoundingClientRect()
  if (before.top < 0 || before.bottom > window.innerHeight) {
    el.scrollIntoView?.({ block: 'center', inline: 'nearest' })
    await pause(120)
    if (mine !== turn || mode.value !== 'explain') return false
  }
  show(el)
  const words = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  const template = c.say[lang.value]
  explain(template.replace('{text}', words), template.includes('{text}') ? SAID[lang.value].task : template)
  return true
}
function openExplain() {
  quiet()
  turn++
  mode.value = 'explain'
  lambi.setExplaining(true)
  frame.value = null
  tour.value = []
  tourAt.value = -1
  single.value = false
}
function startExplain() {
  openExplain()
  // at the sheet the folded tool bar is opened, so that every tool can be tapped and asked about
  if (scene.value === 'sheet') seen('.tb.collapsed .tb-tab')?.click()
  explain(ui.value.point)
  talkTop.value = false
}
async function task() {
  const found = (TASKS[scene.value] ?? []).find(reachable)
  if (!found) {
    startExplain()
    return
  }
  openExplain()
  single.value = true
  if (!(await point(found))) endExplain()
}
/** The words of an explanation, shown and heard. */
function explain(line: string, spoken = line) {
  talk.value = line
  lastSpoken = spoken
  speakLambi([spoken], lang.value)
}
function endExplain() {
  hushLambi()
  turn++
  if (mode.value === 'explain') mode.value = 'idle'
  lambi.setExplaining(false)
  frame.value = null
  tour.value = []
  tourAt.value = -1
  pose.value = 'sitzen'
}
function showAll() {
  tour.value = controls.value.filter((c) => reachable(c) && !(c.open && c.find === c.open))
  tourAt.value = -1
  void step()
}
async function step() {
  for (let i = tourAt.value + 1; i < tour.value.length; i++) {
    tourAt.value = i
    if (await point(tour.value[i]!)) return
    if (mode.value !== 'explain') return
  }
  endExplain()
}
/** No sentence of its own: the thing is framed and named by what stands on it. */
function describe(under: HTMLElement) {
  turn++
  const tappable = under.closest<HTMLElement>('button, a, [role="button"]')
  const box = tappable ?? under.closest<HTMLElement>('article, li, [class*="card"], [class*="tile"], [class*="panel"], h1, h2, h3, p')
  const title = box?.querySelector<HTMLElement>('h1, h2, h3, [class*="title"], [class*="name"]')
  const words = (box?.getAttribute('aria-label') || title?.textContent || box?.textContent || '').replace(/\s+/g, ' ').trim()
  const f = FALLBACK[lang.value]
  // (numbers and signs alone, like "2 / 3" of a row of pictures, name nothing)
  if (!box || !/\p{L}{3}/u.test(words)) {
    frame.value = null
    explain(f.empty)
    talkTop.value = false
    return
  }
  const short = words.length > 70 ? words.slice(0, words.lastIndexOf(' ', 70)) + ' …' : words
  show(box)
  explain((tappable ? f.tap : f.read).replace('{text}', short), SAID[lang.value][tappable ? 'tap' : 'read'])
}
/** The frame around a thing, and the words in the other half of the screen. */
function show(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  const pad = 5
  const left = Math.max(3, r.left - pad)
  const top = Math.max(3, r.top - pad)
  frame.value = { left, top, width: Math.min(window.innerWidth - 3, r.right + pad) - left, height: Math.min(window.innerHeight - 3, r.bottom + pad) - top }
  talkTop.value = r.top + r.height / 2 > window.innerHeight * 0.52
}

/** A tap on the clear pane: what is under the finger? */
function pick(e: MouseEvent) {
  const under = document.elementsFromPoint?.(e.clientX, e.clientY).find((el) => !el.closest('.lc-explain'))
  if (!under) return
  tour.value = []
  tourAt.value = -1
  single.value = false
  const hit = controls.value.find((c) => nodes(c.find).some((n) => n === under || n.contains(under)))
  if (!hit) {
    describe(under as HTMLElement)
    return
  }
  // (what was tapped can already be seen: nothing is opened first)
  void point({ ...hit, open: undefined })
}

// ── coming along
/** The window with the questions about the app. */
function openAsk(id: AreaId | null) {
  hushLambi()
  clearTimeout(closer)
  buttons.value = []
  area.value = id
  mode.value = 'ask'
}
function answer(question: Question) {
  const from = area.value
  pose.value = 'winken'
  say(question.a[lang.value], 14000, [{ key: 'more', label: UI[lang.value].another!, run: () => openAsk(from) }])
}

function offer() {
  if (!on.value || !cornerScene.value || !free.value || mode.value !== 'idle' || lambi.waiting.value || storyPlaying.value) return
  let offered: string[] = []
  try {
    offered = JSON.parse(localStorage.getItem(OFFERED) ?? '[]') as string[]
  } catch {
    offered = []
  }
  const s = cornerScene.value
  const taken = s === 'sheet' && lambi.paintWithMe.value
  // at the sheet he is only there when he was asked: he does not offer anything by himself
  if (!offered.includes(s) && s === 'stage') {
    try {
      localStorage.setItem(OFFERED, JSON.stringify([...offered, s]))
    } catch {
      /* he offers it again next time */
    }
    say(ui.value.along, 6000)
    if (taken) lambi.setPaintWithMe(false)
    return
  }
  // led here by him, or a picture of a coloring book is open: he says which one it is and has an idea
  if (s === 'sheet' && taken) {
    ideaAt = 0
    idea()
    clearTimeout(closer)
    closer = setTimeout(quiet, 16000)
    // led here by her: she stays at the sheet (the child can send her away); before she vanished after her idea and could not be asked for a picture
    lambi.stayAtSheet()
    lambi.setPaintWithMe(false)
  }
}
function arrive() {
  endExplain()
  quiet()
  ideaAt = 0
  clearTimeout(greeter)
  look()
  greeter = setTimeout(() => {
    look()
    offer()
  }, 1200)
}
/** What is on the screen right now: is there room for him, and where? */
function look() {
  covered.value = !!document.querySelector('.ac-menu, [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]')
  free.value = scene.value !== 'play' || !!document.querySelector('.fam-start, .gib')
  if (cornerScene.value && !dragPos.value) {
    const p = autoPlace()
    if (p.side !== auto.value.side || Math.abs(p.up - auto.value.up) > 1) auto.value = p
  }
}

watch(
  () => [route.fullPath, cornerScene.value, lambi.sheet.value?.key] as const,
  () => {
    // the tutorial walks through the screens: it goes on there
    if (walking) return
    void nextTick(arrive)
  }
)
// asked for at the painting sheet: he comes and opens his small menu
watch(
  () => lambi.askRequest.value,
  () => {
    if (!on.value) return
    void nextTick(() => {
      look()
      if (cornerScene.value === 'sheet') menu()
    })
  }
)
watch(
  () => lambi.explainRequest.value,
  () => on.value && startExplain()
)
// her tutorial: the same window, but the steps are fixed (the tab bar, then herself)
watch(
  () => lambi.tutorialRequest.value,
  () => {
    if (!on.value) return
    openExplain()
    tour.value = [...TUTORIAL]
    void step()
  }
)
// whenever the explaining is over (whatever ended it) the roaming Lamby is released: she never stays hidden behind a pane that is gone
watch(mode, (now, before) => {
  if (before === 'explain' && now !== 'explain') lambi.setExplaining(false)
})
watch(on, (v) => {
  if (!v) {
    endExplain()
    quiet()
  }
})
watch(
  () => lambi.cheered.value.n,
  () => {
    const kind = lambi.cheered.value.kind
    if (kind === 'part') {
      glad()
      return
    }
    if (!shown.value || mode.value === 'menu' || lambi.waiting.value || storyPlaying.value) return
    pose.value = kind === 'wrong' ? 'sitzen' : 'freuen'
    hop.value = kind !== 'wrong'
    clearTimeout(hopper)
    hopper = setTimeout(() => (hop.value = false), 900)
    say(kind === 'right' ? ui.value.right : kind === 'wrong' ? ui.value.wrong : ui.value.finished, 2600, [], true)
  }
)

/** A short tap somewhere else: his bubble goes away. */
const root = ref<HTMLElement | null>(null)
useTapAway(
  () => mode.value === 'menu' || mode.value === 'say',
  () => quiet(),
  (target) => !!root.value?.contains(target)
)

// the pictures: the new set where it is there, else the old one
const broken = ref<Record<string, boolean>>({})
const picture = (p: NewPose) => (broken.value[p] ? oldPoseUrl(oldPoseOf(p)) : newPoseUrl(p))
// while he is heard the mouth of the pose goes with the sound
const talking = (p: NewPose): NewPose => (lambiTalking.value ? (speakingPose(p, lambiMouth.value) ?? p) : p)
const cornerPose = computed<NewPose>(() => talking(pose.value))
const talkPose = computed<NewPose>(() => talking(frame.value ? 'zeigen' : 'winken'))

onMounted(() => {
  tick = setInterval(() => {
    look()
    watchGame()
  }, 500)
  arrive()
})
onBeforeUnmount(() => {
  hushLambi()
  clearInterval(tick)
  clearTimeout(closer)
  clearTimeout(greeter)
  clearTimeout(hopper)
  clearTimeout(petter)
  lambi.setExplaining(false)
})
</script>

<template lang="pug">
  div(ref="root" class="lc" :style="{ '--lc-size': SIZE + 'px' }")
    div(v-if="shown" class="lc-unit" :class="[`is-${place.side}`, { 'is-below': bubbleBelow, 'is-dragged': dragPos }]" :style="unitStyle" data-test="lambi-corner")
      button(
        type="button"
        class="lc-lamb"
        :class="{ 'is-hop': hop }"
        :aria-label="ui.name"
        :aria-expanded="mode === 'menu'"
        data-test="lambi-corner-body"
        @click="onTap"
        @pointerdown="onDown"
        @pointermove="onMove"
        @pointerup="onUp"
        @pointercancel="onUp"
        @contextmenu.prevent
      )
        img(:src="picture(cornerPose)" :class="{ 'is-left': place.side === 'right' }" alt="" draggable="false" @error="broken[cornerPose] = true")
      div(v-if="(mode === 'menu' || mode === 'say') && !dragPos" class="lc-bubble" :class="{ 'is-passing': passing }" role="status")
        p(v-if="mode === 'say'" class="lc-text") {{ text }}
        div(v-if="buttons.length" class="lc-row" :class="{ 'is-stack': mode === 'menu' }")
          button(v-for="b in buttons" :key="b.key" type="button" class="lc-btn" :class="b.kind ? `is-${b.kind}` : ''" :data-test="`corner-${b.key}`" @click="b.run()") {{ b.label }}
        div(v-if="!passing && (mode === 'menu' || !soundIsOn())" class="lc-foot")
          LambiSound(:lang="lang" @on="sayNow")
    //- the questions about the app (the same list as in the window of the roaming Lamby)
    div(v-if="mode === 'ask'" class="lc-sheet" role="dialog" :aria-label="HELP_UI[lang].ask" data-test="lambi-corner-ask")
      button(type="button" class="lc-sheet-close" :aria-label="ui.close" data-test="corner-ask-close" @click="quiet") ✕
      LambiQuestions(:lang="lang" :area="area" @update:area="area = $event" @ask="answer")
    //- explaining: a clear pane over the screen (nothing is pressed or painted by accident), the frame, and Lamby with his words
    div(v-if="mode === 'explain'" class="lc-explain" data-test="lambi-explain")
      div(class="lc-pane" :class="{ 'is-dim': !frame }" data-test="lambi-pane" @click="pick")
      div(v-if="frame" class="lc-frame" :style="{ left: frame.left + 'px', top: frame.top + 'px', width: frame.width + 'px', height: frame.height + 'px' }" aria-hidden="true")
      //- while the child is asked to tap, the words wait in the middle, over the paper: the buttons at the edges stay free
      div(class="lc-talk" :class="{ 'is-top': talkTop, 'is-middle': !frame }" role="status")
        img(class="lc-talk-lamb" :src="picture(talkPose)" alt="" draggable="false" @error="broken[talkPose] = true")
        div(class="lc-talk-box")
          p(class="lc-text" data-test="lambi-words") {{ talk }}
          div(class="lc-row")
            button(v-if="tourAt >= 0" type="button" class="lc-btn lc-btn--main" data-test="explain-next" @click="step") {{ ui.next }} ({{ tourAt + 1 }}/{{ tour.length }})
            button(v-else-if="!single" type="button" class="lc-btn lc-btn--main" data-test="explain-all" @click="showAll") {{ ui.all }}
            button(type="button" class="lc-btn lc-btn--quiet" data-test="explain-done" @click="endExplain") {{ ui.done }}
            LambiSound(:lang="lang" @on="sayNow")
</template>

<style scoped lang="sass">
.lc-unit
  position: fixed
  z-index: 70
  width: var(--lc-size)
  height: var(--lc-size)
  pointer-events: none

.lc-lamb
  pointer-events: auto
  display: block
  width: var(--lc-size)
  height: var(--lc-size)
  padding: 0
  border: 0
  background: transparent
  cursor: pointer
  touch-action: none
  -webkit-tap-highlight-color: transparent
  -webkit-touch-callout: none
  user-select: none
  -webkit-user-select: none

  img
    width: 100%
    height: 100%
    object-fit: contain
    object-position: 50% 100%
    display: block
    filter: drop-shadow(0 3px 3px rgba(30, 24, 10, 0.35))
    transform-origin: 50% 100%
    animation: lc-breathe 4.8s ease-in-out infinite

    &.is-left
      scale: -1 1

  &.is-hop img
    animation: lc-hop 0.9s ease-out 1

.is-dragged .lc-lamb img
  filter: drop-shadow(0 12px 6px rgba(30, 24, 10, 0.3))

.lc-bubble
  pointer-events: auto
  position: absolute
  bottom: calc(var(--lc-size) + 6px)
  width: max-content
  max-width: min(236px, calc(100vw - 16px))
  box-sizing: border-box
  padding: 9px 11px
  border: 1px solid rgba(31, 58, 95, 0.16)
  border-radius: 18px
  background: #fffdf8
  color: #1f2a3a
  box-shadow: 0 8px 24px -8px rgba(20, 24, 32, 0.3)

  .is-left &
    left: 0

  .is-right &
    right: 0

  .is-below &
    bottom: auto
    top: calc(var(--lc-size) + 6px)

  &.is-passing
    pointer-events: none

.lc-text
  margin: 0
  font-weight: 600
  font-size: 0.9rem
  line-height: 1.32

.lc-text + .lc-row
  margin-top: 8px

.lc-row
  display: flex
  flex-wrap: wrap
  align-items: center
  gap: 5px

  &.is-stack
    flex-direction: column
    align-items: stretch
    min-width: 176px

.lc-foot
  display: flex
  justify-content: flex-end
  margin-top: 6px

.lc-btn
  min-height: 34px
  padding: 0 12px
  border: 1px solid rgba(29, 106, 106, 0.28)
  border-radius: 999px
  background: #fff
  color: #175454
  font-family: inherit
  font-weight: 700
  font-size: 0.82rem
  cursor: pointer

.lc-btn.is-main, .lc-btn--main
  border-color: transparent
  background: #dff0ec

.lc-btn--quiet
  border-color: rgba(31, 58, 95, 0.18)
  color: #5d6678

.lc-explain
  position: fixed
  inset: 0
  z-index: 1200

.lc-pane
  position: absolute
  inset: 0

  &.is-dim
    background: rgba(15, 20, 30, 0.18)

.lc-frame
  position: absolute
  box-sizing: border-box
  border: 4px solid #ffc43d
  border-radius: 14px
  // everything around the framed thing steps back a little
  box-shadow: 0 0 0 100vmax rgba(15, 20, 30, 0.34), 0 0 14px 3px rgba(255, 196, 61, 0.9)
  pointer-events: none
  animation: lc-glow 1.1s ease-in-out infinite

.lc-talk
  position: absolute
  left: 8px
  right: 8px
  bottom: calc(14px + env(safe-area-inset-bottom, 0px))
  display: flex
  align-items: flex-end
  justify-content: center
  gap: 6px
  pointer-events: none

  &.is-top
    bottom: auto
    top: calc(14px + env(safe-area-inset-top, 0px))

  // over the middle of the screen, away from the tool bar at the side
  &.is-middle
    bottom: 38%
    top: auto
    left: 70px
    right: 70px

.lc-talk-lamb
  flex: none
  width: calc(var(--lc-size) + 8px)
  height: calc(var(--lc-size) + 8px)
  object-fit: contain
  object-position: 50% 100%
  filter: drop-shadow(0 3px 3px rgba(30, 24, 10, 0.4))

.lc-talk-box
  pointer-events: auto
  min-width: 0
  max-width: 340px
  max-height: 46vh
  overflow-y: auto
  padding: 11px 13px
  border: 1px solid rgba(31, 58, 95, 0.16)
  border-radius: 18px
  background: #fffdf8
  color: #1f2a3a
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.26)

.lc-btn.is-together
  border-color: rgba(184, 134, 11, 0.35)
  background: #fff6dc
  color: #5a4200

.lc-sheet
  position: fixed
  z-index: 60
  left: 10px
  right: 10px
  bottom: calc(env(safe-area-inset-bottom, 0px) + 12px)
  max-width: 460px
  max-height: min(80vh, calc(100vh - 90px))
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

.lc-sheet-close
  position: absolute
  top: 4px
  right: 8px
  width: 44px
  height: 44px
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)
  font-size: 1.1rem
  font-weight: 800
  cursor: pointer

@keyframes lc-breathe
  0%, 100%
    transform: scale(1)
  50%
    transform: scale(1.02, 1.035)

@keyframes lc-hop
  0%, 100%
    transform: translateY(0)
  30%
    transform: translateY(-22px)
  55%
    transform: translateY(0)
  72%
    transform: translateY(-9px)

@keyframes lc-glow
  0%, 100%
    border-color: #ffc43d
  50%
    border-color: #ff9f1c

@media (prefers-reduced-motion: reduce)
  .lc-lamb img, .lc-frame, .lc-lamb.is-hop img
    animation: none
</style>
