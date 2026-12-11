<script setup lang="ts">
/**
 * The quiz with the dice and the board (Anton 10.12.2026), the second way to play the family quiz. A ring of circles leads from START once round
 * to the GOAL, in the middle lies the die. The die shows 1, 2 or 3: that is the level of the question (1 easy, 2 medium, 3 hard) and how many
 * fields every right answer moves forward. All players (each with a figure and a name) answer the SAME question at the SAME time: a
 * person reads it out loud, everybody says a number from 1 to 4, one person types in who said what. Who is right moves, who is wrong stays;
 * the first at the goal has won (several in the same round share it). The levels that come up can be chosen (only medium and hard, say), and
 * the length of the way. The title screen is the one of the quiz (there the way of playing is picked); here: players page, the game, the end.
 * All of it stays on the device; nobody is read to by the device (a person reads), so no recording is needed. A tap on the board (or on the
 * button under it) shows it over the whole screen; in its free middle (instead of the die) stands who is where (Anton 10.12.2026).
 * Lamby can play along (a seat after the people): her answer is worked out on the device when the question is drawn and stays hidden until the
 * answer is shown, so nobody can copy her. Prop: `resume` (take up the kept round at once). Events: `exit` (back to the title screen of the quiz).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import MapTable from '@/components/molecules/map/MapTable.vue'
import MapToken from '@/components/molecules/map/MapToken.vue'
import FamilyButton from '@/components/molecules/family/FamilyButton.vue'
import FamilyCard from '@/components/molecules/family/FamilyCard.vue'
import FamilyChip from '@/components/molecules/family/FamilyChip.vue'
import FamilyChoice from '@/components/molecules/family/FamilyChoice.vue'
import FamilyGameBar from '@/components/molecules/family/FamilyGameBar.vue'
import FamilyLobby from '@/components/molecules/family/FamilyLobby.vue'
import FamilyPodium, { type FamilyPodiumRow } from '@/components/molecules/family/FamilyPodium.vue'
import FamilyQuestionCard from '@/components/molecules/family/FamilyQuestionCard.vue'
import { loadBibleQuiz } from '@/data/bibleQuiz'
import useSfx from '@/use/useSfx'
import useFamilySave from '@/use/useFamilySave'
import { takeResume } from '@/use/useContinue'
import useLambiPlayer from '@/use/useLambiPlayer'
import useGameWins from '@/use/useGameWins'
import FamilyLambiMate from '@/components/molecules/family/FamilyLambiMate.vue'
import { LAMBI_NAME, LAMBI_SEAT, botAnswer, isBotLevel, roundWinner, type BotLevel } from '@/utils/lambiBot'
import useUserName from '@/use/useUserName'
import { prependBaseUrl } from '@/utils/function'
import type { FamilyQuestion } from '@/utils/familyQuiz'
import {
  BOARD_LENGTHS,
  BOARD_LEVELS,
  BOARD_MAX_SEATS,
  BOARD_MIN_SEATS,
  BOARD_LYING,
  BOARD_STEPS,
  BOARD_UPRIGHT,
  boardRanking,
  drawQuestion,
  fieldPoint,
  fieldSize,
  newDeck,
  normalizeLevels,
  pathBetween,
  pieceOffset,
  playRound,
  rollDie,
  type BoardLength,
  type BoardLevel,
  type Deck
} from '@/utils/quizBoard'

/**
 * The painted pieces of the board (Codex draws them, see `codex-auftrag-quiz-brett.md`): the board in two proportions, the three kinds of field and the
 * die. While a picture is not there (or does not load) the field or die is drawn plain, so the game works without them.
 */
const ART = {
  boardUpright: 'images/familie/brett/brett-hoch.webp',
  boardLying: 'images/familie/brett/brett-quer.webp',
  field: 'images/familie/brett/feld.webp',
  mark: 'images/familie/brett/feld-marke.webp',
  start: 'images/familie/brett/feld-start.webp',
  goal: 'images/familie/brett/feld-ziel.webp',
  /** The flat sides of the die (the die itself is a cube of CSS that turns in 3D; these are its painted faces). */
  face1: 'images/familie/brett/wuerfel-flaeche-1.webp',
  face2: 'images/familie/brett/wuerfel-flaeche-2.webp',
  face3: 'images/familie/brett/wuerfel-flaeche-3.webp'
} as const
const missing = reactive<Record<string, boolean>>({})
const art = (key: keyof typeof ART) => prependBaseUrl(ART[key])
const artOk = (key: keyof typeof ART) => !missing[key]
const boardArt = computed<keyof typeof ART>(() => (wide.value ? 'boardLying' : 'boardUpright'))
/** Every fifth field is a marked one (a gold rim), so that the child can count the way in fives. */
const isMark = (i: number) => i > 0 && i < steps.value && i % 5 === 0
const fieldArt = (i: number): keyof typeof ART => (i === 0 ? 'start' : i === steps.value ? 'goal' : isMark(i) ? 'mark' : 'field')
const props = withDefaults(defineProps<{ resume?: boolean }>(), { resume: false })
const emit = defineEmits<{ exit: [] }>()
const { t, locale } = useI18n({ useScope: 'global' })
const { play } = useSfx()
const { displayName, hasCustomName } = useUserName()
const F = 'app.bigGames.familyFlow.'

type Phase = 'lobby' | 'roll' | 'ask' | 'enter' | 'reveal' | 'result'
const phase = ref<Phase>('lobby')
const playing = computed(() => phase.value === 'roll' || phase.value === 'ask' || phase.value === 'enter' || phase.value === 'reveal')

// ── the setup ───────────────────────────────────────────────────────────────────────────────────────────────────
const NAMES_KEY = 'lk-board-names'
const SETUP_KEY = 'lk-board-setup-v1'
const names = reactive<string[]>([])
const playerCount = ref(2)
const levels = ref<BoardLevel[]>([...BOARD_LEVELS])
const length = ref<BoardLength>('mid')
/** "Advanced": for adults and experts. The die numbers then mean harder questions (1 demanding, 2 hard, 3 very hard). */
const advanced = ref(false)
/** Which part of the Bible: everything, the Old or the New Testament. */
type Part = 'all' | 'ot' | 'nt'
const PARTS: Part[] = ['all', 'ot', 'nt']
const part = ref<Part>('all')
const bank = ref<FamilyQuestion[]>([])

onMounted(() => {
  let saved: string[] = []
  try {
    const raw = JSON.parse(localStorage.getItem(NAMES_KEY) ?? 'null')
    if (Array.isArray(raw)) saved = raw.filter((x) => typeof x === 'string').slice(0, BOARD_MAX_SEATS)
  } catch {
    // the standard names
  }
  for (let i = 0; i < BOARD_MAX_SEATS; i++) names[i] = saved[i] || (i === 0 && hasCustomName.value ? displayName.value : '')
  try {
    const s = JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null') as { count?: number; levels?: number[]; length?: string; advanced?: boolean; part?: string } | null
    if (s) {
      if (Number.isInteger(s.count)) playerCount.value = Math.min(BOARD_MAX_SEATS, Math.max(minPeople.value, s.count!))
      if (Array.isArray(s.levels)) levels.value = normalizeLevels(s.levels.filter((l): l is BoardLevel => l === 1 || l === 2 || l === 3))
      if (BOARD_LENGTHS.includes(s.length as BoardLength)) length.value = s.length as BoardLength
      advanced.value = s.advanced === true
      if (PARTS.includes(s.part as Part)) part.value = s.part as Part
    }
  } catch {
    // the standard setup
  }
  void loadBibleQuiz(locale.value).then((list) => (bank.value = list))
})
watch([playerCount, levels, length, advanced, part], () => {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify({ count: playerCount.value, levels: levels.value, length: length.value, advanced: advanced.value, part: part.value }))
  } catch {
    // only until the app is closed
  }
})

function setNames(next: string[]) {
  for (let i = 0; i < BOARD_MAX_SEATS; i++) names[i] = next[i] ?? ''
}
function saveNames() {
  try {
    localStorage.setItem(NAMES_KEY, JSON.stringify(names.map((n) => n.trim())))
  } catch {
    // the names are not remembered in a private window
  }
}
// Lamby plays along: her seat comes after the people; her level in the round that runs (null = she does not play)
const lambiPlay = useLambiPlayer()
const wins = useGameWins()
const lambiLevel = ref<BotLevel | null>(null)
/** On the players page: she would play in the round that is set up now. */
const lambiLobby = computed(() => lambiPlay.on.value)
const minPeople = computed(() => (lambiLobby.value ? 1 : BOARD_MIN_SEATS))
const isHer = (seat: number) => !!lambiLevel.value && seat === seatsInGame.value - 1
/** The figure of a seat (hers shows her). */
const seatOf = (i: number) => (isHer(i) ? LAMBI_SEAT : i)
const nameOf = (i: number) => (isHer(i) ? LAMBI_NAME : names[i]?.trim() || t('app.family.player', { n: i + 1 }))
const playerNames = computed(() => Array.from({ length: seatsInGame.value }, (_, i) => nameOf(i)))
watch(lambiLobby, (on) => {
  if (!on && playerCount.value < BOARD_MIN_SEATS) playerCount.value = BOARD_MIN_SEATS
})

/** A level is switched on or off; one of them always stays on (the die needs a number). */
function toggleLevel(l: BoardLevel) {
  const on = levels.value.includes(l)
  if (on && levels.value.length === 1) return
  levels.value = normalizeLevels(on ? levels.value.filter((x) => x !== l) : [...levels.value, l])
  void play('tap')
}
function pickLength(l: BoardLength) {
  length.value = l
  void play('tap')
}
function toggleAdvanced() {
  advanced.value = !advanced.value
  void play('tap')
}
function pickPart(p: Part) {
  part.value = p
  void play('tap')
}
/** The die number and the level of the question: with "advanced" every number means the next harder level of the bank (the expert level 4 is only there). */
const bankLevel = (l: BoardLevel) => (advanced.value ? l + 1 : l)
/** The questions of the chosen part of the Bible. */
const partBank = computed(() => (part.value === 'all' ? bank.value : bank.value.filter((q) => q.testament === part.value)))
/** A level can only come up when the bank has questions of it (in the chosen part of the Bible). */
const levelHas = (l: BoardLevel) => !bank.value.length || partBank.value.some((q) => q.level === bankLevel(l))
const canGo = computed(() => bank.value.length > 0 && levels.value.some((l) => partBank.value.some((q) => q.level === bankLevel(l))))
const LEVEL_TONE: Record<number, string> = { 1: '#3a9d6f', 2: '#d98b1d', 3: '#c0442f' }
const levelName = (l: number) => (advanced.value ? t(F + 'boardLevelShortA_' + l) : t(`app.family.level_${l}`))

// ── the game ────────────────────────────────────────────────────────────────────────────────────────────────────
const seatsInGame = ref(2)
const steps = ref<number>(BOARD_STEPS.mid)
/** The screen is held wide: the board lies (5 : 4), else it stands (4 : 5). */
const wide = ref(false)
const aspect = computed(() => (wide.value ? BOARD_LYING : BOARD_UPRIGHT))
let wideQuery: MediaQueryList | undefined
const onWide = () => (wide.value = !!wideQuery?.matches)
onMounted(() => {
  wideQuery = window.matchMedia?.('(orientation: landscape) and (min-width: 720px)')
  onWide()
  wideQuery?.addEventListener?.('change', onWide)
})
onBeforeUnmount(() => wideQuery?.removeEventListener?.('change', onWide))
const positions = ref<number[]>([])
const round = ref(1)
const die = ref<BoardLevel>(1)
const rolling = ref(false)
const shown = ref<number>(1)
const question = ref<FamilyQuestion | null>(null)
let deck: Deck = newDeck()
/** What every seat said: the index of the option (0-based), or null while nothing was typed in. */
const answers = ref<(number | null)[]>([])
const moving = ref(false)
const result = ref<{ right: boolean[]; from: number[]; to: number[]; winners: number[] } | null>(null)
const winners = ref<number[]>([])
/** How many questions every seat answered right (for the page of the winner, Anton 10.12.2026); null for a round kept before this was counted. */
const hits = ref<number[] | null>([])

const timers: ReturnType<typeof setTimeout>[] = []
let ticker: ReturnType<typeof setInterval> | undefined
const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))
function stopTimers() {
  timers.splice(0).forEach((x) => clearTimeout(x))
  clearInterval(ticker)
}
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function start() {
  if (!canGo.value) return
  saveNames()
  stopTimers()
  lambiLevel.value = lambiLobby.value ? lambiPlay.level.value : null
  seatsInGame.value = playerCount.value + (lambiLevel.value ? 1 : 0)
  steps.value = BOARD_STEPS[length.value]
  positions.value = Array.from({ length: seatsInGame.value }, () => 0)
  answers.value = Array.from({ length: seatsInGame.value }, () => null)
  hits.value = Array.from({ length: seatsInGame.value }, () => 0)
  deck = newDeck()
  round.value = 1
  question.value = null
  result.value = null
  winners.value = []
  moving.value = false
  rolling.value = false
  shown.value = levels.value[0]!
  restCube(levels.value[0]!)
  phase.value = 'roll'
}

/** The cube: how it lies (turns in degrees); each roll adds whole turns, so it always spins on and lands on the face of the number. */
const cube = reactive({ x: 0, y: 0, turns: 0, spin: false })
/** The six sides: the faces of the number 1, 2 and 3 twice, each side with its own place. */
const FACES = [
  { key: 'front', value: 1, tf: 'rotateY(0deg)' },
  { key: 'back', value: 2, tf: 'rotateY(180deg)' },
  { key: 'right', value: 3, tf: 'rotateY(90deg)' },
  { key: 'left', value: 1, tf: 'rotateY(-90deg)' },
  { key: 'top', value: 2, tf: 'rotateX(90deg)' },
  { key: 'bottom', value: 3, tf: 'rotateX(-90deg)' }
] as const
/** The turn that brings the side of a number to the front (1: the front, 2: the top, 3: the right side). */
const BASE: Record<number, { x: number; y: number }> = { 1: { x: 0, y: 0 }, 2: { x: -90, y: 0 }, 3: { x: 0, y: -90 } }
const dieSize = computed(() => Math.round(boardPx.value * 0.3))
const cubeStyle = computed(() => ({
  transform: `rotateX(-18deg) rotateY(22deg) rotateX(${cube.x}deg) rotateY(${cube.y}deg)`,
  transition: cube.spin ? 'transform 1.1s cubic-bezier(0.15, 0.7, 0.2, 1)' : 'none'
}))
const faceStyle = (f: (typeof FACES)[number]) => ({ transform: `${f.tf} translateZ(${dieSize.value / 2}px)` })
const faceArt = (f: (typeof FACES)[number]): keyof typeof ART => `face${f.value}` as keyof typeof ART

/** Before the first roll the die already lies with a number to the child (one that can come up); no side is ever empty (Anton 10.12.2026). */
function restCube(level: BoardLevel) {
  cube.x = BASE[level]!.x
  cube.y = BASE[level]!.y
  cube.turns = 0
  cube.spin = false
}

/** The die is rolled (the same one for everybody): the cube spins in 3D and lands on its number, then the question comes. */
function roll() {
  if (phase.value !== 'roll' || rolling.value || !bank.value.length) return
  rolling.value = true
  void play('tap')
  const allowed = normalizeLevels(levels.value).filter(levelHas)
  const final = rollDie(allowed.length ? allowed : BOARD_LEVELS)
  const quick = reduced()
  cube.spin = !quick
  cube.turns++
  cube.x = BASE[final]!.x + 720 * cube.turns
  cube.y = BASE[final]!.y + 1080 * cube.turns
  later(
    () => {
      die.value = final
      shown.value = final
      rolling.value = false
      void play('coin')
      const drawn = drawQuestion(partBank.value, bankLevel(final), deck)
      if (!drawn) return
      deck = drawn.deck
      question.value = drawn.question
      answers.value = Array.from({ length: seatsInGame.value }, (_, i) => (isHer(i) ? herAnswer(drawn.question) : null))
      later(() => (phase.value = 'ask'), quick ? 200 : 900)
    },
    quick ? 150 : 1150
  )
}

/** What Lamby says to this question (by her level; far ahead she slips on purpose, like in every game). A field counts half of a point of the other games. */
function herAnswer(q: FamilyQuestion): number {
  const best = Math.max(...positions.value.slice(0, -1))
  const lead = Math.floor(((positions.value[positions.value.length - 1] ?? 0) - best) / 2)
  return botAnswer(q.answer, q.options.length, lambiPlay.skillOf(lambiLevel.value ?? 'easy'), Math.random, { lead })
}

function toEnter() {
  phase.value = 'enter'
  void play('tap')
  void nextTick(() => document.querySelector('.qb-enter')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
}
function setAnswer(seat: number, option: number) {
  answers.value = answers.value.map((a, i) => (i === seat ? (a === option ? null : option) : a))
  void play('tap')
}

/** The answer is shown; the right ones walk forward field by field. */
function resolve() {
  const q = question.value
  if (!q || phase.value !== 'enter') return
  const from = [...positions.value]
  const res = playRound(from, answers.value, q.answer, die.value, steps.value)
  result.value = { right: res.right, from, to: res.positions, winners: res.winners }
  hits.value = hits.value?.map((n, i) => n + (res.right[i] ? 1 : 0)) ?? null
  winners.value = res.winners
  phase.value = 'reveal'
  void play(res.right.some(Boolean) ? 'familyRight' : 'familyWrong')
  moving.value = res.right.some(Boolean)
  const stepMs = reduced() ? 120 : 520
  let longest = 0
  res.right.forEach((ok, seat) => {
    if (!ok) return
    pathBetween(from[seat]!, res.positions[seat]!).forEach((field, k) => {
      longest = Math.max(longest, k + 1)
      later(() => {
        positions.value = positions.value.map((p, i) => (i === seat ? field : p))
        void play('tap')
      }, 700 + k * stepMs)
    })
  })
  if (lambiLevel.value) {
    const hers = res.right[res.right.length - 1]
    lambiPlay.feel(hers ? 'glad' : res.right.some(Boolean) ? 'cheer' : 'oops')
  }
  later(
    () => {
      moving.value = false
      if (res.winners.length) void play('familyResult')
    },
    700 + longest * stepMs + 300
  )
  void nextTick(() => boardEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
}

function nextRound() {
  if (moving.value) return
  if (winners.value.length) {
    keep.clear()
    phase.value = 'result'
    // the statistics on the page "Spielen": who has won how often
    wins.record('quiz', winners.value.map(nameOf))
    // "like me": she gets a little better or eases off
    if (lambiLevel.value) {
      const won = roundWinner(positions.value)
      lambiPlay.finish(won, lambiLevel.value)
      lambiPlay.feel(won === 'lambi' ? 'glad' : 'cheer', 2600, won === 'lambi' ? 'iWon' : won === 'child' ? 'youWon' : 'even')
    }
    return
  }
  round.value++
  question.value = null
  result.value = null
  // (the die keeps showing the last number until it is rolled again)
  shown.value = die.value
  phase.value = 'roll'
  void play('tap')
}

// ── keep playing ───────────────────────────────────────────────────────────────────────────────────────────────
/** A round on the board that was begun and not finished (Anton 9.12.2026: every game can be taken up again). */
interface BoardSnap {
  /** Lamby plays along (her level); she has the last seat. */
  lambi?: BotLevel | null
  hits?: number[] | null
  names: string[]
  levels: BoardLevel[]
  length: BoardLength
  advanced: boolean
  part: Part
  seats: number
  steps: number
  positions: number[]
  round: number
  die: BoardLevel
  deck: Deck
  phase: 'roll' | 'ask' | 'enter' | 'reveal'
  question: FamilyQuestion | null
  answers: (number | null)[]
  result: { right: boolean[]; from: number[]; to: number[]; winners: number[] } | null
}
const keep = useFamilySave<BoardSnap>('board')
function isSnap(s: BoardSnap | null): s is BoardSnap {
  if (!s || !Array.isArray(s.positions) || s.positions.length !== s.seats || !Array.isArray(s.names) || !s.deck?.used) return false
  if (!BOARD_LEVELS.includes(s.die) || !BOARD_LENGTHS.includes(s.length) || !(s.steps > 0)) return false
  if (s.phase === 'roll') return true
  if (!s.question || !Array.isArray(s.question.options)) return false
  return s.phase === 'reveal' ? !!s.result : s.phase === 'ask' || s.phase === 'enter'
}
function persist() {
  const p = phase.value
  if (p !== 'roll' && p !== 'ask' && p !== 'enter' && p !== 'reveal') return
  keep.save({
    lambi: lambiLevel.value,
    hits: hits.value ? [...hits.value] : null,
    names: names.map((n) => n.trim()),
    levels: [...levels.value],
    length: length.value,
    advanced: advanced.value,
    part: part.value,
    seats: seatsInGame.value,
    steps: steps.value,
    // (while the figures are still walking, what counts is where they arrive)
    positions: [...(p === 'reveal' && result.value ? result.value.to : positions.value)],
    round: round.value,
    die: die.value,
    deck,
    phase: p,
    question: p === 'roll' ? null : question.value,
    answers: [...answers.value],
    result: p === 'reveal' ? result.value : null
  })
}
watch([phase, answers], persist)
function resume() {
  const s = keep.saved.value
  if (!isSnap(s)) {
    keep.clear()
    return
  }
  stopTimers()
  setNames(s.names)
  levels.value = normalizeLevels(s.levels)
  length.value = s.length
  advanced.value = s.advanced
  part.value = s.part
  lambiLevel.value = isBotLevel(s.lambi) ? s.lambi : null
  playerCount.value = s.seats - (lambiLevel.value ? 1 : 0)
  seatsInGame.value = s.seats
  steps.value = s.steps
  positions.value = [...s.positions]
  hits.value = Array.isArray(s.hits) && s.hits.length === s.seats ? [...s.hits] : null
  round.value = s.round
  die.value = s.die
  shown.value = s.die
  restCube(s.die)
  deck = s.deck
  question.value = s.question
  answers.value = [...s.answers]
  result.value = s.result
  winners.value = s.result?.winners ?? []
  moving.value = false
  rolling.value = false
  phase.value = s.phase
  void play('tap')
}
onMounted(() => {
  const asked = takeResume('board')
  if (asked || props.resume) resume()
})

/** The back button (players page, the end) and leaving a running round (which is kept) lead to the title screen of the quiz. */
function goBack() {
  emit('exit')
}
function leave() {
  stopTimers()
  emit('exit')
}
onBeforeUnmount(() => {
  stopTimers()
  lambiPlay.calm()
})

// ── the board over the whole screen ─────────────────────────────────────────────────────────────────────────────
const big = ref(false)
/** The figure that is picked out of the others (a tap on its name in the list). */
const spot = ref<number | null>(null)
function openBig() {
  if (big.value) return
  big.value = true
  spot.value = null
  void play('tap')
}
function closeBig() {
  big.value = false
  spot.value = null
  void play('tap')
}
function pickSpot(seat: number) {
  spot.value = spot.value === seat ? null : seat
  void play('tap')
}
watch(playing, (on) => {
  if (!on) big.value = false
})
/** Who stands where: the one furthest ahead first. */
const standing = computed(() => boardRanking(positions.value).map((r) => ({ seat: r.seat, name: nameOf(r.seat), at: positions.value[r.seat] ?? 0 })))
const atText = (at: number) => (at <= 0 ? t(F + 'boardAtStart') : at >= steps.value ? t(F + 'boardAtGoal') : t(F + 'boardAtShort', { n: at }))

// ── the board ───────────────────────────────────────────────────────────────────────────────────────────────────
const boardEl = ref<HTMLElement | null>(null)
const boardPx = ref(320)
let observer: ResizeObserver | undefined
watch(boardEl, (el) => {
  observer?.disconnect()
  if (!el) return
  boardPx.value = el.clientWidth || boardPx.value
  if (typeof ResizeObserver === 'undefined') return
  observer = new ResizeObserver(() => (boardPx.value = el.clientWidth || boardPx.value))
  observer.observe(el)
})
onBeforeUnmount(() => observer?.disconnect())

const fieldPct = computed(() => fieldSize(steps.value, aspect.value))
/** A piece is bigger than its circle (the figure has to be recognized), but never huge. */
const piecePct = computed(() => Math.max(10, Math.min(14, fieldPct.value * 1.5)) * (big.value ? 1.12 : 1))
const pieceSize = computed(() => Math.round((boardPx.value * piecePct.value) / 100))
const fields = computed(() => Array.from({ length: steps.value + 1 }, (_, i) => i))
const fieldStyle = (i: number) => {
  const p = fieldPoint(i, steps.value, aspect.value)
  const d = i === 0 || i === steps.value ? Math.min(13, fieldPct.value * 1.2) : fieldPct.value
  return { left: p.x + '%', top: p.y + '%', width: d + '%', fontSize: Math.max(9, Math.round(boardPx.value * (d / 100) * 0.4)) + 'px' }
}
const pieceStyle = (seat: number) => {
  const here = positions.value[seat] ?? 0
  const mates = positions.value.map((p, i) => (p === here ? i : -1)).filter((i) => i >= 0)
  const o = pieceOffset(mates.indexOf(seat), mates.length, piecePct.value)
  const p = fieldPoint(here, steps.value, aspect.value)
  // (a step of the offset is measured in the width of the board, the height of the board is another number of percent)
  return { left: p.x + o.x + '%', top: p.y + o.y * aspect.value + '%', width: piecePct.value + '%', zIndex: String(2 + (mates.indexOf(seat) + 1)) }
}
const pieceSeats = computed(() => positions.value.map((_, i) => i))
/** The pips of the die: the places (of nine) that carry a dot. */
const PIPS: Record<number, number[]> = { 1: [5], 2: [1, 9], 3: [1, 5, 9] }
const pipOn = (value: number, place: number) => (PIPS[value] ?? []).includes(place)

// ── what the panel shows ────────────────────────────────────────────────────────────────────────────────────────
const barPlayers = computed(() => playerNames.value.map((name, i) => ({ name, score: positions.value[i] ?? 0, index: seatOf(i) })))
const questionSize = computed(() => {
  const n = question.value?.q.length ?? 0
  return n > 120 ? '1rem' : n > 80 ? '1.1rem' : '1.22rem'
})
const optionState = (i: number): 'idle' | 'right' | 'dim' => (phase.value !== 'reveal' ? 'idle' : i === question.value?.answer ? 'right' : 'dim')
const movedLine = (seat: number): string => {
  const r = result.value
  if (!r) return ''
  const name = nameOf(seat)
  if (answers.value[seat] === null) return t(F + 'boardUnset') + ' · ' + t(F + 'boardStays', { name })
  if (!r.right[seat]) return t(F + 'boardStays', { name })
  const gone = Math.min(steps.value, r.from[seat]! + die.value) - r.from[seat]!
  return gone === 1 ? t(F + 'boardMoves1', { name }) : t(F + 'boardMoves', { name, n: gone })
}

// ── the end ─────────────────────────────────────────────────────────────────────────────────────────────────────
const rows = computed<FamilyPodiumRow[]>(() => {
  const ranking = boardRanking(positions.value)
  return ranking.map((r) => {
    const field = t(F + 'boardAtField', { n: positions.value[r.seat] ?? 0, total: steps.value })
    const right = hits.value ? t(F + 'boardRightCount', { n: hits.value[r.seat] ?? 0, total: round.value }) : ''
    return { rank: r.rank, name: nameOf(r.seat), score: right || field, sub: right ? field : undefined, index: seatOf(r.seat) }
  })
})
const endHeadline = computed(() => {
  const w = winners.value.map(nameOf)
  return w.length > 1 ? t('app.family.winners', { names: w.join(' & ') }) : t('app.family.winner', { name: w[0] ?? '' })
})
defineExpose({ phase, hits, roll, resolve, setAnswer, toEnter, nextRound, positions, die, answers, question, winners, start, big })
</script>

<template lang="pug">
  MapTable(:class="{ 'qb-zoomed': big }" title="" game="quiz" :full="playing || phase === 'result'" scene="brett" @back="goBack")
    template(v-if="playing" v-slot:top)
      FamilyGameBar(
        game="quiz"
        :title="t(F + 'boardName')"
        :subtitle="t(F + 'boardRound', { n: round })"
        :players="barPlayers"
        :leave-text="t(F + 'leaveKept')"
        @leave="leave"
      )

    FamilyLambiMate(v-if="playing || phase === 'result'")
    div(class="qb" data-test="quiz-board")
      //- ===== 1. who plays (each with a figure and a name), which questions, how long the way is =====
      FamilyLobby(
        v-if="phase === 'lobby'"
        game="quiz"
        :lambi="true"
        :count="playerCount"
        :names="names"
        :min="minPeople"
        :max="BOARD_MAX_SEATS"
        :can-go="canGo"
        @update:count="playerCount = $event"
        @update:names="setNames"
        @go="start"
      )
        template(v-slot:settings)
          FamilyCard(:title="t(F + 'boardLevelsHead')" symbol="quiz")
            div(class="qb-levels" role="group" :aria-label="t(F + 'boardLevelsHead')")
              FamilyChip(v-for="l in BOARD_LEVELS" :key="l" role="checkbox" :tone="LEVEL_TONE[l]" :selected="levels.includes(l)" :disabled="!levelHas(l)" :data-test="`board-level-${l}`" @click="toggleLevel(l)") {{ l }} · {{ levelName(l) }}
            span(class="qb-fine") {{ t(F + 'boardLevelsNote') }}
            FamilyChip(role="checkbox" tone="#8e44ad" :selected="advanced" data-test="board-advanced" @click="toggleAdvanced") {{ t(F + 'boardAdvanced') }}
            span(v-if="advanced" class="qb-fine") {{ t(F + 'boardAdvancedNote') }}
          FamilyCard(:title="t(F + 'testamentHead')")
            div(class="qb-levels" role="radiogroup" :aria-label="t(F + 'testamentHead')")
              FamilyChip(v-for="(p, k) in PARTS" :key="p" :tone="['#2563eb', '#b45a1f', '#2ea44f'][k]" :selected="part === p" :data-test="`board-part-${p}`" @click="pickPart(p)") {{ t(F + 'testament' + p.charAt(0).toUpperCase() + p.slice(1)) }}
          FamilyCard(:title="t(F + 'boardLengthHead')")
            div(class="qb-levels" role="radiogroup" :aria-label="t(F + 'boardLengthHead')")
              FamilyChip(v-for="l in BOARD_LENGTHS" :key="l" tone="#2563eb" :selected="length === l" :data-test="`board-length-${l}`" @click="pickLength(l)") {{ t(F + 'boardLength', { n: BOARD_STEPS[l] }) }}

      //- ===== 2. the board and what belongs to the round =====
      div(v-else-if="playing" :class="['qb-play', 'is-' + phase]")
        section(:class="['qb-boardwrap', { 'is-big': big }]")
          header(v-if="big" class="qb-big-head")
            h2 {{ t(F + 'boardZoomHead') }}
            button(type="button" class="qb-big-x" :aria-label="t(F + 'boardZoomClose')" data-test="board-zoom-close" @click="closeBig") ✕
          div(ref="boardEl" class="qb-board" :style="{ aspectRatio: String(aspect) }" data-test="board" @click="openBig")
            img(v-if="artOk(boardArt)" class="qb-bg" :src="art(boardArt)" alt="" draggable="false" @error="missing[boardArt] = true")
            div(
              v-for="i in fields"
              :key="i"
              :class="['qb-field', { 'is-start': i === 0, 'is-goal': i === steps, 'is-mark': isMark(i), 'has-art': artOk(fieldArt(i)) }]"
              :style="fieldStyle(i)"
              :data-test="i === 0 ? 'board-start' : i === steps ? 'board-goal' : undefined"
            )
              img(v-if="artOk(fieldArt(i))" class="qb-field-art" :src="art(fieldArt(i))" alt="" draggable="false" @error="missing[fieldArt(i)] = true")
              span(v-if="i === 0") {{ t(F + 'boardStart') }}
              span(v-else-if="i === steps") {{ t(F + 'boardGoal') }}
              span(v-else class="qb-no") {{ i }}
            span(v-for="s in pieceSeats" :key="'p' + s" :class="['qb-piece', { 'is-spot': spot === s, 'is-faded': spot !== null && spot !== s }]" :style="pieceStyle(s)" :data-test="`board-piece-${s}`")
              MapToken(:index="seatOf(s)" :size="pieceSize" :lit="phase === 'reveal' && !!result?.right[s]" disc)
            button(
              v-show="!big"
              type="button"
              :class="['qb-die', { 'is-ready': phase === 'roll' && !rolling, 'is-rolling': rolling }]"
              :style="{ width: dieSize + 'px', height: dieSize + 'px' }"
              :disabled="phase !== 'roll' || rolling"
              :aria-label="phase === 'roll' ? t(F + 'boardRollAria') : t(F + 'boardDieShows', { n: shown })"
              data-test="board-die"
              @click.stop="roll"
            )
              span(class="qb-scene")
                span(class="qb-cube" :style="cubeStyle")
                  span(v-for="f in FACES" :key="f.key" :class="['qb-face', 'is-v-' + f.value]" :style="faceStyle(f)")
                    img(v-if="artOk(faceArt(f))" class="qb-face-art" :src="art(faceArt(f))" alt="" draggable="false" @error="missing[faceArt(f)] = true")
                    template(v-else)
                      span(v-for="n in 9" :key="n" class="qb-pip" :class="{ 'is-on': pipOn(f.value, n) }")

            ul(v-if="big" class="qb-big-list" :style="{ fontSize: Math.round(boardPx * 0.042) + 'px' }")
              li(v-for="p in standing" :key="p.seat")
                button(type="button" :class="['qb-big-row', { 'is-on': spot === p.seat }]" :aria-pressed="spot === p.seat" :data-test="`board-who-${p.seat}`" @click="pickSpot(p.seat)")
                  MapToken(:index="seatOf(p.seat)" :size="Math.round(boardPx * 0.075)" disc)
                  span(class="qb-big-name") {{ p.name }}
                  strong {{ atText(p.at) }}

          button(v-if="!big" type="button" class="qb-zoom" data-test="board-zoom" @click="openBig")
            span(class="qb-zoom-ico" aria-hidden="true")
            span {{ t(F + 'boardZoom') }}

        section(class="qb-panel")
          //- the die has to be rolled
          FamilyCard(v-if="phase === 'roll'" compact class="qb-roll")
            span(class="qb-roll-n") {{ t(F + 'boardRound', { n: round }) }}
            span(class="qb-fine") {{ t(F + 'boardRollHint') }}

          template(v-else-if="phase === 'ask' || phase === 'enter'")
            FamilyQuestionCard(
              :key="round"
              class="qb-qcard"
              :chip="advanced ? t(F + 'boardLevelA_' + die) : t(F + 'boardLevel_' + die)"
              :sub="t(F + 'boardFields', die)"
              :text="question?.q ?? ''"
              :size="questionSize"
              :tone="phase === 'reveal' ? 'lit' : 'default'"
            )
            div(class="qb-options")
              FamilyChoice(
                v-for="(o, i) in question?.options ?? []"
                :key="round + '-' + i"
                :index="i"
                :label="String(i + 1)"
                :text="o"
                :state="optionState(i)"
                disabled
              )

            //- reading it out, then typing in the answers
            p(v-if="phase === 'ask'" class="qb-fine qb-read") {{ t(F + 'boardReadAloud') }}

            FamilyCard(v-else-if="phase === 'enter'" :title="t(F + 'boardEnterHead')" class="qb-enter")
              ul(class="qb-rows")
                li(v-for="(n, s) in playerNames" :key="s" class="qb-row")
                  span(class="qb-who")
                    MapToken(:index="seatOf(s)" :size="38" disc)
                    span(class="qb-name") {{ n }}
                  //- hers stays hidden until the answer is shown
                  span(v-if="isHer(s)" class="qb-her" data-test="board-lambi-chose") {{ t(F + 'boardLambiChose') }}
                  span(v-else class="qb-nums" role="radiogroup" :aria-label="n")
                    FamilyChip(
                      v-for="(_, k) in question?.options ?? []"
                      :key="k"
                      round
                      :selected="answers[s] === k"
                      :aria-label="t(F + 'boardAnswerAria', { n: k + 1 })"
                      :data-test="`board-answer-${s}-${k}`"
                      @click="setAnswer(s, k)"
                    ) {{ k + 1 }}

          //- the answer is shown: the board above moves, here stands what was right and who goes how far
          div(v-else class="qb-reveal")
            FamilyCard(tone="lit" compact)
              span(class="qb-right") {{ t(F + 'boardRightIs', { n: (question?.answer ?? 0) + 1 }) }}
              span(class="qb-right-text") {{ question?.options[question?.answer ?? 0] }}
              span(v-if="question?.ref" class="qb-ref") {{ question.ref }}
            ul(class="qb-rows qb-results")
              li(v-for="(n, s) in playerNames" :key="s" :class="['qb-res', { 'is-right': result?.right[s], 'is-wrong': !result?.right[s] }]")
                MapToken(:index="seatOf(s)" :size="36" disc)
                span(class="qb-res-t") {{ movedLine(s) }}
                  small(v-if="isHer(s) && answers[s] !== null" class="qb-res-her") {{ t(F + 'boardLambiShowed', { n: (answers[s] ?? 0) + 1 }) }}
                span(class="qb-mark" aria-hidden="true") {{ result?.right[s] ? '✓' : '✗' }}

          //- the button that goes on sticks to the foot of the screen: nobody has to scroll to find it
          div(v-if="phase === 'ask' || phase === 'enter' || phase === 'reveal'" class="qb-action")
            FamilyButton(v-if="phase === 'ask'" data-test="board-enter" @click="toEnter") {{ t(F + 'boardEnter') }}
            FamilyButton(v-else-if="phase === 'enter'" data-test="board-resolve" @click="resolve") {{ t(F + 'boardResolve') }}
            FamilyButton(v-else :disabled="moving" data-test="board-next" @click="nextRound") {{ winners.length ? t(F + 'boardToResult') : t(F + 'boardNext') }}

      //- ===== 3. the end =====
      FamilyPodium(
        v-else
        game="quiz"
        :headline="endHeadline"
        :rows="rows"
        :winner-index="rows[0]?.index"
        @again="start"
        @change="phase = 'lobby'"
        @exit="emit('exit')"
      )
</template>

<style scoped lang="sass">
.qb
  display: flex
  flex-direction: column
  gap: 16px
  min-height: 100%
  max-width: 60rem
  margin: 0 auto
  padding: 6px 0 24px

// ── the players page ──
.qb-levels
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 10px

.qb-fine
  display: block
  width: 100%
  color: var(--fam-muted)
  text-align: center
  font-size: 1.02rem
  font-weight: 600
  line-height: 1.35

// ── during the game: the board above, the round under it (side by side when the screen is wide) ──
.qb-play
  display: flex
  flex-direction: column
  align-items: center
  gap: 16px
  width: 100%
  --board: min(100%, calc((100vh - 300px) * 0.8), 36rem)
  --board: min(100%, calc((100dvh - 300px) * 0.8), 36rem)

// while the question is read and the answers are typed in the board is small, so that the question has room
.qb-play.is-ask, .qb-play.is-enter
  --board: min(100%, 30vh, 22rem)

.qb-boardwrap
  flex: none
  display: flex
  flex-direction: column
  align-items: center
  gap: 8px
  width: 100%

// the button under the board that shows it big (the four corners of the sign are drawn by gradients)
.qb-zoom
  display: inline-flex
  align-items: center
  gap: 8px
  min-height: 40px
  padding: 4px 16px
  border: 1.5px solid var(--fam-line-strong)
  border-radius: 999px
  background: var(--fam-card)
  color: var(--fam-ink)
  font: inherit
  font-size: 0.95rem
  font-weight: 800
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &:focus-visible
    outline: 3px solid var(--fam-focus)
    outline-offset: 2px

.qb-zoom-ico
  width: 14px
  height: 14px
  background: linear-gradient(currentColor, currentColor) 0 0 / 6px 2px, linear-gradient(currentColor, currentColor) 0 0 / 2px 6px, linear-gradient(currentColor, currentColor) 100% 0 / 6px 2px, linear-gradient(currentColor, currentColor) 100% 0 / 2px 6px, linear-gradient(currentColor, currentColor) 0 100% / 6px 2px, linear-gradient(currentColor, currentColor) 0 100% / 2px 6px, linear-gradient(currentColor, currentColor) 100% 100% / 6px 2px, linear-gradient(currentColor, currentColor) 100% 100% / 2px 6px
  background-repeat: no-repeat

// ── the board over the whole screen ── (above the bar of the game: the body of the table is lifted while it is open)
.qb-zoomed :deep(.mt-body)
  z-index: 5

.qb-boardwrap.is-big
  position: fixed
  inset: 0
  z-index: 20
  box-sizing: border-box
  gap: 10px
  padding: max(10px, env(safe-area-inset-top)) 6px max(10px, env(safe-area-inset-bottom))
  overflow-y: auto
  background: var(--lk-bg, #edf3f1)

  // as wide as the screen (only a screen that is very low makes it narrower)
  .qb-board
    flex: none
    margin: auto 0
    width: min(100%, calc((100vh - 90px) * 0.8))
    width: min(100%, calc((100dvh - 90px) * 0.8))

.qb-big-head
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  width: 100%
  max-width: 40rem
  padding: 0 6px

  h2
    margin: 0
    color: var(--fam-ink)
    font-size: 1.3rem
    font-weight: 800

.qb-big-x
  flex: none
  width: 48px
  height: 48px
  border: 1.5px solid var(--fam-line-strong)
  border-radius: 50%
  background: var(--fam-card)
  color: var(--fam-ink)
  font: inherit
  font-size: 1.3rem
  font-weight: 800
  cursor: pointer
  -webkit-tap-highlight-color: transparent

// who is where: in the free middle of the board
.qb-big-list
  position: absolute
  left: 19%
  right: 19%
  top: 50%
  z-index: 1
  display: grid
  grid-template-columns: minmax(0, 1fr)
  gap: 0.35em
  margin: 0
  padding: 0
  transform: translateY(-50%)
  list-style: none

.qb-big-row
  display: flex
  align-items: center
  gap: 0.45em
  width: 100%
  padding: 0.12em 0.7em 0.12em 0.2em
  border: 2px solid var(--fam-line)
  border-radius: 999px
  background: var(--fam-card)
  color: var(--fam-ink)
  font: inherit
  font-weight: 700
  line-height: 1.2
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    border-color: var(--fam-accent)
    background: color-mix(in srgb, var(--fam-accent) 14%, var(--fam-card))

  strong
    flex: none
    font-size: 0.92em
    font-weight: 800

.qb-big-name
  flex: 1
  min-width: 0
  overflow: hidden
  text-align: left
  text-overflow: ellipsis
  white-space: nowrap

.qb-board
  position: relative
  width: var(--board)
  aspect-ratio: 4 / 5
  border-radius: 24px
  background: color-mix(in srgb, var(--fam-accent) 9%, var(--fam-card))
  border: 3px solid var(--fam-line-strong)
  box-sizing: border-box

// the painted board: it fills the whole rectangle (the plain colours above only show while there is no picture)
.qb-bg
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  border-radius: 24px
  object-fit: fill
  pointer-events: none
  user-select: none

.qb-field
  position: absolute
  display: grid
  place-items: center
  aspect-ratio: 1
  transform: translate(-50%, -50%)
  border-radius: 50%
  border: 2px solid var(--fam-line-strong)
  background: var(--fam-card)
  color: var(--fam-muted)
  font-weight: 800
  line-height: 1
  box-shadow: 0 2px 0 rgba(0, 0, 0, 0.12)

  &.is-start
    border-color: var(--fam-accent)
    background: color-mix(in srgb, var(--fam-accent) 18%, var(--fam-card))
    color: var(--fam-ink)

  &.is-goal
    border-color: var(--fam-gold-deep)
    background: var(--fam-gold)
    color: var(--fam-on-gold)

  // every fifth field: a gold rim and the number a little darker
  &.is-mark
    border-color: var(--fam-gold-deep)
    color: var(--fam-ink)
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--fam-gold) 70%, transparent), 0 2px 0 rgba(0, 0, 0, 0.12)

.qb-field.has-art
  border: 0
  background: transparent
  box-shadow: none

.qb-field-art
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  object-fit: contain
  pointer-events: none
  // the stones lift a little off the painted path, so that every step is clear to see
  filter: drop-shadow(0 1px 2px rgba(80, 40, 10, 0.55))

// (the numbers lie over the painted circle)
.qb-field > span
  position: relative
  z-index: 1
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.7)

.qb-piece
  position: absolute
  display: grid
  place-items: center
  transform: translate(-50%, -50%)
  transition: left 0.45s ease, top 0.45s ease
  pointer-events: none

.qb-piece.is-faded
  opacity: 0.3

.qb-piece.is-spot
  z-index: 20 !important

@media (prefers-reduced-motion: no-preference)
  .qb-piece.is-spot
    animation: qb-spot 1s ease-in-out infinite

@keyframes qb-spot
  50%
    transform: translate(-50%, -50%) scale(1.35)

// the die in the middle: a cube of six sides that turns in 3D (painted sides where there are pictures, else plain sides with dots)
.qb-die
  position: absolute
  left: 50%
  top: 50%
  display: block
  padding: 0
  transform: translate(-50%, -50%)
  border: 0
  border-radius: 24%
  background: transparent
  cursor: default
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &.is-ready
    cursor: pointer

  &:focus-visible
    outline: 4px solid var(--fam-focus)
    outline-offset: 6px

.qb-scene
  position: absolute
  inset: 0
  display: block
  perspective: 520px

.qb-cube
  position: absolute
  inset: 0
  display: block
  transform-style: preserve-3d

// a soft shadow on the board under the die
.qb-die::after
  content: ''
  position: absolute
  left: 8%
  right: 8%
  bottom: -30%
  z-index: -1
  height: 18%
  border-radius: 50%
  background: radial-gradient(closest-side, rgba(10, 30, 40, 0.38), transparent)
  pointer-events: none

.qb-face
  position: absolute
  inset: 0
  display: grid
  grid-template-columns: repeat(3, 1fr)
  grid-template-rows: repeat(3, 1fr)
  padding: 12%
  box-sizing: border-box
  // (square sides: rounded ones leave holes at the corners and the green board shows through, Anton 9.12.2026)
  background: linear-gradient(145deg, #fff, #eef1ee)
  box-shadow: inset 0 0 0 3px rgba(31, 58, 52, 0.12)
  backface-visibility: hidden
  --pip: #3a9d6f

  &.is-v-2
    --pip: #d98b1d

  &.is-v-3
    --pip: #c0442f

.qb-face-art
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  object-fit: fill
  pointer-events: none

.qb-pip
  align-self: center
  justify-self: center
  width: 78%
  aspect-ratio: 1
  border-radius: 50%
  background: transparent

  &.is-on
    background: var(--pip)
    box-shadow: inset 0 -2px 3px rgba(0, 0, 0, 0.25)

@media (prefers-reduced-motion: no-preference)
  .qb-die.is-ready
    animation: qb-pulse 1.4s ease-in-out infinite

@keyframes qb-pulse
  50%
    transform: translate(-50%, -50%) scale(1.07)

// ── the panel under (or beside) the board ──
.qb-panel
  display: flex
  flex-direction: column
  gap: 14px
  width: 100%
  max-width: 36rem
  min-width: 0

.qb-roll
  :deep(.fam-card-body)
    gap: 4px

.qb-roll-n
  display: block
  color: var(--fam-ink)
  font-size: 1.4rem
  font-weight: 800

.qb-options
  display: grid
  grid-template-columns: minmax(0, 1fr)
  gap: 12px
  padding: 0 7px

.qb-reveal
  display: flex
  flex-direction: column
  gap: 12px
  width: 100%

.qb-action
  position: sticky
  bottom: 0
  z-index: 5
  margin-top: auto
  padding: 14px 0 max(14px, env(safe-area-inset-bottom))
  // the content scrolls softly under the button
  background: linear-gradient(to top, var(--lk-bg, #edf3f1) 70%, transparent)

  :deep(.fam-btn)
    width: 100%

.qb-rows
  display: flex
  flex-direction: column
  gap: 10px
  width: 100%
  margin: 0
  padding: 0
  list-style: none

.qb-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 10px
  flex-wrap: wrap

.qb-who
  display: flex
  align-items: center
  gap: 8px
  min-width: 0
  max-width: 100%

.qb-name
  max-width: 9em
  overflow: hidden
  color: var(--fam-ink)
  font-weight: 800
  text-overflow: ellipsis
  white-space: nowrap

.qb-nums
  display: flex
  gap: 8px

.qb-her
  color: var(--fam-muted)
  font-weight: 700

.qb-res-her
  display: block
  color: var(--fam-muted)
  font-size: 0.86rem

.qb-right
  display: block
  color: var(--fam-ink)
  font-size: 1.15rem
  font-weight: 800

.qb-right-text
  display: block
  margin-top: 2px
  color: var(--fam-ink)
  font-size: 1.05rem
  font-weight: 700

.qb-ref
  display: block
  color: var(--fam-muted)
  font-size: 0.9rem
  font-weight: 700

.qb-res
  display: flex
  align-items: center
  gap: 10px
  padding: 6px 12px 6px 8px
  border-radius: 999px
  background: var(--fam-card)
  border: 2px solid var(--fam-line-strong)
  color: var(--fam-ink)
  font-weight: 700

  &.is-right
    border-color: var(--fam-ok)

  &.is-wrong
    opacity: 0.8

.qb-res-t
  flex: 1
  min-width: 0
  text-align: left
  overflow-wrap: anywhere

.qb-mark
  font-size: 1.3rem
  font-weight: 800

.qb-res.is-right .qb-mark
  color: var(--fam-ok)

.qb-res.is-wrong .qb-mark
  color: var(--fam-bad)

// a phone held wide, or a tablet: the board at the left, the round at the right
@media (orientation: landscape) and (min-width: 720px)
  .qb-play
    flex-direction: row
    align-items: flex-start
    justify-content: center
    --board: min(48vw, calc((100vh - 190px) * 1.25), 40rem)

  .qb-play.is-ask, .qb-play.is-enter
    --board: min(42vw, calc((100vh - 190px) * 1.25), 34rem)

  // the board stays in view while the panel on the right is scrolled
  .qb-boardwrap:not(.is-big)
    position: sticky
    top: 12px
    width: auto

  // held wide: the lying board fills the height, the people stand in two columns in its middle
  .qb-boardwrap.is-big
    .qb-board
      width: unquote("min(100%, (100vh - 90px) * 1.25)")

    .qb-big-list
      grid-template-columns: repeat(2, minmax(0, 1fr))
      left: 16%
      right: 16%

  .qb-panel
    flex: 1
</style>
