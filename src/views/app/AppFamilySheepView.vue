<script setup lang="ts">
/**
 * "Schafe im Stall" (id `sheep`, Plus; Anton 10.12.2026, renamed 12.12.2026): a board game of its own for two to four, on one device. The shepherds bring their
 * sheep home into their stone pens in the middle; the rules are in `utils/sheepGame.ts`. Course of every family game: title screen, players page
 * (names, the colour of one's sheep, Lamby, how many sheep), the game, the end. While it runs the game fills the whole display (Anton
 * 11.12.2026): the meadow behind everything, the way with round corners, the four stone pens in its middle, the die in its own place in the
 * lower corner (never on the board). The painted pieces lie in `images/familie/schafe/` (while one
 * is missing the board is drawn plain). All of it stays on the device.
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import MapTable from '@/components/molecules/map/MapTable.vue'
import MapToken from '@/components/molecules/map/MapToken.vue'
import FamilyButton from '@/components/molecules/family/FamilyButton.vue'
import FamilyCard from '@/components/molecules/family/FamilyCard.vue'
import FamilyChip from '@/components/molecules/family/FamilyChip.vue'
import FamilyBoardToast from '@/components/molecules/family/FamilyBoardToast.vue'
import FamilyBonusSlot from '@/components/molecules/family/FamilyBonusSlot.vue'
import FamilyDiceBox from '@/components/molecules/family/FamilyDiceBox.vue'
import FamilyTurnPlate from '@/components/molecules/family/FamilyTurnPlate.vue'
import FamilyGameBar from '@/components/molecules/family/FamilyGameBar.vue'
import FamilyLambiMate from '@/components/molecules/family/FamilyLambiMate.vue'
import FamilyLobby from '@/components/molecules/family/FamilyLobby.vue'
import FamilyPodium, { type FamilyPodiumRow } from '@/components/molecules/family/FamilyPodium.vue'
import FamilyStart from '@/components/molecules/family/FamilyStart.vue'
import { PREMIUM_TEASER, hasFeature, showUpsell } from '@/use/usePremium'
import useSfx from '@/use/useSfx'
import useFamilySave from '@/use/useFamilySave'
import { takeResume } from '@/use/useContinue'
import useLambiPlayer from '@/use/useLambiPlayer'
import useGameWins from '@/use/useGameWins'
import useBoardSpeed from '@/use/useBoardSpeed'
import useUserName from '@/use/useUserName'
import { prependBaseUrl } from '@/utils/function'
import fillScreen from '@/utils/fillScreen'
import { goBackToOrigin } from '@/utils/navBack'
import { BOT_THINK_MS, LAMBI_NAME, LAMBI_SEAT, isBotLevel, type BotLevel } from '@/utils/lambiBot'
import {
  GOAL,
  HOME_PATH,
  PEN,
  RING,
  SHEEP_CHOICES,
  SHEEP_PLAYERS_MAX,
  SHEEP_PLAYERS_MIN,
  afterRoll,
  botBlessing,
  botDecide,
  botMove,
  decide,
  homeCount,
  homeSpot,
  kindOf,
  move,
  movable,
  newSheepGame,
  pass,
  penSpot,
  progressOf,
  readSheepState,
  ringSpot,
  rivalsOn,
  rollDie6,
  sheepSpot,
  startField,
  waitSpot,
  swapDie,
  useBlessing,
  type SheepEvent,
  type SheepState,
  type SheepStep
} from '@/utils/sheepGame'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { play } = useSfx()
const { displayName, hasCustomName } = useUserName()
const lambiPlay = useLambiPlayer()
const wins = useGameWins()
const { fast, set: setFast, ms } = useBoardSpeed()
/** How long a sheep takes for one field (Anton 12.12.2026: they ran too fast). */
const STEP_MS = 430
const F = 'app.bigGames.sheepGame.'
const locked = computed(() => PREMIUM_TEASER && !hasFeature('family'))

const IMG = 'images/familie/schafe/'
/** The four colours of the sheep (the picture and the colour of its disc). */
const SKINS = [
  { image: prependBaseUrl(IMG + 'schaf-rot.webp'), color: '#d7263d' },
  { image: prependBaseUrl(IMG + 'schaf-blau.webp'), color: '#1e66f5' },
  { image: prependBaseUrl(IMG + 'schaf-gruen.webp'), color: '#2e9e44' },
  { image: prependBaseUrl(IMG + 'schaf-gelb.webp'), color: '#e0ae00' }
]
const art = {
  board: prependBaseUrl('images/familie/szenen/schafe.webp'),
  plain: prependBaseUrl('images/familie/brett/feld.webp'),
  start: prependBaseUrl('images/familie/brett/feld-start.webp'),
  spring: prependBaseUrl(IMG + 'feld-quelle.webp'),
  staff: prependBaseUrl(IMG + 'feld-stab.webp'),
  dove: prependBaseUrl(IMG + 'feld-taube.webp')
}
const missing = reactive<Record<string, boolean>>({})
/** The stone pen of every colour (the same order as the sheep). */
const PENS = ['rot', 'blau', 'gruen', 'gelb'].map((c) => prependBaseUrl(IMG + `gehege-${c}.webp`))

// ── the setup ──
type Phase = 'start' | 'lobby' | 'play' | 'result'
const phase = ref<Phase>('start')
const NAMES_KEY = 'lk-sheep-setup-v1'
const names = reactive<string[]>(['', '', '', ''])
const picks = ref<number[]>([0, 1, 2, 3])
const playerCount = ref(2)
const perSeat = ref<number>(3)

onMounted(() => {
  try {
    const s = JSON.parse(localStorage.getItem(NAMES_KEY) ?? 'null') as { names?: string[]; picks?: number[]; count?: number; per?: number } | null
    if (s) {
      s.names?.slice(0, 4).forEach((n, i) => (names[i] = typeof n === 'string' ? n : ''))
      if (Array.isArray(s.picks) && [...s.picks].sort().join() === '0,1,2,3') picks.value = s.picks
      if (Number.isInteger(s.count)) playerCount.value = Math.min(SHEEP_PLAYERS_MAX, Math.max(1, s.count!))
      if ((SHEEP_CHOICES as readonly number[]).includes(s.per ?? 0)) perSeat.value = s.per!
    }
  } catch {
    // the standard setup
  }
  if (!names[0] && hasCustomName.value) names[0] = displayName.value
  if (!lambiPlay.on.value && playerCount.value < SHEEP_PLAYERS_MIN) playerCount.value = SHEEP_PLAYERS_MIN
})
function saveSetup() {
  try {
    localStorage.setItem(NAMES_KEY, JSON.stringify({ names: names.map((n) => n.trim()), picks: picks.value, count: playerCount.value, per: perSeat.value }))
  } catch {
    // only until the app is closed
  }
}
function setNames(next: string[]) {
  for (let i = 0; i < 4; i++) names[i] = next[i] ?? ''
}
const maxPeople = computed(() => (lambiPlay.on.value ? SHEEP_PLAYERS_MAX - 1 : SHEEP_PLAYERS_MAX))
const minPeople = computed(() => (lambiPlay.on.value ? 1 : SHEEP_PLAYERS_MIN))
const people = computed(() => Math.min(maxPeople.value, Math.max(minPeople.value, playerCount.value)))

// ── the game ──
const game = ref<SheepState | null>(null)
/** Lamby's level in the round that runs (null = she does not play); she has the seat after the people. */
const lambiLevel = ref<BotLevel | null>(null)
const humans = ref(2)
const isHer = (seat: number) => !!lambiLevel.value && seat === humans.value
const nameOf = (seat: number) => (isHer(seat) ? LAMBI_NAME : names[seat]?.trim() || t('app.family.player', { n: seat + 1 }))
const skinOf = (seat: number) => SKINS[picks.value[seat] ?? seat]!
const cornerSkin = (corner: number) => {
  const seat = game.value?.seats.findIndex((x) => x.corner === corner) ?? -1
  return seat >= 0 ? skinOf(seat) : null
}

/** What the board shows (it runs behind the real state while a sheep walks). */
const shown = ref<number[][]>([])
const walking = ref(false)
const message = ref<SheepEvent | 'none' | ''>('')
const die = ref(0)
const spins = ref(0)
const rolling = ref(false)

const timers = new Set<ReturnType<typeof setTimeout>>()
function later(fn: () => void, ms: number) {
  const id = setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}
function stopTimers() {
  timers.forEach(clearTimeout)
  timers.clear()
}
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// ── keep playing ──
interface Snap {
  state: SheepState
  names: string[]
  picks: number[]
  per: number
  humans: number
  lambi: BotLevel | null
}
const keep = useFamilySave<Snap>('sheep')
const kept = computed(() => (keep.saved.value && readSheepState(keep.saved.value.state) ? keep.saved.value : null))
const resumeInfo = computed(() => {
  const s = kept.value
  if (!s) return ''
  const turn = s.state.turn
  const name = s.lambi && turn === s.humans ? LAMBI_NAME : s.names[turn]?.trim() || t('app.family.player', { n: turn + 1 })
  return t(F + 'turn', { name })
})
function persist() {
  const s = game.value
  if (!s || s.phase === 'over') return
  keep.save({ state: s, names: names.map((n) => n.trim()), picks: [...picks.value], per: perSeat.value, humans: humans.value, lambi: lambiLevel.value })
}

function copySteps(s: SheepState): number[][] {
  return s.seats.map((x) => [...x.sheep])
}
function begin(state: SheepState) {
  fillScreen(true)
  stopTimers()
  game.value = state
  shown.value = copySteps(state)
  walking.value = false
  rolling.value = false
  message.value = ''
  die.value = state.die
  phase.value = 'play'
  persist()
  botIfHers()
}
function start() {
  saveSetup()
  humans.value = people.value
  lambiLevel.value = lambiPlay.on.value ? lambiPlay.level.value : null
  begin(newSheepGame(humans.value + (lambiLevel.value ? 1 : 0), perSeat.value))
}
function resume() {
  const s = kept.value
  const state = s ? readSheepState(s.state) : null
  if (!s || !state) {
    keep.clear()
    return
  }
  setNames(s.names)
  picks.value = [...s.picks]
  perSeat.value = s.per
  humans.value = s.humans
  lambiLevel.value = isBotLevel(s.lambi) ? s.lambi : null
  playerCount.value = s.humans
  begin(state)
  void play('tap')
}

const herTurn = computed(() => !!game.value && isHer(game.value.turn))
const skill = () => lambiPlay.skillOf(lambiLevel.value ?? 'easy')

function roll(byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'roll' || rolling.value || walking.value || (herTurn.value && !byHer)) return
  rolling.value = true
  asked.value = null
  message.value = ''
  die.value = rollDie6()
  spins.value++
  void play('tap')
  later(
    () => {
      rolling.value = false
      void play('coin')
      const r = afterRoll(game.value!, die.value)
      game.value = r.state
      die.value = r.state.die
      if (r.events.includes('stuck')) message.value = 'none'
      persist()
      if (herTurn.value) botIfHers()
      else autoMove()
    },
    reduced() ? 150 : ms(1050)
  )
}

/** Only one sheep can walk and there is nothing to think about: it walks by itself. */
function autoMove() {
  const s = game.value
  if (!s || s.phase !== 'move' || s.seats[s.turn]!.blessings > 0 || s.alt > 0) return
  const options = movable(s)
  if (options.length === 1) later(() => go(options[0]!), ms(700))
}

/** The sheep of the one on turn walks, step by step on the board. */
function go(i: number, byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'move' || walking.value || rolling.value || (herTurn.value && !byHer)) return
  const seat = s.turn
  const from = s.seats[seat]!.sheep[i]!
  const r = move(s, i)
  if (r.state === s) return
  stopTimers()
  const after = r.state.seats[seat]!.sheep
  // which of two sheep on the same spot has walked
  const moved = after.findIndex((x, k) => x !== s.seats[seat]!.sheep[k])
  const k = moved >= 0 ? moved : i
  const to = after[k]!
  const path = from === PEN ? [to] : Array.from({ length: Math.max(0, to - from) }, (_, n) => from + n + 1)
  walking.value = true
  asked.value = null
  game.value = r.state
  persist()
  const step = reduced() ? 20 : ms(STEP_MS)
  path.forEach((steps, n) =>
    later(() => {
      shown.value = shown.value.map((list, j) => (j === seat ? list.map((x, m) => (m === k ? steps : x)) : list))
      void play('tap')
    }, (n + 1) * step)
  )
  later(() => settle(r, seat), (path.length + 1) * step + 120)
}

/** The walk is over (or nothing had to walk): the board shows the state, and the news. */
function settle(r: SheepStep, by: number = game.value?.turn ?? 0) {
  walking.value = false
  game.value = r.state
  shown.value = copySteps(r.state)
  const news = (['win', 'sent', 'spared', 'home', 'staff', 'dove', 'spring', 'out', 'comfort', 'again'] as SheepEvent[]).find((e) => r.events.includes(e))
  message.value = news ?? ''
  if (r.events.includes('home')) void play('familyRight')
  // Lamby comments on what happened (her lines are heard only when she is switched on)
  if (lambiLevel.value) {
    const hers = isHer(by)
    if (r.events.includes('home')) lambiPlay.feel(hers ? 'glad' : 'cheer')
    else if (hers && r.events.includes('dove')) lambiPlay.feel('glad')
    else if (hers && r.events.includes('sent')) lambiPlay.feel('glad')
  }
  persist()
  if (r.state.phase === 'over') {
    later(finish, 900)
    return
  }
  botIfHers()
}

function skip() {
  const s = game.value
  if (!s || s.phase !== 'move' || movable(s).length) return
  stopTimers()
  settle(pass(s), s.turn)
}
function blessingRoll(byHer = false) {
  const s = game.value
  if (!s || walking.value || (herTurn.value && !byHer)) return
  const next = useBlessing(s)
  if (next === s) return
  stopTimers()
  game.value = next
  message.value = ''
  persist()
  roll(byHer)
}
/** After a blessing: take the other of the two numbers. */
function pickDie() {
  const s = game.value
  if (!s || s.alt <= 0 || walking.value || rolling.value || herTurn.value) return
  const next = swapDie(s)
  if (next === s) return
  game.value = next
  die.value = next.die
  void play('tap')
  persist()
}
function choose(choice: 'send' | 'spare', byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'meet' || (herTurn.value && !byHer)) return
  const r = decide(s, choice)
  void play(choice === 'spare' ? 'familyRight' : 'tap')
  if (lambiLevel.value && !byHer && choice === 'spare') lambiPlay.feel('cheer')
  // (the child sends one of Lamby's sheep back: she is surprised)
  if (lambiLevel.value && !byHer && choice === 'send' && rivalsOn(s, s.meet!.field, s.turn).some(([j]) => isHer(j))) lambiPlay.feel('oops')
  settle(r, s.turn)
}

/** Lamby's turn: she rolls, thinks a moment and moves. */
function botIfHers() {
  const s = game.value
  if (!s || s.phase === 'over' || !herTurn.value) return
  later(() => {
    const now = game.value
    if (!now || !herTurn.value || walking.value || rolling.value) return
    if (now.phase === 'roll') roll(true)
    else if (now.phase === 'meet') choose(botDecide(now, skill()), true)
    else if (botBlessing(now, skill())) blessingRoll(true)
    else if (movable(now).length) go(botMove(now, skill()), true)
    else if (now.seats[now.turn]!.blessings > 0 && now.alt === 0) blessingRoll(true)
    else settle(pass(now), now.turn)
  }, ms(BOT_THINK_MS))
}

function finish() {
  const s = game.value
  if (!s || s.winner === null) return
  keep.clear()
  fillScreen(false)
  phase.value = 'result'
  void play('familyResult')
  wins.record('sheep', [nameOf(s.winner)])
  if (lambiLevel.value) {
    const hers = isHer(s.winner)
    lambiPlay.finish(hers ? 'lambi' : 'child', lambiLevel.value)
    lambiPlay.feel(hers ? 'glad' : 'cheer', 2600, hers ? 'iWon' : 'youWon')
  }
}

function leave() {
  stopTimers()
  fillScreen(false)
  walking.value = false
  rolling.value = false
  phase.value = 'start'
}
function goBack() {
  if (phase.value === 'lobby' || phase.value === 'result') {
    phase.value = 'start'
    return
  }
  goBackToOrigin(router, { name: 'app-family' })
}
onBeforeUnmount(() => {
  stopTimers()
  fillScreen(false)
  lambiPlay.calm()
})
// opened with a tap on "keep playing" somewhere else
onMounted(() => {
  if (takeResume('sheep') && !locked.value) resume()
})

// ── the board ──
const ringFields = Array.from({ length: RING }, (_, i) => i)
const at = (p: { x: number; y: number }) => ({ left: p.x + '%', top: p.y + '%' })
const boardEl = ref<HTMLElement | null>(null)
const aspect = ref(0.62)
let observer: ResizeObserver | undefined
const measure = (el: HTMLElement) => {
  if (el.clientWidth && el.clientHeight) aspect.value = el.clientWidth / el.clientHeight
}
watch(boardEl, (el) => {
  observer?.disconnect()
  if (!el) return
  measure(el)
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(() => measure(el))
  observer.observe(el)
})
onBeforeUnmount(() => observer?.disconnect())
const fieldImg = (i: number) => {
  const kind = kindOf(i)
  // (the start field of a corner nobody plays looks like any other field)
  return kind === 'plain' || (kind === 'start' && !startColor(i)) ? art.plain : art[kind]
}
const startColor = (i: number) => (kindOf(i) === 'start' ? cornerSkin(i / 8)?.color : undefined)
const corners = computed(() => game.value?.seats.map((x) => x.corner) ?? [])
/** The picture turns so that its entrance (painted at the bottom) faces the path that comes from its corner. */
function turnOf(corner: number): number {
  const pen = penSpot(corner, aspect.value)
  const from = ringSpot(startField(corner), aspect.value)
  // (percent of the height count `1 / aspect` of percent of the width)
  return Math.round((Math.atan2((from.y - pen.y) / aspect.value, from.x - pen.x) * 180) / Math.PI - 90)
}
const pens = computed(() => {
  const seats = game.value?.seats ?? []
  const used = seats.map((_, i) => picks.value[i] ?? i)
  const spare = [0, 1, 2, 3].filter((c) => !used.includes(c))
  return [0, 1, 2, 3].map((corner) => {
    const seat = seats.findIndex((x) => x.corner === corner)
    const colour = seat >= 0 ? used[seat]! : spare.shift()!
    return { corner, colour, taken: seat >= 0, turn: turnOf(corner) }
  })
})
const homeFields = computed(() => corners.value.flatMap((c) => Array.from({ length: HOME_PATH }, (_, i) => ({ key: `${c}-${i}`, spot: homeSpot(c, i, aspect.value), color: cornerSkin(c)?.color }))))
const canTap = computed(() => (game.value?.phase === 'move' && !herTurn.value && !walking.value && !rolling.value ? movable(game.value) : []))
const pieces = computed(() => {
  const s = game.value
  if (!s) return []
  const view: SheepState = { ...s, seats: s.seats.map((x, j) => ({ ...x, sheep: shown.value[j] ?? x.sheep })) }
  return view.seats.flatMap((x, seat) =>
    x.sheep.map((steps, i) => ({
      key: `${seat}-${i}`,
      seat,
      i,
      steps,
      spot: sheepSpot(view, seat, i, aspect.value),
      skin: skinOf(seat),
      // (a sheep standing on the same spot as a movable one can be tapped too)
      tap: seat === s.turn && canTap.value.some((k) => s.seats[seat]!.sheep[k] === steps)
    }))
  )
})

const barPlayers = computed(() =>
  (game.value?.seats ?? []).map((x, i) => ({
    name: nameOf(i),
    score: `${homeCount(x)}/${x.sheep.length}`,
    index: isHer(i) ? LAMBI_SEAT : i,
    image: skinOf(i).image,
    color: skinOf(i).color,
    turn: game.value?.turn === i
  }))
)
const turnSeat = computed(() => game.value?.turn ?? 0)
const blessings = computed(() => game.value?.seats[turnSeat.value]?.blessings ?? 0)
/** After a blessing: the two numbers to choose from. */
const choice = computed(() => (game.value && game.value.alt > 0 && game.value.phase === 'move' && !herTurn.value && !walking.value && !rolling.value ? { now: game.value.die, other: game.value.alt } : null))
const faceOf = (n: number) => prependBaseUrl(`images/familie/wuerfel6/${n}.webp`)
const MESSAGE_KEY: Record<string, string> = { none: 'none', out: 'evOut', staff: 'evStaff', dove: 'evDove', spring: 'evSpring', home: 'evHome', sent: 'evSent', spared: 'evSpared', comfort: 'evComfort', again: 'evAgain' }
const messageText = computed(() => (MESSAGE_KEY[message.value] ? t(F + MESSAGE_KEY[message.value]) : ''))
/** What has just happened is a short note on the board; `tip` is the explanation of the blessing (a tap on its place). */
const toastN = ref(0)
const tip = ref('')
watch(message, (m) => {
  tip.value = ''
  if (m) toastN.value++
})
const toastText = computed(() => tip.value || messageText.value)
const toastImg = computed(() => {
  if (tip.value || ['dove', 'spared', 'comfort'].includes(message.value)) return art.dove
  return message.value === 'staff' ? art.staff : message.value === 'spring' ? art.spring : ''
})
function blessInfo() {
  tip.value = t(F + 'blessInfo')
  toastN.value++
}
/** The blessing has a fixed place beside the die: grey (none), there (not usable now), golden (tap it now). */
const canBless = computed(() => !!game.value && game.value.phase === 'move' && game.value.alt === 0 && blessings.value > 0 && !herTurn.value && !walking.value && !rolling.value)
const slotState = computed<'none' | 'have' | 'ready'>(() => (blessings.value <= 0 ? 'none' : canBless.value ? 'ready' : 'have'))
const slotSub = computed(() => (slotState.value === 'none' ? t(F + 'slotNone') : slotState.value === 'ready' ? t(F + 'slotReady') : herTurn.value ? '' : t(F + 'slotHave')))
const rollReady = computed(() => !!game.value && game.value.phase === 'roll' && !herTurn.value && !walking.value && !rolling.value)
/** The ONE instruction of the one on turn: always what to do now. */
const prompt = computed(() => {
  const s = game.value
  if (!s || herTurn.value) return ''
  if (rolling.value) return t(F + 'rolling')
  if (walking.value) return ''
  if (s.phase === 'roll') return t(F + 'roll')
  if (s.phase === 'meet') return t(F + 'meetHint')
  if (s.phase !== 'move') return ''
  if (choice.value) return t(F + 'pickTwo')
  if (!movable(s).length) return t(F + (blessings.value > 0 ? 'stuckBless' : 'stuck'))
  return t(F + (blessings.value > 0 ? 'pickOrBless' : 'pick'))
})
const stuck = computed(() => !!game.value && game.value.phase === 'move' && !movable(game.value).length && !herTurn.value && !rolling.value)
const meetName = computed(() => {
  const s = game.value
  if (!s?.meet) return ''
  const rival = rivalsOn(s, s.meet.field, s.turn)[0]
  return rival ? nameOf(rival[0]) : ''
})

// ── the end ──
const rows = computed<FamilyPodiumRow[]>(() => {
  const s = game.value
  if (!s) return []
  const order = s.seats.map((x, seat) => ({ seat, home: homeCount(x), far: progressOf(x) })).sort((a, b) => (a.seat === s.winner ? -1 : b.seat === s.winner ? 1 : b.home - a.home || b.far - a.far))
  return order.map((o, k) => ({
    rank: k + 1,
    name: nameOf(o.seat),
    score: t(F + 'inFold', { n: o.home, total: s.seats[o.seat]!.sheep.length }),
    index: isHer(o.seat) ? LAMBI_SEAT : o.seat,
    image: skinOf(o.seat).image,
    color: skinOf(o.seat).color
  }))
})
const headline = computed(() => t('app.family.winner', { name: game.value && game.value.winner !== null ? nameOf(game.value.winner) : '' }))
/** The three signs on the way (Anton 11.12.2026: they must be explained). */
const SIGNS = ['spring', 'staff', 'dove'] as const
type Sign = (typeof SIGNS)[number]
const isSign = (kind: string): kind is Sign => (SIGNS as readonly string[]).includes(kind)
/** The sign the child has tapped: its meaning stands above the board for a moment. */
const asked = ref<Sign | null>(null)
let askedTimer: ReturnType<typeof setTimeout> | undefined
function explain(i: number) {
  const kind = kindOf(i)
  if (!isSign(kind)) return
  clearTimeout(askedTimer)
  asked.value = asked.value === kind ? null : kind
  void play('tap')
  if (asked.value) askedTimer = setTimeout(() => (asked.value = null), 6000)
}
onBeforeUnmount(() => clearTimeout(askedTimer))
const rules = computed(() => [1, 2, 3, 4, 5].map((n) => t(F + `rule${n}`)))
defineExpose({ phase, game, roll, go, choose, skip, blessingRoll, pickDie, start, GOAL })
</script>

<template lang="pug">
  MapTable(:class="{ 'sh-full': phase === 'play' }" title="" game="sheep" @back="goBack")
    FamilyLambiMate(v-if="!locked && phase === 'result'")
    div(class="sh" data-test="sheep-game")
      FamilyStart(v-if="locked" game="sheep" :name="t(F + 'hub')" :tagline="t(F + 'hubSub')" @play="showUpsell('family')")
        template(v-slot:extra)
          FamilyButton(quiet @click="showUpsell('family')") {{ t('app.family.lockedButton') }}

      FamilyStart(
        v-else-if="phase === 'start'"
        game="sheep"
        :name="t(F + 'hub')"
        :tagline="t(F + 'hubSub')"
        :resume-info="resumeInfo"
        @play="phase = 'lobby'"
        @resume="resume"
      )
        template(v-slot:rules)
          ol(class="sh-rules")
            li(v-for="(r, i) in rules" :key="i") {{ r }}
          h3(class="sh-signs-head") {{ t(F + 'signs') }}
          ul(class="sh-signs")
            li(v-for="kind in SIGNS" :key="kind")
              img(:src="art[kind]" alt="" draggable="false")
              span {{ t(F + 'info_' + kind) }}
          span(class="sh-fine") {{ t(F + 'signTap') }}

      FamilyLobby(
        v-else-if="phase === 'lobby'"
        game="sheep"
        :lambi="true"
        :count="people"
        :names="names"
        :min="minPeople"
        :max="maxPeople"
        :skins="SKINS"
        :picks="picks"
        :hint="t(F + 'colorHint')"
        @update:count="playerCount = $event"
        @update:names="setNames"
        @update:picks="picks = $event"
        @go="start"
      )
        template(v-slot:settings)
          FamilyCard(:title="t(F + 'sheepHead')")
            div(class="sh-chips" role="radiogroup" :aria-label="t(F + 'sheepHead')")
              FamilyChip(v-for="n in SHEEP_CHOICES" :key="n" round :selected="perSeat === n" :data-test="`sheep-per-${n}`" @click="perSeat = n") {{ n }}
            span(class="sh-fine") {{ t(F + 'sheepFine') }}
          FamilyCard(:title="t('app.bigGames.familyFlow.speedHead')")
            div(class="sh-chips" role="radiogroup" :aria-label="t('app.bigGames.familyFlow.speedHead')")
              FamilyChip(:selected="!fast" data-test="speed-normal" @click="setFast(false)") {{ t('app.bigGames.familyFlow.speedNormal') }}
              FamilyChip(:selected="fast" data-test="speed-fast" @click="setFast(true)") {{ t('app.bigGames.familyFlow.speedFast') }}

      div(v-else-if="phase === 'play' && game" class="sh-screen" data-test="sheep-screen")
        img(v-if="!missing.board" class="sh-bg" :src="art.board" alt="" draggable="false" @error="missing.board = true")
        FamilyGameBar(class="sh-bar" game="sheep" compact :title="t(F + 'hub')" :players="barPlayers" :leave-text="t('app.bigGames.familyFlow.leaveKept')" @leave="leave")
        FamilyLambiMate(v-if="lambiLevel" docked :thinking="herTurn && !walking")

        //- whose turn it is and the ONE thing to do now (what has just happened is a note on the board, the blessing has its place below)
        FamilyTurnPlate(
          :name="t(F + 'turn', { name: nameOf(game.turn) })"
          :index="herTurn ? LAMBI_SEAT : game.turn"
          :image="skinOf(game.turn).image"
          :color="skinOf(game.turn).color"
          :hint="prompt"
          :thinking="herTurn && !walking && !rolling && game.phase !== 'meet'"
          :yours="!herTurn"
        )
          template(v-if="asked" v-slot:default)
            span(class="sh-asked" data-test="sheep-sign")
              img(:src="art[asked]" alt="" draggable="false")
              span {{ t(F + 'info_' + asked) }}

        div(ref="boardEl" class="sh-board" data-test="sheep-board" :style="{ '--walk': Math.round(ms(STEP_MS) * 0.9) + 'ms', '--pen': aspect >= 1 ? '16cqh' : 'min(27cqmin, 24cqh - 12cqw)' }")
          FamilyBoardToast(:text="toastText" :n="toastN" :image="toastImg")
          //- the four stone pens in the middle
          span(v-for="pen in pens" :key="'pen' + pen.corner" :class="['sh-pen', { 'is-empty': !pen.taken }]" :style="{ ...at(penSpot(pen.corner, aspect)), '--c': SKINS[pen.colour].color }" :data-test="`sheep-pen-${pen.corner}`")
            img(v-if="!missing['pen' + pen.colour]" :src="PENS[pen.colour]" :style="{ transform: `rotate(${pen.turn}deg)` }" alt="" draggable="false" @error="missing['pen' + pen.colour] = true")
          //- where the sheep of a corner wait before they come out
          span(v-for="c in corners" :key="'wait' + c" :class="['sh-wait', { 'is-wide': aspect >= 1 }]" :style="{ ...at(waitSpot(c, aspect)), '--c': cornerSkin(c)?.color }")
          span(v-for="h in homeFields" :key="'h' + h.key" class="sh-homefield" :style="{ ...at(h.spot), '--c': h.color, backgroundImage: `url(${art.plain})` }")
          component(:is="isSign(kindOf(i)) ? 'button' : 'span'" v-for="i in ringFields" :key="'f' + i" :type="isSign(kindOf(i)) ? 'button' : undefined" :aria-label="isSign(kindOf(i)) ? t(F + 'info_' + kindOf(i)) : undefined" :class="['sh-field', 'is-' + kindOf(i), { 'has-color': !!startColor(i) }]" :style="{ ...at(ringSpot(i, aspect)), '--c': startColor(i) }" :data-test="`sheep-field-${i}`" @click="explain(i)")
            img(v-if="!missing[kindOf(i)]" :src="fieldImg(i)" alt="" draggable="false" @error="missing[kindOf(i)] = true")
          button(
            v-for="p in pieces"
            :key="p.key"
            type="button"
            :class="['sh-sheep', { 'can-move': p.tap, 'is-turn': p.seat === game.turn, 'is-home': p.steps >= GOAL, 'is-waiting': p.steps < 0 }]"
            :style="{ ...at(p.spot), '--c': p.skin.color, zIndex: p.tap ? 30 : p.seat === game.turn ? 20 : 10 }"
            :disabled="!p.tap"
            :aria-label="nameOf(p.seat)"
            :data-test="`sheep-${p.seat}-${p.i}`"
            @click="go(p.i)"
          )
            img(:src="p.skin.image" alt="" draggable="false")

          //- no sheep can walk: plain in the middle
          div(v-if="stuck && !walking && !choice" class="sh-meet" data-test="sheep-stuck")
            strong {{ t(F + 'none') }}
            FamilyButton(data-test="sheep-next" @click="skip") {{ t(F + 'next') }}
          div(v-if="game.phase === 'meet' && !herTurn && !walking" class="sh-meet" data-test="sheep-meet")
            strong {{ t(F + 'meetHead', { name: meetName }) }}
            FamilyButton(data-test="sheep-spare" @click="choose('spare')") {{ t(F + 'spare') }}
            FamilyButton(quiet data-test="sheep-send" @click="choose('send')") {{ t(F + 'send') }}

        //- below the board, always the same: Lamby (left), the blessing in its fixed place, the die in its corner (right)
        div(:class="['sh-foot', { 'has-lamby': !!lambiLevel }]")
          div(class="sh-mid")
            div(v-if="choice" class="sh-pick" data-test="sheep-pick" role="group" :aria-label="t(F + 'pickHead')")
              button(type="button" class="sh-pickdie is-chosen" data-test="sheep-pick-now" :aria-pressed="true")
                img(:src="faceOf(choice.now)" alt="" draggable="false")
                span {{ t(F + 'pickTaken') }}
              button(type="button" class="sh-pickdie" data-test="sheep-pick-other" :aria-pressed="false" @click="pickDie")
                img(:src="faceOf(choice.other)" alt="" draggable="false")
                span {{ t(F + 'pickOther') }}
            FamilyBonusSlot(v-else :images="[art.dove]" :count="blessings" :title="t(F + 'slotTitle')" :sub="slotSub" :state="slotState" data-test="sheep-blessing" @use="blessingRoll()" @info="blessInfo")
          FamilyDiceBox(:values="[die]" :spins="spins" :fast="fast" :ready="rollReady" :label="t(F + 'rollCap')" :caption="t(F + 'rollCap')" @roll="roll()")

      FamilyPodium(v-else-if="phase === 'result'" game="sheep" :headline="headline" :rows="rows" :winner-index="rows[0]?.index" @again="start" @change="phase = 'lobby'" @exit="goBackToOrigin(router, { name: 'app-family' })")
        template(v-slot:extra)
          FamilyCard(compact)
            span(class="sh-verse") „{{ t(F + 'verse') }}“
            span(class="sh-fine") {{ t(F + 'verseRef') }}
</template>

<style scoped lang="sass">
.sh
  display: flex
  flex-direction: column
  gap: 16px
  min-height: 100%
  max-width: 60rem
  margin: 0 auto
  padding: 6px 0 24px

.sh-rules
  display: grid
  gap: 8px
  width: 100%
  margin: 0
  padding: 0 0 0 1.4em
  list-style: decimal
  text-align: left
  font-size: 1.02rem
  font-weight: 600
  line-height: 1.35

.sh-signs-head
  margin: 8px 0 0
  font-size: 1.1rem
  font-weight: 800
  text-align: center

.sh-signs
  display: grid
  gap: 10px
  width: 100%
  margin: 0
  padding: 0
  list-style: none

  li
    display: flex
    align-items: center
    gap: 12px
    text-align: left
    font-size: 1rem
    font-weight: 600
    line-height: 1.3

  img
    flex: none
    width: 48px
    height: 48px

.sh-asked
  display: flex
  align-items: center
  gap: 8px
  color: var(--fam-ink)
  font-size: 0.95rem
  font-weight: 700
  line-height: 1.2
  text-align: left

  img
    flex: none
    width: 36px
    height: 36px

.sh-chips
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 14px

.sh-fine
  display: block
  color: var(--fam-muted)
  font-size: 1rem
  font-weight: 600
  line-height: 1.3
  text-align: center

// ── the running game fills the display (the body of the table is lifted over its head for it) ──
.sh-full :deep(.mt-body)
  z-index: 5

.sh-screen
  position: fixed
  inset: 0
  z-index: 10
  display: flex
  flex-direction: column
  overflow: hidden
  background: #b9d98f

.sh-bg
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  object-fit: cover
  pointer-events: none

// (above everything of the game: the question "End the game?" opens inside this bar and must never lie under the die)
.sh-bar
  position: relative
  z-index: 100
  flex: none

// the meadow with its way takes all the room between the words above and the die below
.sh-board
  position: relative
  flex: 1
  min-height: 0
  width: 100%
  max-width: 60rem
  margin: 0 auto
  container-type: size

.sh-pen, .sh-wait, .sh-homefield, .sh-field, .sh-sheep
  position: absolute
  transform: translate(-50%, -50%)

// a stone pen: its picture, turned to its corner
.sh-pen
  width: var(--pen)
  aspect-ratio: 1

  img
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 4px 6px rgba(40, 30, 0, 0.35))

  &.is-empty
    opacity: 0.7

// the little meadow where sheep wait, in the colour of their shepherd
.sh-wait
  width: 30cqmin
  height: 11cqmin
  border-radius: 999px
  background: color-mix(in srgb, var(--c) 30%, transparent)
  box-shadow: 0 0 0 2.5px color-mix(in srgb, var(--c) 75%, transparent)

  // beside the way on a wide screen: standing instead of lying
  &.is-wide
    width: 11cqmin
    height: 36cqmin

.sh-field
  width: 7.6cqmin
  aspect-ratio: 1
  display: block
  padding: 0
  border: 0
  border-radius: 50%
  background: #f6e2b3
  box-shadow: 0 1px 3px rgba(60, 40, 0, 0.45)

  img
    display: block
    width: 100%
    height: 100%
    border-radius: 50%
    object-fit: cover

  // a sign can be tapped (a little around it counts too)
  &.is-spring, &.is-staff, &.is-dove
    width: 8.4cqmin
    cursor: pointer

    &::after
      content: ''
      position: absolute
      inset: -22%
      border-radius: 50%

  &.has-color
    box-shadow: 0 0 0 3px var(--c), 0 1px 3px rgba(60, 40, 0, 0.45)

// the own way inward: the same painted stone, with a thick rim in the colour of the shepherd
.sh-homefield
  box-sizing: border-box
  width: 7.4cqmin
  aspect-ratio: 1
  border: 3px solid var(--c)
  border-radius: 50%
  background: #f6e2b3 center / cover
  box-shadow: 0 1px 3px rgba(60, 40, 0, 0.45)

.sh-sheep
  width: 12.5cqmin
  aspect-ratio: 1
  padding: 0
  border: 0
  background: transparent
  transition: left var(--walk, 0.38s) linear, top var(--walk, 0.38s) linear

  img
    display: block
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 2px 3px rgba(30, 20, 0, 0.45))
    pointer-events: none

  &:disabled
    pointer-events: none

  &.is-home, &.is-waiting
    width: 11cqmin

  &.can-move
    cursor: pointer

    // a bright ring: this one can walk
    &::before
      content: ''
      position: absolute
      inset: -6%
      border: 3px solid #fff
      border-radius: 50%
      box-shadow: 0 0 0 3px var(--c), 0 0 12px 4px rgba(255, 255, 255, 0.95)

@media (prefers-reduced-motion: no-preference)
  .sh-sheep.can-move img
    animation: sh-hop 0.8s ease-in-out infinite

@keyframes sh-hop
  50%
    transform: translateY(-12%)

// below the board: Lamby has her place on the left (when she plays), the die its corner on the right, the blessing between them
.sh-foot
  position: relative
  z-index: 7
  flex: none
  display: flex
  align-items: center
  gap: 8px
  box-sizing: border-box
  width: 100%
  max-width: 60rem
  margin: 0 auto
  // (always the same height: the board must not jump)
  height: 112px
  padding: 4px max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))

  &.has-lamby
    padding-left: 112px

.sh-mid
  flex: 1
  min-width: 0
  display: flex
  align-items: center
  justify-content: center
  container-type: inline-size

// after a blessing: both numbers side by side, the one that is taken is lit
.sh-pick
  display: flex
  align-items: center
  justify-content: center
  gap: 6px
  padding: 4px 6px
  border-radius: 18px
  background: color-mix(in srgb, var(--fam-card) 94%, transparent)
  box-shadow: var(--fam-shadow)

.sh-pickdie
  display: flex
  flex-direction: column
  align-items: center
  gap: 2px
  padding: 4px 5px
  border: 3px solid transparent
  border-radius: 14px
  background: transparent
  color: var(--fam-ink)
  font: inherit
  font-size: 0.74rem
  font-weight: 800
  line-height: 1.1
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  img
    flex: none
    width: 44px
    height: 44px
    border-radius: 9px
    object-fit: cover
    box-shadow: 0 3px 6px rgba(40, 30, 0, 0.35)

  &.is-chosen
    border-color: var(--fam-gold)
    background: color-mix(in srgb, var(--fam-gold) 30%, transparent)
    cursor: default

.sh-meet
  position: absolute
  z-index: 60
  left: 50%
  top: 50%
  transform: translate(-50%, -50%)
  display: flex
  flex-direction: column
  align-items: center
  gap: 10px
  box-sizing: border-box
  width: min(86cqw, 22rem)
  padding: 16px
  border: 2px solid var(--fam-gold)
  border-radius: 24px
  background: var(--fam-card)
  box-shadow: 0 14px 30px rgba(20, 30, 0, 0.45)

  strong
    color: var(--fam-ink)
    font-size: 1.15rem
    text-align: center

  :deep(.fam-btn)
    width: 100%

.sh-verse
  display: block
  color: var(--fam-ink)
  font-size: 1.05rem
  font-weight: 700
  line-height: 1.4
  text-align: center

</style>
