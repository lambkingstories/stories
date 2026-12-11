<script setup lang="ts">
/**
 * "Die Kundschafter" (id `scouts`, Plus; Anton 10.12.2026): a seek-and-remember board game of its own for two to four, on one device. Scouts walk
 * through the promised land, look under trees and report to Moses at the camp where the asked thing lies; the rules are in
 * `utils/scoutGame.ts`. Course of every family game: title screen, players page (names, figures, Lamby, how many discoveries, secret or open
 * looking), the game, the end. While it runs the game fills the whole display (Anton 11.12.2026): the painted land behind everything, a low
 * bar and the scroll on top, the die lying on the map (big in the middle while it is to be rolled). The painted pieces lie in `images/familie/kundschafter/` (while one is missing the map is drawn plain).
 */
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import MapTable from '@/components/molecules/map/MapTable.vue'
import MapToken from '@/components/molecules/map/MapToken.vue'
import FamilyButton from '@/components/molecules/family/FamilyButton.vue'
import FamilyCard from '@/components/molecules/family/FamilyCard.vue'
import FamilyChip from '@/components/molecules/family/FamilyChip.vue'
import FamilyDie from '@/components/molecules/family/FamilyDie.vue'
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
  botKnows,
  botSee,
  choices,
  endTurn,
  goTo,
  newScoutGame,
  quest,
  readScoutState,
  report,
  rolled,
  takeCourage,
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
const F = 'app.bigGames.scoutGame.'
const locked = computed(() => PREMIUM_TEASER && !hasFeature('family'))

const IMG = 'images/familie/kundschafter/'
const art = {
  map: prependBaseUrl(IMG + 'karte-wald-tag.webp'),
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

const die = ref(0)
const spins = ref(0)
const rolling = ref(false)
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
  die.value = state.die
  rolling.value = false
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
  if (!s || s.phase !== 'roll' || rolling.value || (herTurn.value && !byHer)) return
  rolling.value = true
  news.value = null
  die.value = rollDie6()
  spins.value++
  void play('tap')
  later(
    () => {
      rolling.value = false
      void play('coin')
      set(rolled(game.value!, die.value))
      botIfHers()
    },
    reduced() ? 150 : 1050
  )
}
function courage() {
  const s = game.value
  if (!s || herTurn.value || rolling.value) return
  const next = takeCourage(s)
  if (next === s) return
  set(next)
  roll()
}
function tapPlace(place: number, byHer = false) {
  const s = game.value
  if (!s || (herTurn.value && !byHer)) return
  if (s.phase === 'report') {
    const b = treeAt(place)
    if (b >= 0) tell(b, byHer)
    return
  }
  const next = goTo(s, place)
  if (next === s) return
  void play('tap')
  holding.value = false
  looked.value = false
  set(next)
  if (next.phase === 'peek') {
    // open looking: everybody sees it, and so does Lamby
    if (openLook.value && !byHer) see()
    if (byHer) herPeek()
  } else botIfHers()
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
  later(closePeek, openLook.value ? 2600 : 1600)
}
function closePeek() {
  const s = game.value
  if (!s || s.phase !== 'peek') return
  holding.value = false
  looked.value = false
  set(endTurn(s))
  botIfHers()
}
function holdLook(on: boolean) {
  holding.value = on
  if (on) looked.value = true
}

function tell(tree: number | null, byHer = false) {
  const s = game.value
  if (!s || s.phase !== 'report' || (herTurn.value && !byHer)) return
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
    if (!now || !herTurn.value || rolling.value) return
    if (now.phase === 'roll') roll(true)
    else if (now.phase === 'move') tapPlace(botGo(now, mind.value, skill()), true)
    else if (now.phase === 'peek') herPeek()
    else if (now.phase === 'report') tell(botKnows(now, mind.value), true)
  }, news.value ? BOT_THINK_MS * 2.2 : BOT_THINK_MS)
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
/** The small painted stones between two fields: they show the ways (as many as fit into the gap; the map is 4 : 5, so heights count 1.25). */
const pebbles = EDGES.flatMap(([a, b]) => {
  const p = PLACES[a]!
  const q = PLACES[b]!
  const length = Math.hypot(q.x - p.x, (q.y - p.y) * 1.25)
  const n = Math.max(1, Math.round((length - 7.4) / 3.5))
  return Array.from({ length: n }, (_, i) => {
    const k = (3.7 + ((length - 7.4) * (i + 0.5)) / n) / length
    return { key: `${a}-${b}-${i}`, a, b, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }
  })
})
const open = computed(() => {
  const s = game.value
  if (!s || herTurn.value || rolling.value) return new Map<number, 'walk' | 'cloud' | 'tell'>()
  if (s.phase === 'report') return new Map(TREES.map((b) => [b, 'tell' as const]))
  const c = choices(s)
  return new Map<number, 'walk' | 'cloud'>([...c.walk.map((p) => [p, 'walk' as const] as const), ...c.cloud.map((p) => [p, 'cloud' as const] as const)])
})
/** The stones of the ways one can walk now light up (white; only the fields are green, Anton 11.12.2026). */
const litWays = computed(() => {
  const s = game.value
  if (!s || s.phase !== 'move' || herTurn.value || rolling.value) return new Set<string>()
  const on = new Set<number>([s.seats[s.turn]!.at, ...choices(s).walk])
  return new Set(pebbles.filter((p) => on.has(p.a) && on.has(p.b)).map((p) => p.key))
})
/** The die lies big in the middle while it is to be rolled, else small in the corner. */
const dieInMiddle = computed(() => !!game.value && game.value.phase === 'roll' && !news.value)
const figures = computed(() => {
  const s = game.value
  if (!s) return []
  return s.seats.map((x, seat) => {
    const mates = s.seats.map((y, j) => (y.at === x.at ? j : -1)).filter((j) => j >= 0)
    const k = mates.indexOf(seat)
    const spread = mates.length > 1 ? (k - (mates.length - 1) / 2) * 6.5 : 0
    const p = PLACES[x.at]!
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
const prompt = computed(() => {
  const s = game.value
  if (!s || rolling.value) return ''
  if (herTurn.value) return t(F + 'lambiWalk')
  if (s.phase === 'roll') return t(F + 'roll')
  if (s.phase === 'move') return s.die === 6 ? t(F + 'cloud') : t(F + 'pick')
  return ''
})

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
const rules = computed(() => [1, 2, 3, 4, 5].map((n) => t(F + `rule${n}`)))
defineExpose({ phase, game, roll, tapPlace, closePeek, tell, courage, start, mind, openLook })
</script>

<template lang="pug">
  MapTable(:class="{ 'sc-full': phase === 'play' }" title="" game="scouts" @back="goBack")
    FamilyLambiMate(v-if="!locked && (phase === 'play' || phase === 'result')")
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
          //- at the camp: above the map, so that every hiding place can be tapped
          div(v-if="game.phase === 'report' && !herTurn" class="sc-report" data-test="scout-report")
            span {{ t(F + 'campAsk') }}
            button(type="button" class="sc-wait" data-test="scout-wait" @click="tell(null)") {{ t(F + 'wait') }}

        div(class="sc-map" data-test="scout-map")
          span(v-for="p in pebbles" :key="p.key" :class="['sc-pebble', { 'is-lit': litWays.has(p.key) }]" :style="{ ...at(p), backgroundImage: `url(${art.stone})` }")
          span(class="sc-camp" :style="at(PLACES[CAMP])")
            img(v-if="!missing.camp" :src="art.camp" alt="" draggable="false" @error="missing.camp = true")
          button(
            v-for="(p, i) in PLACES"
            :key="'pl' + i"
            type="button"
            :class="['sc-place', { 'is-treefield': treeAt(i) >= 0, 'is-camp': i === CAMP }, open.get(i) ? 'is-' + open.get(i) : '']"
            :style="treeAt(i) >= 0 || open.get(i) ? at(p) : { ...at(p), backgroundImage: `url(${art.stone})` }"
            :disabled="!open.get(i)"
            :aria-label="i === CAMP ? t(F + 'camp') : treeAt(i) >= 0 ? landmarkName(treeAt(i)) : String(i + 1)"
            :data-test="`scout-place-${i}`"
            @click="tapPlace(i)"
          )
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
          span(v-for="f in figures" :key="'s' + f.seat" :class="['sc-figure', { 'is-turn': f.seat === game.turn }]" :style="at(f)")
            MapToken(:index="seatOf(f.seat)" :size="36" disc)

          //- what to do now, or how the report went
          div(v-if="news" :class="['sc-say', 'sc-news', { 'is-right': news.right }]" role="status" data-test="scout-news")
            img(v-if="news.finding" :src="findingImg(news.finding)" alt="" draggable="false")
            strong {{ t(F + (news.right ? 'right' : 'wrong')) }}
          div(v-else-if="game.phase !== 'report' || herTurn" class="sc-say" role="status" data-test="scout-say")
            strong {{ t(F + 'turn', { name: nameOf(game.turn) }) }}
            span(v-if="prompt") {{ prompt }}

          //- the die lies on the land
          div(v-if="game.phase !== 'report' || herTurn" :class="['sc-die', { 'is-middle': dieInMiddle }]")
            FamilyDie(:value="die" :spins="spins" :size="68" :ready="game.phase === 'roll' && !herTurn && !rolling" :label="t(F + 'roll')" @roll="roll()")
          button(v-if="game.phase === 'move' && !herTurn && !rolling && me && me.courage > 0" type="button" class="sc-courage" data-test="scout-courage" @click="courage") {{ t(F + 'courage', { n: me.courage }) }}

      FamilyPodium(v-else-if="phase === 'result'" game="scouts" :headline="headline" :rows="rows" :winner-index="rows[0]?.index" @again="start" @change="phase = 'lobby'" @exit="goBackToOrigin(router, { name: 'app-family' })")
        template(v-slot:extra)
          FamilyCard(compact)
            span(class="sc-verse") „{{ t(F + 'verse') }}“
            span(class="sc-fine") {{ t(F + 'verseRef') }}

    //- in the hiding place
    div(v-if="phase === 'play' && game && game.phase === 'peek' && peekFinding" class="sc-peek" role="dialog" aria-modal="true" data-test="scout-peek")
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
  filter: saturate(0.72) brightness(0.8) blur(0.6px)
  pointer-events: none

.sc-top
  position: relative
  z-index: 6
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

// the land with its ways: all the room that is left
.sc-map
  position: relative
  flex: 1
  min-height: 0
  box-sizing: border-box
  width: 100%
  max-width: 44rem
  margin: 0 auto max(4px, env(safe-area-inset-bottom))
  container-type: size

.sc-pebble, .sc-camp, .sc-place, .sc-tree, .sc-figure
  position: absolute
  transform: translate(-50%, -50%)

.sc-pebble
  width: 3.6cqw
  aspect-ratio: 1
  border-radius: 50%
  background: #f7e6bd center / cover
  box-shadow: 0 1px 3px rgba(30, 20, 0, 0.7)

  // a way one can walk now: it shines white all along
  &.is-lit
    width: 4.2cqw
    box-shadow: 0 0 0 2px #fff, 0 0 8px 3px rgba(255, 255, 255, 0.95)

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

  // the field of a hiding place: green all over
  &.is-treefield
    width: 9cqw
    background: #1f7a35
    box-shadow: 0 0 0 2.5px #fff, 0 2px 5px rgba(10, 20, 0, 0.7)

  &.is-camp
    width: 13cqw

  // within reach: bright green all over, and it pulses
  &.is-walk, &.is-tell, &.is-cloud
    cursor: pointer
    background: #52d53a
    box-shadow: 0 0 0 3px #fff, 0 0 12px 5px rgba(255, 255, 255, 0.95)

  // (reached by the pillar of cloud only: the same green with a light blue shine)
  &.is-cloud
    box-shadow: 0 0 0 3px #fff, 0 0 12px 5px rgba(160, 215, 255, 0.95)

  &.is-treefield.is-walk::after, &.is-treefield.is-tell::after, &.is-treefield.is-cloud::after
    content: ''
    width: 42%
    height: 42%
    border-radius: 50%
    background: #1f7a35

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

  img
    position: relative
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 4px 4px rgba(20, 30, 0, 0.55))
    pointer-events: none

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
  transition: left 0.5s ease, top 0.5s ease

  &.is-turn
    z-index: 5

.sc-say
  position: absolute
  z-index: 6
  top: 2px
  left: 50%
  transform: translateX(-50%)
  display: flex
  align-items: center
  justify-content: center
  gap: 8px
  box-sizing: border-box
  width: max-content
  max-width: calc(100% - 16px)
  padding: 4px 14px
  border-radius: 999px
  background: color-mix(in srgb, var(--fam-card) 92%, transparent)
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)
  font-size: 0.92rem
  line-height: 1.2
  text-align: center
  pointer-events: none

  strong
    flex: none

  span
    color: var(--fam-muted)
    font-weight: 700

.sc-news
  color: var(--fam-bad)

  &.is-right
    color: var(--fam-ok)

  img
    width: 34px
    height: 34px
    border-radius: 50%
    object-fit: cover

// the die: big in the middle while it is to be rolled, then it slides into the corner
.sc-die
  position: absolute
  z-index: 7
  left: 48px
  top: calc(100% - 52px)
  transform: translate(-50%, -50%)
  transition: left 0.45s ease, top 0.45s ease, transform 0.45s ease

  &.is-middle
    left: 50%
    top: 50%
    transform: translate(-50%, -50%) scale(1.7)
    filter: drop-shadow(0 8px 10px rgba(10, 20, 0, 0.55))

.sc-courage
  position: absolute
  z-index: 7
  right: 8px
  bottom: 8px
  max-width: 9.5rem
  min-height: 52px
  padding: 6px 14px
  border: 2px solid var(--fam-gold)
  border-radius: 18px
  background: var(--fam-card)
  box-shadow: var(--fam-shadow)
  color: var(--fam-ink)
  font: inherit
  font-size: 0.88rem
  font-weight: 800
  line-height: 1.15
  cursor: pointer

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
