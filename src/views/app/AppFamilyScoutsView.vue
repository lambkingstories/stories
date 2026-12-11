<script setup lang="ts">
/**
 * "Die Kundschafter" (id `scouts`, Plus; Anton 10.12.2026): a seek-and-remember board game of its own for two to four, on one device. Scouts walk
 * through the promised land, look under trees and report to Moses at the camp where the asked thing lies; the rules are in
 * `utils/scoutGame.ts`. Course of every family game: title screen, players page (names, figures, Lamby, how many discoveries, secret or open
 * looking), the game, the end. While it runs the game fills the whole display (Anton 11.12.2026): the painted land behind everything, a low
 * bar and the scroll on top, the die lying on the map (big in the middle while it is to be rolled). The painted pieces lie in `images/familie/kundschafter/` (while one is missing the map is drawn plain).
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
import { rollDie6 } from '@/utils/sheepGame'
import {
  CAMP,
  EDGES,
  FINDINGS,
  PLACES,
  TREES,
  TREE_SIDE,
  LANDMARKS,
  landmarkFile,
  SCOUT_GOALS,
  SCOUT_PLAYERS_MAX,
  SCOUT_PLAYERS_MIN,
  treeAt,
  botGo,
  botHelp,
  botKnows,
  botSee,
  botSend,
  carryOn,
  endTurn,
  finishWalk,
  goTo,
  helpCloud,
  helpEagle,
  helpScroll,
  meetDecide,
  moves,
  newScoutGame,
  quest,
  readScoutState,
  report,
  rolled,
  type Finding,
  type ScoutMind,
  type ScoutState
} from '@/utils/scoutGame'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { play } = useSfx()
const { displayName, hasCustomName } = useUserName()
const lambiPlay = useLambiPlayer()
const wins = useGameWins()
const { fast, set: setFast, ms } = useBoardSpeed()
/** How long a scout takes for one field (Anton 12.12.2026: they ran too fast). */
const STEP_MS = 460
const F = 'app.bigGames.scoutGame.'
const locked = computed(() => PREMIUM_TEASER && !hasFeature('family'))

const IMG = 'images/familie/kundschafter/'
/** The colour of the plate for every figure of the table. */
const TURN_COLORS = ['#d7263d', '#1e66f5', '#2e9e44', '#e0ae00', '#8e44ad', '#16a2b8', '#e67e22', '#7f8c8d']
const art = {
  map: prependBaseUrl('images/familie/szenen/wald.webp'),
  camp: prependBaseUrl(IMG + 'lager.webp'),
  stone: prependBaseUrl('images/familie/brett/feld.webp')
}
const missing = reactive<Record<string, boolean>>({})
const treeImg = (tree: number) => prependBaseUrl(IMG + landmarkFile(tree))
const landmarkName = (tree: number) => (tree >= 0 ? t(F + 'p_' + LANDMARKS[tree]) : '')
const findingImg = (f: Finding) => prependBaseUrl(`${IMG}fund-${String(FINDINGS.indexOf(f) + 1).padStart(2, '0')}.webp`)
const findingName = (f: Finding) => t(F + 'f_' + f)

// ── the setup ──
type Phase = 'start' | 'lobby' | 'play' | 'result'
const phase = ref<Phase>('start')
const SETUP_KEY = 'lk-scouts-setup-v1'
const names = reactive<string[]>(['', '', '', ''])
const playerCount = ref(2)
const goal = ref<number>(3)
const openLook = ref(false)

onMounted(() => {
  try {
    const s = JSON.parse(localStorage.getItem(SETUP_KEY) ?? 'null') as { names?: string[]; count?: number; goal?: number; open?: boolean } | null
    if (s) {
      s.names?.slice(0, 4).forEach((n, i) => (names[i] = typeof n === 'string' ? n : ''))
      if (Number.isInteger(s.count)) playerCount.value = Math.min(SCOUT_PLAYERS_MAX, Math.max(1, s.count!))
      if ((SCOUT_GOALS as readonly number[]).includes(s.goal ?? 0)) goal.value = s.goal!
      openLook.value = s.open === true
    }
  } catch {
    // the standard setup
  }
  if (!names[0] && hasCustomName.value) names[0] = displayName.value
  if (!lambiPlay.on.value && playerCount.value < SCOUT_PLAYERS_MIN) playerCount.value = SCOUT_PLAYERS_MIN
})
function saveSetup() {
  try {
    localStorage.setItem(SETUP_KEY, JSON.stringify({ names: names.map((n) => n.trim()), count: playerCount.value, goal: goal.value, open: openLook.value }))
  } catch {
    // only until the app is closed
  }
}
function setNames(next: string[]) {
  for (let i = 0; i < 4; i++) names[i] = next[i] ?? ''
}
const maxPeople = computed(() => (lambiPlay.on.value ? SCOUT_PLAYERS_MAX - 1 : SCOUT_PLAYERS_MAX))
const minPeople = computed(() => (lambiPlay.on.value ? 1 : SCOUT_PLAYERS_MIN))
const people = computed(() => Math.min(maxPeople.value, Math.max(minPeople.value, playerCount.value)))

// ── the game ──
const game = ref<ScoutState | null>(null)
const lambiLevel = ref<BotLevel | null>(null)
const humans = ref(2)
const mind = ref<ScoutMind>({})
const isHer = (seat: number) => !!lambiLevel.value && seat === humans.value
const seatOf = (seat: number) => (isHer(seat) ? LAMBI_SEAT : seat)
const nameOf = (seat: number) => (isHer(seat) ? LAMBI_NAME : names[seat]?.trim() || t('app.family.player', { n: seat + 1 }))
const herTurn = computed(() => !!game.value && isHer(game.value.turn))
const skill = () => lambiPlay.skillOf(lambiLevel.value ?? 'easy')

/** The two numbers that lie on the table (while they roll: the new ones). */
const dice = ref<number[]>([0, 0])
const spins = ref(0)
const rolling = ref(false)
/** A figure is walking: the board shows it field by field, and nothing else happens meanwhile. */
const walking = ref(false)
const shownAt = reactive<Record<number, number>>({})
/** With the pillar of cloud: the next tap on a hiding place is the goal. */
const helpMode = ref<'cloud' | null>(null)
/** Two equal numbers: the sheet with the three helps is open (it opens by itself; "walk as usual" closes it, the place beside the dice opens it again). */
const helpOpen = ref(false)
/** The finger holds the look button; and the child has looked at least once. */
const holding = ref(false)
const looked = ref(false)
/** The news of the last report. */
const news = ref<{ right: boolean; finding: Finding | null } | null>(null)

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
  state: ScoutState
  names: string[]
  humans: number
  lambi: BotLevel | null
  open: boolean
  mind: ScoutMind
}
const keep = useFamilySave<Snap>('scouts')
const kept = computed(() => (keep.saved.value && readScoutState(keep.saved.value.state) ? keep.saved.value : null))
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
  keep.save({ state: s, names: names.map((n) => n.trim()), humans: humans.value, lambi: lambiLevel.value, open: openLook.value, mind: mind.value })
}
function set(next: ScoutState) {
  game.value = next
  persist()
}

function begin(state: ScoutState) {
  fillScreen(true)
  stopTimers()
  game.value = state
  dice.value = state.rolled.length ? [...state.rolled] : [0, 0]
  rolling.value = false
  walking.value = false
  helpMode.value = null
  helpOpen.value = state.help && state.phase === 'move' && !(!!lambiLevel.value && state.turn === humans.value)
  Object.keys(shownAt).forEach((k) => delete shownAt[Number(k)])
  holding.value = false
  looked.value = false
  news.value = null
  phase.value = 'play'
  persist()
  botIfHers()
}
function start() {
  saveSetup()
  humans.value = people.value
  lambiLevel.value = lambiPlay.on.value ? lambiPlay.level.value : null
  mind.value = {}
  begin(newScoutGame(humans.value + (lambiLevel.value ? 1 : 0), goal.value))
}
function resume() {
  const s = kept.value
  const state = s ? readScoutState(s.state) : null
  if (!s || !state) {
    keep.clear()
    return
  }
  setNames(s.names)
  humans.value = s.humans
  playerCount.value = s.humans
  lambiLevel.value = isBotLevel(s.lambi) ? s.lambi : null
  openLook.value = !!s.open
  goal.value = state.goal
  mind.value = s.mind ?? {}
  begin(state)
  void play('tap')
}

function roll(byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'roll' || rolling.value || walking.value || (herTurn.value && !byHer)) return
  rolling.value = true
  news.value = null
  helpMode.value = null
  const a = rollDie6()
  const b = rollDie6()
  dice.value = [a, b]
  spins.value++
  void play('tap')
  later(
    () => {
      rolling.value = false
      void play('coin')
      // (two equal numbers: help may be asked for; Lamby feels it, too)
      let next = rolled(game.value!, a, b)
      if (!next.help && !moves(next).length) next = endTurn(next)
      set(next)
      helpOpen.value = next.help && next.phase === 'move' && !herTurn.value
      botIfHers()
    },
    reduced() ? 150 : ms(1050)
  )
}

/** A figure walks field by field (the way it has taken), then `done`. */
function walkAlong(seat: number, from: number, nodes: number[], done: () => void) {
  walking.value = true
  // (the figure stays where it stood until its first step)
  shownAt[seat] = from
  const step = reduced() ? 30 : ms(STEP_MS)
  nodes.forEach((node, n) =>
    later(() => {
      shownAt[seat] = node
      void play('tap')
    }, (n + 1) * step)
  )
  later(() => {
    delete shownAt[seat]
    walking.value = false
    done()
  }, (nodes.length + 1) * step + 120)
}

function tapPlace(place: number, byHer = false) {
  const s = game.value
  if (!s || walking.value || rolling.value || (herTurn.value && !byHer)) return
  if (s.phase === 'report') {
    const b = treeAt(place)
    if (b >= 0) tell(b, byHer)
    return
  }
  if (s.phase !== 'move') return
  const seat = s.turn
  if (helpMode.value === 'cloud') {
    const next = helpCloud(s, place)
    if (next === s) return
    helpMode.value = null
    flyTo(next, seat, place, byHer)
    return
  }
  const m = moves(s).find((x) => x.to === place)
  if (!m) return
  const next = goTo(s, place)
  holding.value = false
  looked.value = false
  walkAlong(seat, s.seats[seat]!.at, [...m.path], () => afterMove(next, byHer))
  set(next)
}
/** The pillar of cloud, the eagle's wings: the scout is carried, not walked. */
function flyTo(next: ScoutState, seat: number, place: number, byHer: boolean) {
  holding.value = false
  looked.value = false
  walkAlong(seat, game.value!.seats[seat]!.at, [place], () => afterMove(next, byHer))
  set(next)
}
/** What comes after a walk: look under the hiding place, the camp, the other number, or the end of the turn. */
function afterMove(next: ScoutState, byHer: boolean) {
  if (next.phase === 'peek') {
    // open looking: everybody sees it, and so does Lamby
    if (openLook.value && !byHer) see()
    if (byHer) herPeek()
  } else botIfHers()
}

/** Two equal numbers: help (pillar of cloud, eagle's wings, a new scroll). */
function useHelp(kind: 'cloud' | 'eagle' | 'scroll', byHer = false) {
  const s = game.value
  if (!s || !s.help || s.phase !== 'move' || walking.value || rolling.value || (herTurn.value && !byHer)) return
  void play('tap')
  helpOpen.value = false
  if (kind === 'cloud') {
    helpMode.value = 'cloud'
    return
  }
  if (kind === 'eagle') {
    const next = helpEagle(s)
    if (next === s) return
    flyTo(next, s.turn, CAMP, byHer)
    return
  }
  const next = helpScroll(s)
  if (next === s) return
  news.value = null
  set(next)
  void play('familyRight')
  botIfHers()
}

/** The place of the help beside the dice: a tap opens the sheet again (and takes the pillar of cloud back). */
function openHelp() {
  const s = game.value
  if (!s || !s.help || s.phase !== 'move' || herTurn.value || walking.value) return
  helpMode.value = null
  helpOpen.value = true
  void play('tap')
}
function helpInfo() {
  tip.value = t(F + 'helpInfo')
  toastN.value++
}

function finishNow() {
  const s = game.value
  if (!s || herTurn.value || walking.value) return
  const next = finishWalk(s)
  if (next === s) return
  set(next)
  botIfHers()
}

/** On the field of another scout: send him back to the camp, or let him be. */
function decideMeet(send: boolean, byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'meet' || walking.value || (herTurn.value && !byHer)) return
  if (lambiLevel.value) {
    if (send && byHer) lambiPlay.feel('glad')
    else if (send && s.meet?.some((j) => isHer(j))) lambiPlay.feel('oops')
  }
  if (send) void play('familyWrong')
  set(meetDecide(s, send))
  botIfHers()
}

/** Lamby keeps in mind (or not) what lies under the tree the scout on turn stands on. */
function see() {
  const s = game.value
  if (!s || !lambiLevel.value) return
  const b = treeAt(s.seats[s.turn]!.at)
  if (b >= 0) mind.value = botSee(mind.value, b, s.under[b]!, skill())
}
function herPeek() {
  see()
  later(closePeek, ms(openLook.value ? 2600 : 1600))
}
function closePeek() {
  const s = game.value
  if (!s || s.phase !== 'peek') return
  holding.value = false
  looked.value = false
  // (the other number may still be walked)
  set(carryOn(s))
  botIfHers()
}
function holdLook(on: boolean) {
  holding.value = on
  if (on) looked.value = true
}

function tell(tree: number | null, byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'report' || walking.value || (herTurn.value && !byHer)) return
  const asked = quest(s)
  const r = report(s, tree)
  if (r.right !== null) {
    news.value = { right: r.right, finding: r.right ? asked : null }
    void play(r.right ? 'familyRight' : 'familyWrong')
    if (lambiLevel.value) {
      // what was reported right, everybody knows
      if (r.right && tree !== null) mind.value = { ...mind.value, [tree]: asked }
      if (byHer) lambiPlay.feel(r.right ? 'glad' : 'oops')
      else if (r.right) lambiPlay.feel('cheer')
    }
  }
  set(r.state)
  if (r.state.phase === 'over') {
    later(finish, 1400)
    return
  }
  botIfHers()
}

/** Lamby's turn: she rolls, walks, looks and reports like everybody. */
function botIfHers() {
  const s = game.value
  if (!s || s.phase === 'over' || !herTurn.value) return
  later(() => {
    const now = game.value
    if (!now || !herTurn.value || rolling.value || walking.value) return
    if (now.phase === 'roll') roll(true)
    else if (now.phase === 'move') {
      const help = botHelp(now, mind.value, skill())
      if (help) {
        lambiPlay.feel('glad')
        if (help.kind === 'eagle') useHelp('eagle', true)
        else if (help.kind === 'scroll') useHelp('scroll', true)
        else {
          const next = helpCloud(now, help.place)
          if (next !== now) flyTo(next, now.turn, help.place, true)
        }
        return
      }
      const go = botGo(now, mind.value, skill())
      if (go >= 0) tapPlace(go, true)
      else set(endTurn(now))
    } else if (now.phase === 'peek') herPeek()
    else if (now.phase === 'report') tell(botKnows(now, mind.value), true)
    else if (now.phase === 'meet') decideMeet(botSend(skill()), true)
  }, ms(news.value ? BOT_THINK_MS * 2.2 : BOT_THINK_MS))
}

function finish() {
  const s = game.value
  if (!s || s.winner === null) return
  keep.clear()
  fillScreen(false)
  phase.value = 'result'
  void play('familyResult')
  wins.record('scouts', [nameOf(s.winner)])
  if (lambiLevel.value) {
    const hers = isHer(s.winner)
    lambiPlay.finish(hers ? 'lambi' : 'child', lambiLevel.value)
    lambiPlay.feel(hers ? 'glad' : 'cheer', 2600, hers ? 'iWon' : 'youWon')
  }
}
function leave() {
  stopTimers()
  fillScreen(false)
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
onMounted(() => {
  if (takeResume('scouts') && !locked.value) resume()
})

// ── the map ──
const at = (p: { x: number; y: number }) => ({ left: p.x + '%', top: p.y + '%' })
/** The ways between the fields, drawn as paths (Anton 12.12.2026: no little circles between the big ones). */
const ways = EDGES.map(([a, b]) => ({ key: `${Math.min(a, b)}-${Math.max(a, b)}`, x1: PLACES[a]!.x, y1: PLACES[a]!.y, x2: PLACES[b]!.x, y2: PLACES[b]!.y }))
/** What can be tapped now: only the fields the numbers reach light up. */
const open = computed(() => {
  const s = game.value
  const none = new Map<number, 'walk' | 'cloud' | 'tell'>()
  if (!s || herTurn.value || rolling.value || walking.value) return none
  if (s.phase === 'report') return new Map(TREES.map((b) => [b, 'tell' as const]))
  if (s.phase !== 'move' || helpOpen.value) return none
  if (helpMode.value === 'cloud') return new Map(TREES.filter((b) => b !== s.seats[s.turn]!.at).map((b) => [b, 'cloud' as const]))
  return new Map(moves(s).map((m) => [m.to, 'walk' as const]))
})
/** The ways one can walk now light up white all along. */
const litWays = computed(() => {
  const s = game.value
  const lit = new Set<string>()
  if (!s || s.phase !== 'move' || herTurn.value || rolling.value || walking.value || helpMode.value || helpOpen.value) return lit
  for (const m of moves(s)) {
    let from = s.seats[s.turn]!.at
    for (const node of m.path) {
      lit.add(`${Math.min(from, node)}-${Math.max(from, node)}`)
      from = node
    }
  }
  return lit
})
/** The number of the die that reaches a lit field (so that it is clear why it shines). */
const numOf = computed(() => {
  const s = game.value
  const out = new Map<number, number>()
  if (!s || s.phase !== 'move' || herTurn.value || rolling.value || walking.value || helpMode.value || helpOpen.value) return out
  for (const m of moves(s)) out.set(m.to, s.dice[m.used[0]!]!)
  return out
})
const figures = computed(() => {
  const s = game.value
  if (!s) return []
  return s.seats.map((x, seat) => {
    const here = (j: number) => shownAt[j] ?? s.seats[j]!.at
    const mates = s.seats.map((_, j) => (here(j) === here(seat) ? j : -1)).filter((j) => j >= 0)
    const k = mates.indexOf(seat)
    const spread = mates.length > 1 ? (k - (mates.length - 1) / 2) * 6.5 : 0
    const p = PLACES[shownAt[seat] ?? x.at]!
    return { seat, x: p.x + spread, y: p.y }
  })
})

const barPlayers = computed(() => (game.value?.seats ?? []).map((x, i) => ({ name: nameOf(i), score: `${x.found.length}/${game.value!.goal}`, index: seatOf(i), turn: game.value?.turn === i })))
const asked = computed(() => (game.value && game.value.quests.length ? quest(game.value) : null))
const me = computed(() => (game.value ? game.value.seats[game.value.turn] : undefined))
const peekFinding = computed(() => {
  const s = game.value
  if (!s || s.phase !== 'peek') return null
  const b = treeAt(s.seats[s.turn]!.at)
  return b >= 0 ? s.under[b]! : null
})
/** The trees beside their fields. */
const trees = TREES.map((place, tree) => ({
  tree,
  place,
  y: PLACES[place]!.y,
  style: { left: `calc(${PLACES[place]!.x}% + ${TREE_SIDE[tree]![0]}cqw)`, top: `calc(${PLACES[place]!.y}% + ${TREE_SIDE[tree]![1] * 1.25}cqw)` }
}))
/** The tree the scout on turn looks under. */
const peekTree = computed(() => (game.value ? treeAt(game.value.seats[game.value.turn]!.at) : -1))
/** The finding can be seen: open looking, or while the button is held; Lamby's secret look stays hers. */
const seen = computed(() => openLook.value || (holding.value && !herTurn.value))
/** The ONE instruction of the one on turn: always what to do now. */
const prompt = computed(() => {
  const s = game.value
  if (!s || herTurn.value) return ''
  if (rolling.value) return t(F + 'rolling')
  if (walking.value) return ''
  if (s.phase === 'roll') return t(F + 'roll')
  if (s.phase === 'meet') return t(F + 'meetHint')
  if (s.phase !== 'move') return ''
  if (helpOpen.value) return t(F + 'helpHint')
  if (helpMode.value === 'cloud') return t(F + 'cloudPick')
  if (s.dice.length === 1 && s.rolled.length === 2) return t(F + 'pickSecond', { n: s.dice[0] })
  return t(F + 'pick')
})
/** After a wrong report: one has to look into a hiding place again first. */
const note = computed(() => (game.value && !herTurn.value && game.value.phase !== 'roll' && !game.value.seats[game.value.turn]!.mayReport ? t(F + 'perkLook') : ''))
/** What has just happened is a short note on the map; `tip` is the explanation of the help (a tap on its place). */
const toastN = ref(0)
const tip = ref('')
watch(news, (v) => {
  tip.value = ''
  if (v) toastN.value++
})
const toastText = computed(() => tip.value || (news.value ? t(F + (news.value.right ? 'right' : 'wrong')) : ''))
const toastImg = computed(() => (!tip.value && news.value?.finding ? findingImg(news.value.finding) : ''))
const toastTone = computed(() => (tip.value || !news.value ? '' : news.value.right ? 'ok' : 'bad'))
/** The help has a fixed place beside the dice: grey (no two equal numbers), golden (tap it now). */
const helpReady = computed(() => !!game.value && game.value.help && game.value.phase === 'move' && !herTurn.value && !walking.value && !rolling.value)
const faceOf = (n: number) => prependBaseUrl(`images/familie/wuerfel6/${n}.webp`)
const helpFaces = computed(() => {
  const n = helpReady.value ? game.value!.rolled[0]! : 6
  return [faceOf(n), faceOf(n)]
})
const meetName = computed(() => (game.value?.meet?.length ? game.value.meet.map(nameOf).join(' & ') : ''))
const diceUsed = computed(() => {
  const s = game.value
  if (!s || s.phase === 'roll' || !s.rolled.length) return [false, false]
  // (a number is used up when it is no longer among the numbers that are left)
  const left = [...s.dice]
  return s.rolled.map((n) => {
    const k = left.indexOf(n)
    if (k < 0) return true
    left.splice(k, 1)
    return false
  })
})
const rollReady = computed(() => !!game.value && game.value.phase === 'roll' && !herTurn.value && !rolling.value && !walking.value)
const canFinish = computed(() => !!game.value && game.value.phase === 'move' && !herTurn.value && !walking.value && game.value.dice.length > 0 && game.value.dice.length < game.value.rolled.length)

// ── the end ──
const rows = computed<FamilyPodiumRow[]>(() => {
  const s = game.value
  if (!s) return []
  const order = s.seats.map((x, seat) => ({ seat, n: x.found.length })).sort((a, b) => b.n - a.n || a.seat - b.seat)
  return order.map((o, k) => ({
    rank: k > 0 && o.n === order[k - 1]!.n ? k : k + 1,
    name: nameOf(o.seat),
    score: t(F + 'found', { n: o.n, total: s.goal }),
    index: seatOf(o.seat)
  }))
})
const headline = computed(() => t('app.family.winner', { name: game.value && game.value.winner !== null ? nameOf(game.value.winner) : '' }))
const rules = computed(() => [1, 2, 3, 4, 5, 6].map((n) => t(F + `rule${n}`)))
defineExpose({ phase, game, roll, tapPlace, closePeek, tell, useHelp, finishNow, decideMeet, start, mind, openLook, helpMode, walking })
</script>

<template lang="pug">
  MapTable(:class="{ 'sc-full': phase === 'play' }" title="" game="scouts" @back="goBack")
    FamilyLambiMate(v-if="!locked && phase === 'result'")
    div(class="sc" data-test="scout-game")
      FamilyStart(v-if="locked" game="scouts" :name="t(F + 'hub')" :tagline="t(F + 'hubSub')" @play="showUpsell('family')")
        template(v-slot:extra)
          FamilyButton(quiet @click="showUpsell('family')") {{ t('app.family.lockedButton') }}

      FamilyStart(
        v-else-if="phase === 'start'"
        game="scouts"
        :name="t(F + 'hub')"
        :tagline="t(F + 'hubSub')"
        :rules="rules"
        :resume-info="resumeInfo"
        @play="phase = 'lobby'"
        @resume="resume"
      )

      FamilyLobby(
        v-else-if="phase === 'lobby'"
        game="scouts"
        :lambi="true"
        :count="people"
        :names="names"
        :min="minPeople"
        :max="maxPeople"
        @update:count="playerCount = $event"
        @update:names="setNames"
        @go="start"
      )
        template(v-slot:settings)
          FamilyCard(:title="t(F + 'goalHead')")
            div(class="sc-chips" role="radiogroup" :aria-label="t(F + 'goalHead')")
              FamilyChip(v-for="n in SCOUT_GOALS" :key="n" round :selected="goal === n" :data-test="`scout-goal-${n}`" @click="goal = n") {{ n }}
          FamilyCard(:title="t(F + 'peekHead')")
            div(class="sc-chips" role="radiogroup" :aria-label="t(F + 'peekHead')")
              FamilyChip(:selected="!openLook" data-test="scout-secret" @click="openLook = false") {{ t(F + 'peekSecret') }}
              FamilyChip(:selected="openLook" data-test="scout-open" @click="openLook = true") {{ t(F + 'peekOpen') }}
            span(class="sc-fine") {{ t(F + (openLook ? 'peekOpenFine' : 'peekSecretFine')) }}
          FamilyCard(:title="t('app.bigGames.familyFlow.speedHead')")
            div(class="sc-chips" role="radiogroup" :aria-label="t('app.bigGames.familyFlow.speedHead')")
              FamilyChip(:selected="!fast" data-test="speed-normal" @click="setFast(false)") {{ t('app.bigGames.familyFlow.speedNormal') }}
              FamilyChip(:selected="fast" data-test="speed-fast" @click="setFast(true)") {{ t('app.bigGames.familyFlow.speedFast') }}

      div(v-else-if="phase === 'play' && game" class="sc-screen" data-test="scout-screen")
        img(v-if="!missing.map" class="sc-bg" :src="art.map" alt="" draggable="false" @error="missing.map = true")
        div(class="sc-top")
          FamilyGameBar(game="scouts" compact :title="t(F + 'hub')" :players="barPlayers" :leave-text="t('app.bigGames.familyFlow.leaveKept')" @leave="leave")
          //- what Moses wants to know now
          div(v-if="asked" class="sc-quest" data-test="scout-quest")
            img(:src="findingImg(asked)" alt="" draggable="false")
            span
              small {{ t(F + 'asks') }}
              strong {{ t(F + 'where', { thing: findingName(asked) }) }}
          //- whose turn it is and the ONE thing to do now (what has just happened is a note on the map, the help has its place below)
          FamilyTurnPlate(
            v-if="game.phase !== 'report' || herTurn"
            :name="t(F + 'turn', { name: nameOf(game.turn) })"
            :index="seatOf(game.turn)"
            :color="TURN_COLORS[seatOf(game.turn) % TURN_COLORS.length]"
            :hint="prompt"
            :note="note"
            :thinking="herTurn && !walking && !rolling && game.phase !== 'meet'"
            :yours="!herTurn"
          )
          //- at the camp: above the map, so that every hiding place can be tapped
          div(v-if="game.phase === 'report' && !herTurn" class="sc-report" data-test="scout-report")
            span {{ t(F + 'campAsk') }}
            button(type="button" class="sc-wait" data-test="scout-wait" @click="tell(null)") {{ t(F + 'wait') }}

        div(class="sc-mapwrap")
         div(class="sc-map" data-test="scout-map" :style="{ '--walk': Math.round(ms(STEP_MS) * 0.9) + 'ms' }")
          FamilyBoardToast(:text="toastText" :n="toastN" :image="toastImg" :tone="toastTone")
          //- the ways between the fields: drawn as paths; the ones one can walk now shine white
          svg(class="sc-ways" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true")
            line(v-for="w in ways" :key="'b' + w.key" class="sc-way-edge" :x1="w.x1" :y1="w.y1" :x2="w.x2" :y2="w.y2")
            line(v-for="w in ways" :key="'w' + w.key" :class="['sc-way', { 'is-lit': litWays.has(w.key) }]" :x1="w.x1" :y1="w.y1" :x2="w.x2" :y2="w.y2")
          span(class="sc-camp" :style="at(PLACES[CAMP])")
            img(v-if="!missing.camp" :src="art.camp" alt="" draggable="false" @error="missing.camp = true")
          button(
            v-for="(p, i) in PLACES"
            :key="'pl' + i"
            type="button"
            :class="['sc-place', { 'is-treefield': treeAt(i) >= 0, 'is-camp': i === CAMP }, open.get(i) ? 'is-' + open.get(i) : '']"
            :style="treeAt(i) >= 0 ? at(p) : { ...at(p), backgroundImage: `url(${art.stone})` }"
            :disabled="!open.get(i)"
            :aria-label="i === CAMP ? t(F + 'camp') : treeAt(i) >= 0 ? landmarkName(treeAt(i)) : String(i + 1)"
            :data-test="`scout-place-${i}`"
            @click="tapPlace(i)"
          )
            span(v-if="numOf.get(i)" class="sc-num" aria-hidden="true") {{ numOf.get(i) }}
          button(
            v-for="tr in trees"
            :key="'tr' + tr.tree"
            type="button"
            :class="['sc-tree', open.get(tr.place) ? 'is-' + open.get(tr.place) : '']"
            :style="{ ...tr.style, zIndex: tr.y > 50 ? 2 : 1 }"
            :disabled="!open.get(tr.place)"
            tabindex="-1"
            aria-hidden="true"
            :data-test="`scout-tree-${tr.tree}`"
            @click="tapPlace(tr.place)"
          )
            img(v-if="!missing['tree' + tr.tree]" :src="treeImg(tr.tree)" alt="" draggable="false" @error="missing['tree' + tr.tree] = true")
          span(v-for="f in figures" :key="'s' + f.seat" :class="['sc-figure', { 'is-turn': f.seat === game.turn, 'is-walking': walking && f.seat === game.turn }]" :style="at(f)")
            MapToken(:index="seatOf(f.seat)" :size="36" disc)

          //- on the field of another scout
          div(v-if="game.phase === 'meet' && !herTurn && !walking" class="sc-meet" data-test="scout-meet")
            strong {{ t(F + 'meetHead', { name: meetName }) }}
            FamilyButton(data-test="scout-send" @click="decideMeet(true)") {{ t(F + 'sendBack') }}
            FamilyButton(quiet data-test="scout-letgo" @click="decideMeet(false)") {{ t(F + 'letGo') }}

          //- two equal numbers: the three helps, plain to choose (or walk as usual)
          div(v-if="helpOpen && helpReady" class="sc-helpsheet" data-test="scout-help" role="dialog" :aria-label="t(F + 'helpHead')")
            strong {{ t(F + 'helpHead') }}
            button(type="button" class="sc-helpbtn" data-test="scout-help-cloud" @click="useHelp('cloud')")
              b {{ t(F + 'help_cloud') }}
              small {{ t(F + 'help_cloud_fine') }}
            button(type="button" class="sc-helpbtn" data-test="scout-help-eagle" @click="useHelp('eagle')")
              b {{ t(F + 'help_eagle') }}
              small {{ t(F + 'help_eagle_fine') }}
            button(type="button" class="sc-helpbtn" data-test="scout-help-scroll" @click="useHelp('scroll')")
              b {{ t(F + 'help_scroll') }}
              small {{ t(F + 'help_scroll_fine') }}
            button(type="button" class="sc-helpbtn is-quiet" data-test="scout-help-walk" @click="helpOpen = false")
              b {{ t(F + 'help_walk') }}

        //- below the map, always the same: Lamby (left), the help in its fixed place, the two dice in their corner (right)
        FamilyLambiMate(v-if="lambiLevel" docked :thinking="herTurn && !walking")
        div(:class="['sc-foot', { 'has-lamby': !!lambiLevel }]")
          div(class="sc-mid")
            FamilyButton(v-if="canFinish" class="sc-finish" data-test="scout-finish" @click="finishNow") {{ t(F + 'finishWalk', { n: game.dice[0] }) }}
            FamilyBonusSlot(v-else :images="helpFaces" :title="t(F + 'slotTitle')" :sub="t(F + (helpReady ? 'slotReady' : 'slotNone'))" :state="helpReady ? 'ready' : 'none'" data-test="scout-help-slot" @use="openHelp" @info="helpInfo")
          FamilyDiceBox(:values="dice" :used="diceUsed" :spins="spins" :fast="fast" :ready="rollReady" :label="t(F + 'rollCap')" :caption="t(F + 'rollCap')" @roll="roll()")

      FamilyPodium(v-else-if="phase === 'result'" game="scouts" :headline="headline" :rows="rows" :winner-index="rows[0]?.index" @again="start" @change="phase = 'lobby'" @exit="goBackToOrigin(router, { name: 'app-family' })")
        template(v-slot:extra)
          FamilyCard(compact)
            span(class="sc-verse") „{{ t(F + 'verse') }}“
            span(class="sc-fine") {{ t(F + 'verseRef') }}

    //- in the hiding place
    div(v-if="phase === 'play' && game && game.phase === 'peek' && peekFinding && !walking" class="sc-peek" role="dialog" aria-modal="true" data-test="scout-peek")
      h2 {{ herTurn ? t(F + 'lambiPeek') : t(F + 'peekTurn', { name: nameOf(game.turn) }) }}
      p(v-if="!openLook && !herTurn" class="sc-fine") {{ t(F + 'lookAway') }}
      div(class="sc-peek-pic")
        template(v-if="seen")
          img(class="sc-peek-find" :src="findingImg(peekFinding)" alt="" draggable="false" data-test="scout-finding")
          strong {{ findingName(peekFinding) }}
        template(v-else)
          img(class="sc-peek-tree" :src="treeImg(peekTree)" alt="" draggable="false")
          strong {{ landmarkName(peekTree) }}
      template(v-if="!herTurn")
        button(
          v-if="!openLook"
          type="button"
          class="sc-hold"
          data-test="scout-hold"
          @pointerdown.prevent="holdLook(true)"
          @pointerup="holdLook(false)"
          @pointerleave="holdLook(false)"
          @pointercancel="holdLook(false)"
          @keydown.space.enter.prevent="holdLook(true)"
          @keyup.space.enter="holdLook(false)"
          @contextmenu.prevent
        ) {{ t(F + 'hold') }}
        FamilyButton(:quiet="!openLook && !looked" :disabled="!openLook && !looked" data-test="scout-done" @click="closePeek") {{ t(F + 'done') }}
</template>

<style scoped lang="sass">
.sc
  display: flex
  flex-direction: column
  gap: 16px
  min-height: 100%
  max-width: 60rem
  margin: 0 auto
  padding: 6px 0 24px

.sc-chips
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 14px

.sc-fine
  display: block
  margin: 0
  color: var(--fam-muted)
  font-size: 1rem
  font-weight: 600
  line-height: 1.3
  text-align: center

// ── the running game fills the display (the body of the table is lifted over its head for it) ──
.sc-full :deep(.mt-body)
  z-index: 5

.sc-screen
  position: fixed
  inset: 0
  z-index: 10
  display: flex
  flex-direction: column
  overflow: hidden
  background: #4d6b3a

// the painted land behind everything; it steps back a little, so that the ways and the places are seen at once
.sc-bg
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  object-fit: cover
  filter: saturate(0.82) brightness(0.88) blur(0.5px)
  pointer-events: none

// (above everything of the game: the question "End the game?" opens inside this bar and must never lie under the die)
.sc-top
  position: relative
  z-index: 100
  flex: none
  display: flex
  flex-direction: column
  align-items: center
  gap: 6px

  :deep(.fam-bar)
    align-self: stretch

.sc-quest
  display: flex
  align-items: center
  gap: 10px
  box-sizing: border-box
  width: calc(100% - 16px)
  max-width: 30rem
  padding: 4px 14px 4px 5px
  border: 2px solid var(--fam-gold)
  border-radius: 999px
  background: var(--fam-card)
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)

  img
    flex: none
    width: 46px
    height: 46px
    border-radius: 50%
    object-fit: cover

  span
    display: flex
    flex-direction: column
    min-width: 0

  small
    color: var(--fam-muted)
    font-weight: 700
    line-height: 1.1

  strong
    font-size: 1.02rem
    line-height: 1.2

@media (max-height: 700px)
  .sc-quest
    padding: 2px 12px 2px 4px

    img
      width: 36px
      height: 36px

    strong
      font-size: 0.95rem

// the land with its ways: all the room that is left; on a short screen the map gets narrower instead of being squeezed flat
.sc-mapwrap
  flex: 1
  min-height: 0
  display: grid
  place-items: center
  width: 100%
  max-width: 44rem
  margin: 0 auto
  container-type: size

.sc-map
  position: relative
  box-sizing: border-box
  width: unquote('min(100cqw, 88cqh)')
  height: 100cqh
  container-type: size

.sc-camp, .sc-place, .sc-tree, .sc-figure
  position: absolute
  transform: translate(-50%, -50%)

// the ways between the fields: a sandy path with a dark edge (the lines are stretched with the map, the thickness stays)
.sc-ways
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  overflow: visible
  pointer-events: none

.sc-way-edge, .sc-way
  stroke-linecap: round
  vector-effect: non-scaling-stroke
  fill: none

.sc-way-edge
  stroke: rgba(70, 45, 15, 0.7)
  stroke-width: 15px

.sc-way
  stroke: #f1deb0
  stroke-width: 10px

  // a way one can walk now: it shines white all along
  &.is-lit
    stroke: #fff
    stroke-width: 11px
    filter: drop-shadow(0 0 5px rgba(255, 255, 255, 0.95))

.sc-camp
  width: 46cqw
  aspect-ratio: 2
  margin-top: 4cqw
  pointer-events: none

  img
    width: 100%
    height: 100%
    object-fit: contain

.sc-place
  width: 8.4cqw
  aspect-ratio: 1
  z-index: 3
  display: grid
  place-items: center
  padding: 0
  border: 0
  border-radius: 50%
  background: #f6e2b3 center / cover
  box-shadow: 0 1px 4px rgba(30, 20, 0, 0.65)
  -webkit-tap-highlight-color: transparent

  // the field of a hiding place: green all over, with no shine of its own (only the ones the numbers reach light up)
  &.is-treefield
    width: 9cqw
    background: #1f7a35
    box-shadow: 0 0 0 2px rgba(10, 50, 20, 0.75), 0 2px 5px rgba(10, 20, 0, 0.7)

  &.is-camp
    width: 13cqw

  // within reach: it shines white and pulses (green stays for the places where something can be found, Anton 11.12.2026)
  &.is-walk, &.is-tell, &.is-cloud
    cursor: pointer
    box-shadow: 0 0 0 3.5px #fff, 0 0 13px 6px rgba(255, 255, 255, 0.95)

  // (reached by the pillar of cloud only: a light blue shine)
  &.is-cloud
    box-shadow: 0 0 0 3.5px #fff, 0 0 13px 6px rgba(160, 215, 255, 0.95)

.sc-tree
  width: 18cqw
  aspect-ratio: 4 / 5
  padding: 0
  border: 0
  background: transparent
  -webkit-tap-highlight-color: transparent

  &::before
    content: ''
    position: absolute
    left: -6%
    right: -6%
    top: 6%
    bottom: 6%
    border-radius: 50%
    background: radial-gradient(closest-side, rgba(255, 248, 205, 0.92), rgba(255, 240, 170, 0.55) 60%, transparent)
    opacity: 0.55

  img
    position: relative
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 4px 4px rgba(20, 30, 0, 0.55))
    pointer-events: none

  &.is-walk::before, &.is-tell::before, &.is-cloud::before
    opacity: 1

  &.is-walk img, &.is-tell img
    filter: drop-shadow(0 0 7px rgba(255, 255, 255, 1)) drop-shadow(0 3px 4px rgba(20, 30, 0, 0.5))
    cursor: pointer

  &.is-cloud img
    filter: drop-shadow(0 0 7px rgba(190, 225, 255, 1)) drop-shadow(0 3px 4px rgba(20, 30, 0, 0.5))

@media (prefers-reduced-motion: no-preference)
  .sc-place.is-walk, .sc-place.is-cloud, .sc-place.is-tell
    animation: sc-glow 1.1s ease-in-out infinite

@keyframes sc-glow
  50%
    transform: translate(-50%, -50%) scale(1.14)

.sc-figure
  z-index: 4
  pointer-events: none
  transition: left var(--walk, 0.4s) linear, top var(--walk, 0.4s) linear

  &.is-turn
    z-index: 5

// below the map: Lamby has her place on the left (when she plays), the dice their corner on the right, the help between them
.sc-foot
  position: relative
  z-index: 7
  flex: none
  display: flex
  align-items: center
  gap: 8px
  box-sizing: border-box
  width: 100%
  max-width: 44rem
  margin: 0 auto
  // (always the same height: the map must not jump)
  height: 112px
  padding: 4px max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))

  &.has-lamby
    padding-left: 112px

.sc-mid
  flex: 1
  min-width: 0
  display: flex
  align-items: center
  justify-content: center
  container-type: inline-size

.sc-finish
  width: auto
  min-height: 52px
  padding: 6px 14px
  font-size: 0.95rem
  line-height: 1.15

// the number of the die on a field that shines
.sc-num
  position: absolute
  right: -22%
  top: -22%
  display: grid
  place-items: center
  min-width: 20px
  height: 20px
  padding: 0 3px
  box-sizing: border-box
  border-radius: 10px
  background: var(--fam-gold)
  color: var(--fam-on-gold)
  box-shadow: 0 0 0 2px #fff
  font-size: 0.82rem
  font-weight: 800
  line-height: 1
  pointer-events: none

// two equal numbers: the sheet with the three helps, at the lower edge of the map
.sc-helpsheet
  position: absolute
  z-index: 60
  left: 50%
  bottom: 6px
  transform: translateX(-50%)
  display: grid
  grid-template-columns: repeat(3, minmax(0, 1fr))
  gap: 8px
  box-sizing: border-box
  width: min(calc(100% - 16px), 26rem)
  padding: 12px
  border: 3px solid var(--fam-gold)
  border-radius: 22px
  background: var(--fam-card)
  box-shadow: 0 14px 30px rgba(20, 30, 0, 0.45)
  color: var(--fam-ink)
  text-align: center

  strong
    grid-column: 1 / -1
    font-size: 1.12rem
    line-height: 1.2

.sc-helpbtn
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 3px
  min-height: 68px
  padding: 6px 4px
  border: 2px solid var(--fam-gold)
  border-radius: 16px
  background: color-mix(in srgb, var(--fam-gold) 22%, var(--fam-card))
  color: var(--fam-ink)
  font: inherit
  line-height: 1.12
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  b
    font-size: unquote('clamp(0.78rem, 3.7cqw, 0.95rem)')
    font-weight: 800

  small
    font-size: 0.76rem
    font-weight: 700
    color: var(--fam-muted)

  &.is-quiet
    grid-column: 1 / -1
    min-height: 46px
    border-color: color-mix(in srgb, var(--fam-ink) 25%, transparent)
    background: var(--fam-card)

// on the field of another scout
.sc-meet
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
  color: var(--fam-ink)
  text-align: center

  strong
    font-size: 1.1rem
    line-height: 1.2

  :deep(.fam-btn)
    width: 100%

@media (prefers-reduced-motion: no-preference)
  .sc-figure.is-walking
    animation: sc-hop var(--walk, 0.4s) ease-in-out infinite

@keyframes sc-hop
  50%
    margin-top: -5px

.sc-report
  display: flex
  align-items: center
  gap: 10px
  box-sizing: border-box
  width: calc(100% - 16px)
  max-width: 30rem
  padding: 6px 8px 6px 14px
  border: 2px solid var(--fam-gold)
  border-radius: 18px
  background: var(--fam-card)
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)

  span
    flex: 1
    min-width: 0
    font-size: 0.95rem
    font-weight: 800
    line-height: 1.2

.sc-wait
  flex: none
  min-height: 42px
  padding: 4px 14px
  border: 2px solid var(--fam-primary)
  border-radius: 999px
  background: var(--fam-card)
  color: var(--fam-primary-ink)
  font: inherit
  font-size: 0.9rem
  font-weight: 800
  cursor: pointer

.sc-verse
  display: block
  color: var(--fam-ink)
  font-size: 1.05rem
  font-weight: 700
  line-height: 1.4
  text-align: center

// the look into the hiding place covers everything
.sc-peek
  position: fixed
  inset: 0
  z-index: 40
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 16px
  box-sizing: border-box
  padding: 24px 20px max(24px, env(safe-area-inset-bottom))
  background: var(--lk-bg, #edf3f1)
  color: var(--fam-ink)
  text-align: center

  h2
    margin: 0
    font-size: 1.4rem
    font-weight: 800

  :deep(.fam-btn)
    width: min(100%, 22rem)

.sc-peek-pic
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  gap: 10px
  min-height: 270px

  strong
    font-size: 1.2rem

.sc-peek-find
  width: min(68vw, 240px)
  aspect-ratio: 1
  border-radius: 50%
  object-fit: cover
  box-shadow: 0 0 0 6px var(--fam-gold), var(--fam-shadow)

.sc-peek-tree
  width: min(56vw, 210px)
  filter: drop-shadow(0 10px 12px rgba(20, 30, 0, 0.35))

.sc-hold
  width: min(100%, 22rem)
  min-height: 68px
  border: 0
  border-radius: 999px
  background: var(--fam-accent)
  box-shadow: 0 5px 0 rgba(0, 0, 0, 0.25)
  color: var(--fam-on-accent)
  font: inherit
  font-size: 1.15rem
  font-weight: 800
  cursor: pointer
  user-select: none
  -webkit-user-select: none
  -webkit-touch-callout: none
  touch-action: none

  &:active
    transform: translateY(3px)

@media (orientation: landscape)
  .sc-top
    flex-direction: row
    align-items: center
    gap: 10px
    padding-right: 10px

    :deep(.fam-bar)
      flex: 1

  .sc-quest
    width: auto

  .sc-peek-pic
    min-height: 150px

  .sc-peek-find
    width: 140px
</style>
