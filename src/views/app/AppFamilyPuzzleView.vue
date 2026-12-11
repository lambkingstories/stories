<script setup lang="ts">
/**
 * The family game "Puzzle" (Anton 8.12.2026): the child picks one of its own pictures (painted, a page of a book, a card it has won), the program cuts
 * it into pieces before its eyes and lays them in a row at the top. That row turns to the left and right like a wheel (its pieces can be shown bigger);
 * a tap turns a piece round its own axis; drawn down, a piece is laid on the free place below. Loose pieces that belong side by side hold together
 * like magnets and are moved as one; held for a long time, a piece comes off again. Lamby sits beside the board: a tap on her and she looks for a
 * piece and lays it (the last one is always the child's); switched on, she also lays one by herself after every piece of the child. She speaks only
 * her recorded lines of the games (no device voice); she is silent until the child switches her sound on (the small button beside her), the words
 * stand in her bubble either way. Everything happens on the device.
 * While playing the game fills the whole screen (Anton 8.12.2026): the row at the top, below it one big table with the picture on it. Loose pieces may
 * lie anywhere on the table. Lamby sits in a lower corner, and in the other one are small round buttons (all pieces, the picture, bigger pieces).
 */
import fillScreen from '@/utils/fillScreen'
import { noticeLambi } from '@/use/useLambiNotice'
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import useCelebration from '@/use/useCelebration'
import LkPageHead from '@/components/molecules/LkPageHead.vue'
import ZIconography from '@/components/atoms/ZIconography.vue'
import useLambi from '@/use/useLambi'
import useFamilySave from '@/use/useFamilySave'
import { takeResume } from '@/use/useContinue'
import usePuzzlePictures, { isGrouped, type PuzzleGroup, type PuzzlePicture } from '@/use/usePuzzlePictures'
import { clipsFor, speakLambi } from '@/use/useLambiVoice'
import { PLAY_SAYS } from '@/data/lambiPlay'
import LambiSound from '@/components/atoms/LambiSound.vue'
import { ensureAdventurePack, ensureBookPack } from '@/utils/mediaSplit'
import { prependBaseUrl } from '@/utils/function'
import useSfx from '@/use/useSfx'
import useMusic from '@/use/useMusic'
import useSoundSettings, { DEFAULT_MUSIC } from '@/use/useSoundSettings'
import { PUZZLE_LEVELS, PUZZLE_UI, type PuzzleLevel, type PuzzleSource } from '@/data/puzzleWords'
import { toLang } from '@/utils/lambiBrain'
import { fits, gridFor, makeJigsaw, seeded, shuffled, type Jigsaw, type JigsawPiece } from '@/utils/jigsaw'
import { newPoseUrl, type NewPose } from '@/utils/lambyPoses'
import { goBackToOrigin } from '@/utils/navBack'

const { locale, t } = useI18n({ useScope: 'global' })
const router = useRouter()
const { play } = useSfx()
const lambi = useLambi()
const ui = computed(() => PUZZLE_UI[toLang(String(locale.value))])

// ── what was chosen last (kept on the device) ────────────────────────────────────────────────────────────────────────────────────
const KEY = 'lk-puzzle-v1'
const LEVEL_IDS: PuzzleLevel[] = ['easy', 'mid', 'hard', 'huge']
/** First what the app brings (adventures, stories, books), then what is the child's own. */
const SOURCE_IDS: PuzzleSource[] = ['adventures', 'stories', 'books', 'mine', 'cards', 'painted']
const saved = (() => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? 'null') ?? {}) as { level?: string; source?: string; lamby?: boolean; big?: boolean }
  } catch {
    return {}
  }
})()
const level = ref<PuzzleLevel>(LEVEL_IDS.includes(saved.level as PuzzleLevel) ? (saved.level as PuzzleLevel) : 'easy')
const source = ref<PuzzleSource>(SOURCE_IDS.includes(saved.source as PuzzleSource) ? (saved.source as PuzzleSource) : 'adventures')
const lambyWish = ref(saved.lamby !== false)
// calm background music, only when it is switched on (Anton 10.12.2026); the choice is kept
const MUSIC_KEY = 'lk-puzzle-music-v1'
const music = useMusic()
const sound = useSoundSettings()
const musicOn = ref((() => {
  try {
    return localStorage.getItem(MUSIC_KEY) === '1'
  } catch {
    return false
  }
})())
function applyMusic() {
  if (musicOn.value) music.playCalm()
  else music.stop('game')
}
function toggleMusic() {
  musicOn.value = !musicOn.value
  try {
    localStorage.setItem(MUSIC_KEY, musicOn.value ? '1' : '0')
  } catch {
    // only until the app is closed
  }
  // the slider of the app may stand at 0: switching the music on here brings it back
  if (musicOn.value && sound.musicVolume.value <= 0) sound.setMusicVolume(DEFAULT_MUSIC)
  applyMusic()
}
/** Lamby joins in only while she is switched on at all. */
const withLamby = computed(() => lambyWish.value && lambi.enabled.value)
/** The pieces in the row are shown bigger (for small pieces and small eyes). */
const big = ref(saved.big === true)
watch([level, source, lambyWish, big], () => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ level: level.value, source: source.value, lamby: lambyWish.value, big: big.value }))
  } catch {
    // only until the app is closed
  }
})

// ── the pictures ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const pictures = usePuzzlePictures()
/** The bought books stand apart, and only when there is one. */
const sources = computed(() => SOURCE_IDS.filter((s) => s !== 'mine' || pictures.groupsOf.value.mine.length > 0))
/** The part with groups that is open (adventures, series, books), else null. */
const grouped = computed(() => (isGrouped(source.value) ? source.value : null))
const groupList = computed<PuzzleGroup[]>(() => (grouped.value ? pictures.groupsOf.value[grouped.value] : []))
/** The adventure, series or book whose pictures are shown. */
const openGroup = ref<PuzzleGroup | null>(null)
const groupFailed = ref(false)
const list = computed<PuzzlePicture[]>(() => (isGrouped(source.value) ? (openGroup.value?.pages ?? []) : pictures.bySource.value[source.value]))
/** A list in its parts, each with its heading (the order of the list stays). */
function inSections<T extends { section?: string }>(items: readonly T[]): { name: string; items: T[] }[] {
  const out: { name: string; items: T[] }[] = []
  for (const item of items) {
    const name = item.section ?? ''
    const part = out.find((p) => p.name === name)
    if (part) part.items.push(item)
    else out.push({ name, items: [item] })
  }
  return out
}
const groupParts = computed(() => inSections(groupList.value))
const pictureParts = computed(() => inSections(list.value))
const countOf = (s: PuzzleSource) => (isGrouped(s) ? pictures.groupsOf.value[s].length : pictures.bySource.value[s].length)
watch(source, () => {
  openGroup.value = null
  groupFailed.value = false
})
async function pickGroup(g: PuzzleGroup) {
  play('tap')
  groupFailed.value = false
  // (Android: the pictures of an adventure or of a bought book may have to be fetched first)
  if (g.packKind) {
    const fetch = g.packKind === 'book' ? ensureBookPack : ensureAdventurePack
    if (!(await fetch(g.pack).catch(() => false))) {
      groupFailed.value = true
      return
    }
  }
  openGroup.value = g
}
onMounted(async () => {
  await pictures.load()
  if (source.value === 'mine' && !pictures.groupsOf.value.mine.length) source.value = 'books'
  // the first look: a part that has pictures (when "painted" is still empty)
  if (!saved.source && !countOf(source.value)) source.value = SOURCE_IDS.find((s) => countOf(s)) ?? 'adventures'
})

// ── the round that runs ──────────────────────────────────────────────────────────────────────────────────────────────────────────
type Screen = 'pick' | 'play'
const screen = ref<Screen>('pick')
const loading = ref(false)
const failed = ref(false)
const picture = ref<PuzzlePicture | null>(null)
const jig = ref<Jigsaw | null>(null)
const done = ref(false)
const ghost = ref(true)

interface Bit {
  piece: JigsawPiece
  /** `cut`: the first moment, the picture lies whole on the board and the cuts are seen; then the pieces go up into the row. */
  where: 'cut' | 'tray' | 'loose' | 'placed'
  /** On its way up into the row (the first moment). */
  up: boolean
  /** How it is turned (degrees, it only grows so that it always turns the same way). */
  turn: number
  /** Its middle while it lies loose (in the coordinates of the picture). */
  x: number
  y: number
  drag: boolean
  /** Lamby carries it to its place. */
  fly: boolean
  by: '' | 'me' | 'lamby'
  /** It lies on top of the other loose pieces (the one that was touched last). */
  z: number
  /** Its group: loose pieces of one group hold together and are moved as one. */
  g: number
  /** It has just found its place: its outline lights up for a moment. */
  glow: boolean
}
const bits = ref<Bit[]>([])
/** The order of the row at the top (ids of the pieces). */
const tray = ref<number[]>([])
const bitOf = (id: number) => bits.value[id]!
const trayBits = computed(() => tray.value.map(bitOf))
const boardBits = computed(() => bits.value.filter((b) => b.where !== 'tray'))
/** The first moment of a round: the picture is cut and the pieces go up into the row; nothing can be touched yet. */
const intro = ref(false)
const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const placedCount = computed(() => bits.value.filter((b) => b.where === 'placed').length)
const lambyCount = computed(() => bits.value.filter((b) => b.where === 'placed' && b.by === 'lamby').length)

function loadSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => (img.naturalWidth > 0 && img.naturalHeight > 0 ? resolve({ w: img.naturalWidth, h: img.naturalHeight }) : reject(new Error('empty')))
    img.onerror = () => reject(new Error('picture did not load'))
    img.src = src
  })
}

let seedCount = 0
async function start(p: PuzzlePicture) {
  if (loading.value) return
  play('tap')
  loading.value = true
  failed.value = false
  try {
    const { w, h } = await loadSize(p.src)
    const { count, turned } = PUZZLE_LEVELS[level.value]
    const { cols, rows } = gridFor(count, w, h)
    const seed = (Date.now() + ++seedCount * 7919) >>> 0
    const rnd = seeded(seed)
    const cut = makeJigsaw(cols, rows, w, h, seed)
    cutOf = { cols, rows, w, h, seed }
    picture.value = p
    jig.value = cut
    stopTimers()
    const order = shuffled(cut.pieces.map((q) => q.id), rnd)
    const turns = cut.pieces.map(() => (turned ? Math.floor(rnd() * 4) * 90 : 0))
    const quick = reducedMotion()
    bits.value = cut.pieces.map((piece, i) => ({ piece, where: quick ? 'tray' : 'cut', up: false, turn: turns[i]!, x: 0, y: 0, drag: false, fly: false, by: '', z: 0, g: piece.id, glow: false }))
    groupCount = cut.pieces.length
    everJoined.value = false
    myCount = 0
    herCount = 0
    calm()
    tray.value = quick ? order : []
    done.value = false
    allOpen.value = false
    ghost.value = level.value === 'easy'
    screen.value = 'play'
    // (kept at once, with the whole row: leaving during the cutting loses nothing)
    persist(order)
    await nextTick()
    measure()
    if (quick) centreWheel()
    else cutUp(order)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
// ── keep playing ───────────────────────────────────────────────────────────────────────────────────────────────
/** A puzzle that was begun and not finished (Anton 9.12.2026: every game can be taken up again). The pieces are cut anew from the same numbers. */
interface PuzzleSnap {
  picture: PuzzlePicture
  level: PuzzleLevel
  cut: { cols: number; rows: number; w: number; h: number; seed: number }
  /** Per piece: where it lies, how it is turned, its place while loose, its group, who laid it. */
  bits: [Bit['where'], number, number, number, number, Bit['by']][]
  tray: number[]
  ghost: boolean
  joined: boolean
}
const keep = useFamilySave<PuzzleSnap>('puzzle')
let cutOf: PuzzleSnap['cut'] | null = null
function isSnap(s: PuzzleSnap | null): s is PuzzleSnap {
  return !!s && !!s.picture?.src && LEVEL_IDS.includes(s.level) && Array.isArray(s.tray) && Array.isArray(s.bits) && !!s.cut && s.bits.length === s.cut.cols * s.cut.rows
}
const kept = computed(() => (isSnap(keep.saved.value) ? keep.saved.value : null))
const keptInfo = computed(() => {
  const k = kept.value
  return k ? ui.value.progress.replace('{n}', String(k.bits.filter((b) => b[0] === 'placed').length)).replace('{all}', String(k.bits.length)) : ''
})
/** `row`: the whole order of the row, while the pieces are still on their way up into it. */
function persist(row?: number[]) {
  if (screen.value !== 'play' || !picture.value || !cutOf || done.value) return
  const cutting = !!row || intro.value
  if (cutting && !row) return
  const { id, source: from, title, src } = picture.value
  keep.save({
    picture: { id, source: from, title, src },
    level: level.value,
    cut: cutOf,
    // (a piece that Lamby is carrying has arrived; a piece in the air during the cutting belongs to the row)
    bits: bits.value.map((b) => (b.fly ? ['placed', Math.round(b.turn / 360) * 360, b.x, b.y, b.g, 'lamby'] : [cutting ? 'tray' : b.where, b.turn, b.x, b.y, b.g, b.by])),
    tray: [...(row ?? tray.value)],
    ghost: ghost.value,
    joined: everJoined.value
  })
}
let keepTimer = 0
watch(
  [bits, tray, ghost],
  () => {
    window.clearTimeout(keepTimer)
    keepTimer = window.setTimeout(() => persist(), 250)
  },
  { deep: true }
)
async function resume() {
  const s = kept.value
  if (!s || loading.value) return
  play('tap')
  loading.value = true
  failed.value = false
  try {
    // (the picture may be gone meanwhile, e.g. a book of the server without a net)
    await loadSize(s.picture.src)
    const cut = makeJigsaw(s.cut.cols, s.cut.rows, s.cut.w, s.cut.h, s.cut.seed)
    stopTimers()
    calm()
    level.value = s.level
    picture.value = s.picture
    jig.value = cut
    cutOf = s.cut
    bits.value = cut.pieces.map((piece, i) => {
      const [where, turn, x, y, g, by] = s.bits[i]!
      return { piece, where: where === 'cut' ? 'tray' : where, up: false, turn, x, y, drag: false, fly: false, by, z: 0, g, glow: false }
    })
    groupCount = Math.max(cut.pieces.length, ...bits.value.map((b) => b.g))
    everJoined.value = s.joined
    myCount = 0
    herCount = 0
    tray.value = [...s.tray]
    intro.value = false
    done.value = false
    allOpen.value = false
    ghost.value = s.ghost
    screen.value = 'play'
    await nextTick()
    measure()
    centreWheel()
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(() => {
  if (takeResume('puzzle')) void resume()
})
/**
 * The puzzle is made before the eyes of the child: the picture lies whole on the board with its cuts, then one piece after the other goes up into the
 * row (in the order of the row), and the board is free.
 */
function cutUp(order: number[]) {
  intro.value = true
  const step = Math.min(110, 1500 / order.length)
  order.forEach((id, i) => {
    later(() => (bitOf(id).up = true), 900 + i * step)
    later(() => {
      const b = bitOf(id)
      b.up = false
      b.where = 'tray'
      tray.value = [...tray.value, id]
    }, 900 + i * step + 240)
  })
  later(() => {
    intro.value = false
    centreWheel()
  }, 900 + order.length * step + 300)
}
/** The wheel stands with the middle of the row in its middle. */
function centreWheel() {
  void nextTick(() => {
    wheel.value?.scrollTo?.({ left: Math.floor((tray.value.length - 1) / 2) * slot.value, behavior: reducedMotion() ? 'auto' : 'smooth' })
    onWheelScroll()
  })
}
function again() {
  const p = picture.value
  if (p) void start(p)
}
function toPick() {
  persist()
  window.clearTimeout(keepTimer)
  stopTimers()
  calm()
  intro.value = false
  screen.value = 'pick'
  jig.value = null
  bits.value = []
  tray.value = []
  done.value = false
}
function goBack() {
  if (allOpen.value) {
    allOpen.value = false
    return
  }
  if (screen.value === 'play') {
    toPick()
    return
  }
  goBackToOrigin(router, { name: 'app-family' })
}

// ── the size of the board: the picture as big as the table allows ──────────────────────────────────────────────────────────────
const stage = ref<HTMLElement | null>(null)
const board = ref<HTMLElement | null>(null)
const room = reactive({ w: 0, h: 0 })
function measure() {
  const el = stage.value
  if (!el) return
  room.w = el.clientWidth
  room.h = el.clientHeight
}
let observer: ResizeObserver | undefined
watch(stage, (el) => {
  observer?.disconnect()
  if (!el) return
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    observer.observe(el)
  }
})
/** The screen: it is wide or high; a tablet has more room for Lamby and the buttons. */
const screenSize = reactive({ w: window.innerWidth, h: window.innerHeight })
const onResize = () => Object.assign(screenSize, { w: window.innerWidth, h: window.innerHeight })
window.addEventListener('resize', onResize)
const tablet = computed(() => Math.min(screenSize.w, screenSize.h) >= 700)
/** Pixels on the screen for one unit of the picture. Lamby and the buttons keep their room: beside the picture (held wide) or below it. */
const k = computed(() => {
  const j = jig.value
  if (!j || !room.w || !room.h) return 0
  const wide = screenSize.w > screenSize.h
  const side = wide ? (tablet.value ? 124 : 88) : 6
  const low = wide ? 12 : tablet.value ? 190 : 134
  return Math.max(0, Math.min((room.w - 2 * side) / j.width, (room.h - low) / j.height))
})
const boardStyle = computed(() => (jig.value ? { width: `${jig.value.width * k.value}px`, height: `${jig.value.height * k.value}px` } : {}))

// ── a piece as it is drawn ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** The row: on a tablet its pieces are bigger from the start, on a phone held wide they take less room. */
const slot = computed(() => {
  if (tablet.value) return big.value ? 172 : 112
  if (screenSize.h <= 450) return big.value ? 104 : 72
  return big.value ? 128 : 84
})
watch(big, () => void nextTick(onWheelScroll))
const viewBox = (p: JigsawPiece) => `${p.box.x} ${p.box.y} ${p.box.w} ${p.box.h}`
/** In the row: the piece fits its slot whichever way it is turned. */
function trayStyle(b: Bit) {
  const s = (slot.value * 0.94) / Math.max(b.piece.box.w, b.piece.box.h)
  return { width: `${b.piece.box.w * s}px`, height: `${b.piece.box.h * s}px`, transform: `rotate(${b.turn}deg)` }
}
/** On the board: at its place, or where it lies loose. */
function boardStyle2(b: Bit) {
  const s = k.value
  const home = b.where === 'placed' || b.where === 'cut'
  const cx = home ? b.piece.cx : b.x
  const cy = home ? b.piece.cy : b.y
  return {
    width: `${b.piece.box.w * s}px`,
    height: `${b.piece.box.h * s}px`,
    left: `${(cx - b.piece.box.w / 2) * s}px`,
    top: `${(cy - b.piece.box.h / 2) * s}px`,
    // (the turn of a piece only grows; at its place it keeps its whole turns, else it would spin back to zero)
    transform: b.up ? 'translateY(-36px) scale(0.8)' : `rotate(${b.where === 'cut' ? 0 : b.turn}deg)${b.drag ? ' scale(1.06)' : ''}`
  }
}
/** The width of the outline, so that it looks the same on every picture. */
const stroke = computed(() => (jig.value ? Math.max(jig.value.width, jig.value.height) / 420 : 1))

// ── the wheel: the row at the top ────────────────────────────────────────────────────────────────────────────────────────────────
const wheel = ref<HTMLElement | null>(null)
/** The slot in the middle of the wheel (it is a little bigger). */
const mid = ref(0)
let wheelFrame = 0
function onWheelScroll() {
  cancelAnimationFrame(wheelFrame)
  wheelFrame = requestAnimationFrame(() => {
    const el = wheel.value
    if (!el) return
    // (the row has half the width of the wheel as room at both ends: the slot i stands in the middle at i slots of scroll)
    mid.value = Math.round(el.scrollLeft / slot.value)
  })
}
function turnWheel(dir: number) {
  const el = wheel.value
  if (!el) return
  play('tap')
  el.scrollBy?.({ left: dir * slot.value * 2, behavior: 'smooth' })
}

// ── groups: loose pieces that belong side by side hold together ─────────────────────────────────────────────────────────────────
let groupCount = 0
const everJoined = ref(false)
const groupOf = (b: Bit): Bit[] => (b.where === 'loose' ? bits.value.filter((o) => o.where === 'loose' && o.g === b.g) : [b])
const quarter = (turn: number) => ((turn % 360) + 360) % 360
/** A way on the picture, turned like the pieces are (quarters, the way the clock goes). */
function turned(dx: number, dy: number, turn: number): [number, number] {
  const q = quarter(turn)
  return q === 90 ? [-dy, dx] : q === 180 ? [-dx, -dy] : q === 270 ? [dy, -dx] : [dx, dy]
}
const shift = (list: Bit[], dx: number, dy: number) => list.forEach((o) => ((o.x += dx), (o.y += dy)))
/** How near two pieces must lie to pull each other (a part of the shorter side of a cell): lightly, like a small magnet. */
const PULL = 0.26
/**
 * The pieces that were just laid down pull a neighbour that lies right beside them (turned the same way): they slide against it and are one group
 * from then on. True when something joined.
 */
function join(start: Bit[]): boolean {
  const j = jig.value
  if (!j) return false
  const near = PULL * Math.min(j.cellW, j.cellH)
  let members = start
  let joined = false
  let again = true
  while (again) {
    again = false
    const mine = members[0]!.g
    search: for (const m of members) {
      for (const o of bits.value) {
        if (o.where !== 'loose' || o.g === mine || o.drag || o.fly || quarter(o.turn) !== quarter(m.turn)) continue
        if (Math.abs(o.piece.col - m.piece.col) + Math.abs(o.piece.row - m.piece.row) !== 1) continue
        const [ex, ey] = turned(o.piece.cx - m.piece.cx, o.piece.cy - m.piece.cy, m.turn)
        const dx = o.x - m.x - ex
        const dy = o.y - m.y - ey
        if (Math.hypot(dx, dy) > near) continue
        shift(members, dx, dy)
        const g = o.g
        members.forEach((x) => (x.g = g))
        members = groupOf(o)
        joined = again = true
        break search
      }
    }
  }
  if (joined) everJoined.value = true
  return joined
}
/** A piece comes off its group (it was held for a long time) and lies a little apart. */
function detach(b: Bit) {
  const j = jig.value
  const rest = groupOf(b).filter((o) => o !== b)
  if (!j || !rest.length) return
  const mx = rest.reduce((s, o) => s + o.x, 0) / rest.length
  const my = rest.reduce((s, o) => s + o.y, 0) / rest.length
  const d = Math.hypot(b.x - mx, b.y - my) || 1
  const far = 0.5 * Math.min(j.cellW, j.cellH)
  b.g = ++groupCount
  b.x += ((b.x - mx) / d) * far
  b.y += ((b.y - my) / d) * far
  play('flip')
}
/** The table around the picture, in the coordinates of the picture: loose pieces may lie anywhere on it. */
function table(): { x0: number; y0: number; x1: number; y1: number } {
  const j = jig.value!
  const t = stage.value?.getBoundingClientRect()
  const r = board.value?.getBoundingClientRect()
  if (!t || !r || !t.width || !k.value) return { x0: 0, y0: 0, x1: j.width, y1: j.height }
  return { x0: (t.left - r.left) / k.value, y0: (t.top - r.top) / k.value, x1: (t.right - r.left) / k.value, y1: (t.bottom - r.top) / k.value }
}
/** Loose pieces stay on the table (as a group: all of them, as far as it has room). */
function keepInside(members: Bit[]) {
  const j = jig.value
  if (!j) return
  const t = table()
  const xs = members.map((o) => o.x)
  const ys = members.map((o) => o.y)
  const fx = j.cellW * 0.4
  const fy = j.cellH * 0.4
  const dx = Math.min(...xs) < t.x0 + fx ? t.x0 + fx - Math.min(...xs) : Math.max(...xs) > t.x1 - fx ? t.x1 - fx - Math.max(...xs) : 0
  const dy = Math.min(...ys) < t.y0 + fy ? t.y0 + fy - Math.min(...ys) : Math.max(...ys) > t.y1 - fy ? t.y1 - fy - Math.max(...ys) : 0
  shift(members, dx, dy)
}
// turned round or made smaller: what lies loose comes back onto the table
watch(k, () =>
  void nextTick(() => {
    if (!k.value) return
    const seen = new Set<number>()
    for (const b of bits.value) {
      if (b.where !== 'loose' || b.drag || b.fly || seen.has(b.g)) continue
      seen.add(b.g)
      keepInside(groupOf(b))
    }
  })
)

// ── all pieces at once (Anton 8.12.2026): a button opens the whole heap over the board; one is taken out there, or it is closed again ──────────────
const allOpen = ref(false)
const allBox = ref<HTMLElement | null>(null)
const allRoom = reactive({ w: 0, h: 0 })
function toggleAll() {
  if (done.value || intro.value) return
  play('tap')
  allOpen.value = !allOpen.value
  if (allOpen.value)
    void nextTick(() => {
      allRoom.w = allBox.value?.clientWidth ?? 0
      allRoom.h = allBox.value?.clientHeight ?? 0
    })
}
/** The size of one place in the heap: as big as it can be with all of them still on the screen. */
const allCell = computed(() => {
  const n = tray.value.length || 1
  const w = allRoom.w || screenSize.w - 24
  const h = allRoom.h || screenSize.h - 200
  let cell = 180
  while (cell > 48 && Math.floor(w / cell) * Math.floor(h / cell) < n) cell -= 2
  return cell
})
function allStyle(b: Bit) {
  const s = (allCell.value * 0.86) / Math.max(b.piece.box.w, b.piece.box.h)
  return { width: `${b.piece.box.w * s}px`, height: `${b.piece.box.h * s}px`, transform: `rotate(${b.turn}deg)` }
}
/** A tap in the heap takes the piece out: it lies below the picture (or at its lower edge), ready to be moved and turned. */
function takeOut(b: Bit) {
  const j = jig.value
  if (!j || b.where !== 'tray') return
  play('tap')
  allOpen.value = false
  tray.value = tray.value.filter((id) => id !== b.piece.id)
  const there = bits.value.filter((o) => o.where === 'loose').length
  b.where = 'loose'
  b.g = ++groupCount
  b.x = j.cellW * 0.6 + ((there * j.cellW * 0.9) % Math.max(1, j.width - j.cellW * 1.2))
  b.y = table().y1 - j.height > j.cellH ? j.height + j.cellH * 0.55 : j.height - j.cellH * 0.6
  bits.value.forEach((o) => (o.z = o === b ? 1 : 0))
}

// ── the finger ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
interface Touching {
  id: number
  pointer: number
  from: 'tray' | 'loose'
  x0: number
  y0: number
  lifted: boolean
  /** Where it was in the row (it goes back there when it is let go outside the board). */
  slot: number
  touch: boolean
  /** The pieces that go along (its group). */
  members: Bit[]
  /** It came off its group in this touch (held for a long time). */
  off: boolean
  hold: number
  /** Taken from the open heap: a tap takes it out, a drag in any direction carries it. */
  heap: boolean
}
let touching: Touching | null = null
const LIFT = 9
/** A finger hides what is under it: the piece is carried a little above it. */
const FINGER_UP = 34
/** Held this long without moving, a piece comes off its group. */
const HOLD_MS = 550

function pointOnBoard(e: PointerEvent, touch: boolean): { x: number; y: number } {
  const r = board.value!.getBoundingClientRect()
  return { x: (e.clientX - r.left) / k.value, y: (e.clientY - r.top - (touch ? FINGER_UP : 0)) / k.value }
}
function down(e: PointerEvent, b: Bit, heap = false) {
  if (done.value || intro.value || touching || (b.where !== 'tray' && b.where !== 'loose') || b.fly || !k.value) return
  if (e.pointerType === 'mouse' && e.button !== 0) return
  const t: Touching = {
    id: b.piece.id,
    pointer: e.pointerId,
    from: b.where as 'tray' | 'loose',
    x0: e.clientX,
    y0: e.clientY,
    lifted: false,
    slot: tray.value.indexOf(b.piece.id),
    touch: e.pointerType !== 'mouse',
    members: [b],
    off: false,
    hold: 0,
    heap
  }
  touching = t
  if (b.where === 'loose' && groupOf(b).length > 1) {
    t.hold = window.setTimeout(() => {
      if (touching !== t || t.lifted) return
      detach(b)
      t.off = true
      lift(t, b)
    }, HOLD_MS)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
}
function release() {
  window.removeEventListener('pointermove', move)
  window.removeEventListener('pointerup', up)
  window.removeEventListener('pointercancel', cancel)
  if (touching) window.clearTimeout(touching.hold)
  touching = null
}
function lift(t: Touching, b: Bit) {
  t.lifted = true
  window.clearTimeout(t.hold)
  if (t.from === 'tray') tray.value = tray.value.filter((id) => id !== t.id)
  b.where = 'loose'
  t.members = groupOf(b)
  t.members.forEach((o) => (o.drag = true))
  // on top of the others
  bits.value.forEach((o) => (o.z = t.members.includes(o) ? 1 : 0))
}
function move(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  const dx = e.clientX - t.x0
  const dy = e.clientY - t.y0
  if (!t.lifted) {
    // out of the row a finger lifts a piece by drawing it down (to the side the wheel turns); a loose piece and the mouse lift it any way
    const go = t.from === 'tray' && t.touch && !t.heap ? Math.abs(dy) > LIFT && Math.abs(dy) > Math.abs(dx) * 0.8 : Math.hypot(dx, dy) > LIFT
    if (!go) return
    lift(t, b)
    allOpen.value = false
  } else if (t.off && Math.hypot(dx, dy) <= LIFT) {
    // (it just came off: it waits for the finger to go on)
    return
  }
  e.preventDefault()
  const p = pointOnBoard(e, t.touch)
  // the piece under the finger goes to the finger, its group goes along
  shift(t.members, p.x - b.x, p.y - b.y)
}
function up(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  release()
  if (!t.lifted) {
    if (t.heap) takeOut(b)
    else turn(b)
    return
  }
  t.members.forEach((o) => (o.drag = false))
  drop(b, t.slot, t.members)
}
function cancel(e: PointerEvent) {
  const t = touching
  if (!t || e.pointerId !== t.pointer) return
  const b = bitOf(t.id)
  release()
  if (!t.lifted) return
  t.members.forEach((o) => (o.drag = false))
  if (t.from === 'tray') backToTray(b, t.slot)
}

/** A tap turns a piece a quarter (only in the levels with turned pieces); a group turns as one, round the piece that was tapped. */
function turn(b: Bit) {
  if (!PUZZLE_LEVELS[level.value].turned || b.where === 'placed') return
  play('flip')
  const members = groupOf(b)
  for (const o of members) {
    const dx = o.x - b.x
    const dy = o.y - b.y
    o.x = b.x - dy
    o.y = b.y + dx
    o.turn += 90
  }
  if (b.where !== 'loose') return
  keepInside(members)
  window.setTimeout(() => settle(b, groupOf(b), false), 180)
}
function backToTray(b: Bit, slot: number) {
  b.where = 'tray'
  b.g = ++groupCount
  const next = tray.value.filter((id) => id !== b.piece.id)
  next.splice(slot < 0 ? next.length : Math.min(slot, next.length), 0, b.piece.id)
  tray.value = next
}
/** Pieces that lie where they belong go to their place; else they pull a neighbour that lies right beside them. */
function settle(b: Bit, members: Bit[], sound: boolean) {
  const j = jig.value
  if (!j || b.where !== 'loose') return
  if (fits(j, b.piece, b.x, b.y, b.turn)) {
    placeGroup(members, 'me')
    return
  }
  if (join(members)) {
    // (the neighbour may lie at its place already, only not let go there)
    if (fits(j, b.piece, b.x, b.y, b.turn)) placeGroup(groupOf(b), 'me')
    else play('snap', 0.45)
    return
  }
  if (sound) play('tap')
}
function drop(b: Bit, slot: number, members: Bit[] = [b]) {
  const j = jig.value
  if (!j) return
  if (fits(j, b.piece, b.x, b.y, b.turn)) {
    placeGroup(members, 'me')
    return
  }
  // one piece let go above the table (in the row again) or far outside: back into the row
  const out = Math.min(j.cellW, j.cellH) * 0.5
  const t = table()
  if (members.length === 1 && (b.y < t.y0 - (t.y0 < 0 ? 0 : out) || b.y > t.y1 + out || b.x < t.x0 - out || b.x > t.x1 + out)) {
    backToTray(b, slot)
    return
  }
  // they stay where they were laid (on the table)
  keepInside(members)
  settle(b, members, true)
}

const timers: number[] = []
const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
function stopTimers() {
  timers.splice(0).forEach((t) => window.clearTimeout(t))
}

// ── Lamby beside the board ───────────────────────────────────────────────────────────────────────────────────────────────────────
type Mood = 'idle' | 'think' | 'glad' | 'cheer' | 'oops'
const POSE: Record<Mood, NewPose> = { idle: 'sitzen', think: 'denken', glad: 'huepf-2', oops: 'staunen', cheer: 'freuen' }
const mate = reactive<{ mood: Mood; line: string }>({ mood: 'idle', line: '' })
let mateTimer = 0
let sayTurn = 0
let myCount = 0
let herCount = 0
/** She was asked (a tap on her) and is on her way with a piece. */
const asked = ref(false)
function calm() {
  window.clearTimeout(mateTimer)
  mate.mood = 'idle'
  mate.line = ''
  asked.value = false
}
/** She shows how she feels; only words with a recording stand beside her (heard once the child has switched her sound on). */
function feel(mood: Mood, text = '') {
  if (!lambi.enabled.value) return
  const lang = toLang(String(locale.value))
  const said = !!text && clipsFor([text], lang).length > 0
  if (said) speakLambi([text], lang)
  mate.mood = mood
  mate.line = said ? text : ''
  window.clearTimeout(mateTimer)
  mateTimer = window.setTimeout(
    () => {
      mate.mood = 'idle'
      mate.line = ''
    },
    said ? 2600 : 1300
  )
}
const lineOf = (mood: 'think' | 'glad' | 'cheer') => {
  const lines = PLAY_SAYS[mood][toLang(String(locale.value))]
  return lines[sayTurn++ % lines.length] ?? ''
}
/** The pieces she could take: never the last ones of the puzzle (the last piece is the child's). */
function forLamby(): Bit[] {
  const open = bits.value.filter((b) => b.where === 'tray' || b.where === 'loose')
  return open.filter((b) => !b.drag && !b.fly && b.piece.id !== touching?.id && open.length - groupOf(b).length >= 1)
}
/** A tap on Lamby: she looks for a piece and lays it. */
function askLamby() {
  if (done.value || intro.value || asked.value || !lambi.enabled.value) return
  play('tap')
  if (!forLamby().length) {
    // only the last piece is left: that one is the child's, she cheers for it
    feel('cheer', lineOf('cheer'))
    return
  }
  asked.value = true
  feel('think', lineOf('think'))
  later(lambyMoves, 750)
}

/** How long the outline of a piece that fits lights up. */
const GLOW_MS = 900
function placeGroup(members: Bit[], by: 'me' | 'lamby') {
  const list = members.filter((b) => b.where !== 'placed')
  if (!list.length) return
  for (const b of list) {
    b.where = 'placed'
    b.drag = false
    b.fly = false
    b.by = by
    b.z = 0
    b.turn = Math.round(b.turn / 360) * 360
    b.glow = true
  }
  later(() => list.forEach((b) => (b.glow = false)), GLOW_MS)
  play('snap', by === 'lamby' ? 0.6 : 1)
  const left = bits.value.length - placedCount.value
  if (by === 'lamby') {
    // she is glad about her piece: always when she was asked, else now and then (she does not talk all the time)
    if (asked.value || herCount++ % 3 === 0) feel('glad', lineOf('glad'))
    else feel('glad')
    asked.value = false
  }
  if (!left) {
    later(finish, 500)
    return
  }
  if (by !== 'me') return
  // now and then she cheers for the child
  if (++myCount % 4 === 0) feel('cheer', lineOf('cheer'))
  // Lamby's turn: one piece for every piece of the child, never the last one
  if (withLamby.value && left > 1) later(lambyMoves, 900)
}
/** One piece (with the group it lies in) goes to its place. */
function place(b: Bit, by: 'me' | 'lamby') {
  placeGroup(groupOf(b), by)
}
/** Lamby takes a piece (out of the row first) and carries it to its place. */
function lambyMoves() {
  const j = jig.value
  const free = j && !done.value ? forLamby() : []
  if (!j || !free.length) {
    asked.value = false
    return
  }
  const inTray = free.filter((b) => b.where === 'tray')
  const pool = inTray.length ? inTray : free
  const b = pool[Math.floor(Math.random() * pool.length)]!
  if (b.where === 'tray') {
    tray.value = tray.value.filter((id) => id !== b.piece.id)
    // it comes down from the row, above the middle of the board
    b.x = j.width / 2
    b.y = -j.cellH * 0.6
    b.g = ++groupCount
    b.where = 'loose'
  }
  const members = groupOf(b)
  bits.value.forEach((o) => (o.z = members.includes(o) ? 1 : 0))
  for (const o of members) {
    o.fly = true
    o.by = 'lamby'
  }
  // (one frame later, so that the way is seen)
  later(() => {
    for (const o of members) {
      o.x = o.piece.cx
      o.y = o.piece.cy
      o.turn = Math.round(o.turn / 360) * 360
    }
  }, 60)
  later(() => placeGroup(members, 'lamby'), 820)
}
const { confettiRain, stop: stopConfetti } = useCelebration()
/** The golden cup of the winner pages of the family games (Anton 11.12.2026: all of them have the cups). */
const cupGold = prependBaseUrl('images/abenteuer/ui/pokal-gold.webp')
function finish() {
  done.value = true
  noticeLambi('puzzle')
  window.clearTimeout(keepTimer)
  keep.clear()
  allOpen.value = false
  play('fanfare')
  later(() => feel('cheer', PLAY_SAYS.cheer[toLang(String(locale.value))][0] ?? ''), 900)
  confettiRain()
}
/** Sound just switched on: what stands in her bubble is said now. */
function sayAgain() {
  if (mate.line) speakLambi([mate.line], toLang(String(locale.value)))
}
/** The line beside the board: what can be done here. */
const hintText = computed(() => {
  if (done.value) return ''
  if (everJoined.value && bits.value.some((b) => b.where === 'loose')) return ui.value.hintGroup
  if (placedCount.value === 0) return PUZZLE_LEVELS[level.value].turned ? ui.value.hintTurn : ui.value.hint
  return lambi.enabled.value ? ui.value.hintLamby : ''
})

/** The painted work table behind the puzzle. */
const tableScene = prependBaseUrl('images/familie/szenen/puzzle-tisch.webp')

watch(done, (is) => {
  if (!is) stopConfetti()
})

// the music belongs to the table: it plays while a puzzle is played, and the button to switch it off is there
watch(
  () => screen.value === 'play',
  (playing) => {
    // (the table fills the display, also past the bars of a phone browser; Anton 11.12.2026)
    fillScreen(playing)
    if (playing) applyMusic()
    else music.stop('game')
  },
  { immediate: true }
)
onBeforeUnmount(() => {
  persist()
  window.clearTimeout(keepTimer)
  music.stop('game')
  fillScreen(false)
  stopTimers()
  window.clearTimeout(mateTimer)
  window.removeEventListener('resize', onResize)
  release()
  observer?.disconnect()
  cancelAnimationFrame(wheelFrame)
})

defineExpose({ bits, tray, place, start, done, intro, lambyMoves, askLamby, drop, turn, detach, mate, big, openGroup, allOpen, toggleAll, takeOut })
</script>

<template lang="pug">
  //- ── choosing: how many pieces, with Lamby or not, which picture ──
  div(v-if="screen === 'pick'" class="app-page min-h-screen w-full")
    LkPageHead(:title="ui.title" :subtitle="ui.sub" @back="goBack")
    div(class="pz-pick")
      button(v-if="kept" type="button" class="pz-resume" data-test="puzzle-resume" :disabled="loading" @click="resume")
        img(class="pz-resume-pic" :src="kept.picture.src" alt="" draggable="false")
        span(class="pz-resume-text")
          span(class="pz-resume-title") {{ t('app.family.resume') }}
          span(class="pz-resume-info") {{ keptInfo }}
        span(class="pz-resume-go" aria-hidden="true") ›
      section(class="pz-card")
        h2(class="pz-label") {{ ui.pieces }}
        div(class="pz-seg" role="radiogroup" :aria-label="ui.pieces")
          button(
            v-for="l in LEVEL_IDS"
            :key="l"
            type="button"
            role="radio"
            :aria-checked="level === l"
            :class="['pz-opt', { 'is-on': level === l }]"
            :data-test="`puzzle-level-${l}`"
            @click="level = l"
          ) {{ ui.levels[l] }}
        label(v-if="lambi.enabled.value" class="pz-lamby" data-test="puzzle-lamby")
          img(class="pz-lamby-img" :src="newPoseUrl('sitzen')" alt="" draggable="false")
          span(class="pz-lamby-text")
            span(class="pz-lamby-title") {{ ui.withLamby }}
            span(class="pz-lamby-hint") {{ ui.withLambyHint }}
          input(v-model="lambyWish" type="checkbox" class="pz-switch" role="switch")

      section(class="pz-card")
        h2(class="pz-label") {{ ui.choose }}
        div(class="pz-chips" role="tablist")
          button(
            v-for="s in sources"
            :key="s"
            type="button"
            role="tab"
            :aria-selected="source === s"
            :class="['pz-opt', { 'is-on': source === s }]"
            :data-test="`puzzle-source-${s}`"
            @click="source = s"
          ) {{ ui.sources[s] }}
        p(v-if="failed" class="pz-note is-bad" role="alert" data-test="puzzle-failed") {{ ui.failed }}
        p(v-if="loading" class="pz-note" data-test="puzzle-loading") {{ ui.loading }}
        p(v-if="groupFailed" class="pz-note is-bad" role="alert") {{ ui.groupFailed }}
        //- adventures, series and books: first one of them, then one of its pictures
        template(v-if="grouped && !openGroup")
          p(v-if="pictures.ready.value && !groupList.length" class="pz-note" data-test="puzzle-empty") {{ ui.empty[source] }}
          div(v-else data-test="puzzle-books")
            section(v-for="part in groupParts" :key="part.name" class="pz-part")
              h3(v-if="part.name" class="pz-head" data-test="puzzle-section") {{ part.name }}
              ul(class="pz-grid")
                li(v-for="g in part.items" :key="g.id")
                  button(type="button" class="pz-book" data-test="puzzle-book" @click="pickGroup(g)")
                    span(class="pz-thumb")
                      img(:src="g.cover" alt="" loading="lazy" decoding="async" draggable="false")
                    span(class="pz-book-title") {{ g.title }}
        template(v-else)
          div(v-if="grouped && openGroup" class="pz-book-head")
            button(type="button" class="pz-pill" data-test="puzzle-all-books" @click="openGroup = null") ‹ {{ ui.allOf[grouped] }}
            span(class="pz-book-name") {{ openGroup.title }}
          p(v-if="pictures.ready.value && !list.length" class="pz-note" data-test="puzzle-empty") {{ ui.empty[source] }}
          div(v-else data-test="puzzle-pictures")
            section(v-for="part in pictureParts" :key="part.name" class="pz-part")
              h3(v-if="part.name" class="pz-head" data-test="puzzle-section") {{ part.name }}
              ul(class="pz-grid")
                li(v-for="p in part.items" :key="p.id")
                  button(type="button" class="pz-book" :aria-label="p.title" :disabled="loading" data-test="puzzle-picture" @click="start(p)")
                    span(class="pz-thumb")
                      img(:src="p.thumb || p.src" alt="" loading="lazy" decoding="async" draggable="false")
                    span(v-if="p.caption" class="pz-book-title") {{ p.caption }}

  //- ── playing: the row at the top, the table with the picture below it, Lamby and the small buttons in the lower corners ──
  div(v-else class="pz-play" data-test="puzzle-play" :style="{ backgroundImage: `url(${tableScene})` }")
    div(class="pz-top" data-no-swipe :style="{ '--slot': slot + 'px' }")
      button(type="button" class="pz-round" :aria-label="ui.back" data-test="puzzle-back" @click="goBack") ‹
      //- whole: what to do next stands where the pieces lay, so that nothing covers the picture
      div(v-if="done" class="pz-done" role="status" data-test="puzzle-done")
        img(class="pz-done-cup" :src="cupGold" alt="" draggable="false")
        div(class="pz-done-words")
          h2(class="pz-done-title") {{ ui.doneTitle }}
          p(class="pz-done-text") {{ withLamby && lambyCount ? ui.doneWithLamby : ui.doneAlone }}
        div(class="pz-done-btns")
          button(type="button" class="lk-btn" data-test="puzzle-again" @click="again") {{ ui.again }}
          button(type="button" class="lk-btn lk-btn--outline" data-test="puzzle-other" @click="toPick") {{ ui.other }}
      //- the row of pieces: it turns to the left and right like a wheel
      div(v-show="!done" class="pz-wheel-row")
        div(ref="wheel" class="pz-wheel" data-test="puzzle-wheel" @scroll.passive="onWheelScroll")
          TransitionGroup(name="pz-slot" tag="div" class="pz-wheel-in")
            button(
              v-for="(b, i) in trayBits"
              :key="b.piece.id"
              type="button"
              :class="['pz-slot', { 'is-mid': i === mid }]"
              :aria-label="ui.pieceLabel"
              data-test="puzzle-tray-piece"
              :data-piece="b.piece.id"
              @pointerdown="down($event, b)"
            )
              svg(class="pz-piece" :viewBox="viewBox(b.piece)" :style="trayStyle(b)" aria-hidden="true")
                defs
                  clipPath(:id="`pz-t-${b.piece.id}`")
                    path(:d="b.piece.path")
                image(:href="picture.src" x="0" y="0" :width="jig.width" :height="jig.height" preserveAspectRatio="none" :clip-path="`url(#pz-t-${b.piece.id})`")
                path(class="pz-edge" :d="b.piece.path" :stroke-width="stroke * 2.2")
                path(class="pz-shine" :d="b.piece.path" :stroke-width="stroke")
        button(type="button" class="pz-arrow is-left" :aria-label="ui.wheelLeft" data-test="puzzle-wheel-left" @click="turnWheel(-1)") ‹
        button(type="button" class="pz-arrow is-right" :aria-label="ui.wheelRight" data-test="puzzle-wheel-right" @click="turnWheel(1)") ›

    div(class="pz-floor")
      Transition(name="pz-heap")
        div(v-if="allOpen" ref="allBox" class="pz-heap" data-no-swipe data-test="puzzle-heap" :style="{ '--cell': allCell + 'px' }")
          button(
            v-for="b in trayBits"
            :key="b.piece.id"
            type="button"
            class="pz-heap-slot"
            :aria-label="ui.pieceLabel"
            data-test="puzzle-heap-piece"
            :data-piece="b.piece.id"
            @pointerdown="down($event, b, true)"
            @keydown.enter="takeOut(b)"
          )
            svg(class="pz-piece" :viewBox="viewBox(b.piece)" :style="allStyle(b)" aria-hidden="true")
              defs
                clipPath(:id="`pz-a-${b.piece.id}`")
                  path(:d="b.piece.path")
              image(:href="picture.src" x="0" y="0" :width="jig.width" :height="jig.height" preserveAspectRatio="none" :clip-path="`url(#pz-a-${b.piece.id})`")
              path(class="pz-edge" :d="b.piece.path" :stroke-width="stroke * 2.2")
      //- the table: the picture lies on it, loose pieces anywhere
      div(ref="stage" class="pz-stage")
        div(ref="board" :class="['pz-board', { 'is-done': done }]" :style="boardStyle" data-test="puzzle-board")
          img(v-if="picture" :class="['pz-ghost', { 'is-on': ghost || done, 'is-full': done }]" :src="picture.src" alt="" draggable="false")
          svg(
            v-for="b in boardBits"
            :key="b.piece.id"
            :class="['pz-piece', 'pz-on-board', `is-${b.where}`, { 'is-drag': b.drag, 'is-fly': b.fly, 'is-top': b.z, 'is-up': b.up, 'is-glow': b.glow }]"
            :viewBox="viewBox(b.piece)"
            :style="boardStyle2(b)"
            :data-piece="b.piece.id"
            :data-where="b.where"
            data-test="puzzle-board-piece"
            aria-hidden="true"
          )
            defs
              clipPath(:id="`pz-b-${b.piece.id}`")
                path(:d="b.piece.path")
            image(:href="picture.src" x="0" y="0" :width="jig.width" :height="jig.height" preserveAspectRatio="none" :clip-path="`url(#pz-b-${b.piece.id})`")
            path(class="pz-edge" :d="b.piece.path" :stroke-width="stroke * (b.where !== 'placed' || done ? 2.2 : 1.1)")
            path(v-if="b.where === 'loose' || done" class="pz-shine" :d="b.piece.path" :stroke-width="stroke" :transform="done ? `translate(${stroke * 1.4} ${stroke * 1.4})` : undefined" :clip-path="done ? `url(#pz-b-${b.piece.id})` : undefined")
            //- (only the piece itself takes the finger, not the empty corners of its box)
            path(v-if="b.glow" class="pz-glow" :d="b.piece.path" :stroke-width="stroke * 4.5" data-test="puzzle-glow")
            path(v-if="b.where === 'loose'" class="pz-hit" :d="b.piece.path" @pointerdown="down($event, b)")

      span(class="pz-progress" data-test="puzzle-progress" aria-live="polite") {{ ui.progress.replace('{n}', String(placedCount)).replace('{all}', String(bits.length)) }}
      //- Lamby in the lower corner: a tap and she looks for a piece; beside her what she says, or what can be done here
      div(v-if="!done" class="pz-side")
        div(class="pz-talk")
          p(v-if="mate.line" class="pz-say" data-test="puzzle-say") {{ mate.line }}
          p(v-else-if="hintText && placedCount === 0" :class="['pz-hint', { 'is-wait': intro }]" data-test="puzzle-hint") {{ hintText }}
        button(
          v-if="lambi.enabled.value"
          type="button"
          :class="['pz-mate', 'is-' + mate.mood]"
          :aria-label="ui.askLamby"
          :disabled="done || intro"
          data-test="puzzle-mate"
          @click="askLamby"
        )
          img(:src="newPoseUrl(POSE[mate.mood])" alt="" draggable="false")
        LambiSound(v-if="lambi.enabled.value" class="pz-sound" :lang="toLang(String(locale))" @on="sayAgain")
      //- small round buttons that are not in the way
      div(v-if="!done" class="pz-tools")
        button(type="button" :class="['pz-tool', { 'is-on': allOpen }]" :aria-expanded="allOpen" :aria-label="allOpen ? ui.allClose : ui.allShow" :disabled="intro" data-test="puzzle-all" @click="toggleAll")
          span(class="pz-tool-glyph" aria-hidden="true") {{ allOpen ? '✕' : '▦' }}
        button(type="button" :class="['pz-tool', { 'is-on': ghost }]" :aria-pressed="ghost" :aria-label="ghost ? ui.hidePicture : ui.showPicture" data-test="puzzle-ghost" @click="ghost = !ghost")
          ZIconography(name="eye" :size="24")
        button(type="button" :class="['pz-tool', { 'is-on': musicOn }]" :aria-pressed="musicOn" :aria-label="musicOn ? ui.musicOff : ui.musicOn" data-test="puzzle-music" @click="toggleMusic")
          span(class="pz-tool-glyph" aria-hidden="true") {{ musicOn ? '♫' : '♪' }}
        button(type="button" :class="['pz-tool', { 'is-on': big }]" :aria-pressed="big" :aria-label="big ? ui.bigOff : ui.bigOn" data-test="puzzle-big" @click="big = !big")
          ZIconography(name="search" :size="24")
</template>

<style scoped lang="sass">
// ── choosing ──
// "keep playing": the puzzle that was begun, on top of the page
.pz-resume
  display: flex
  align-items: center
  gap: 12px
  width: 100%
  padding: 10px 14px 10px 10px
  border: 0
  border-radius: 22px
  background: var(--lk-fill)
  color: var(--lk-on-color)
  font: inherit
  text-align: left
  cursor: pointer
  box-shadow: var(--lk-shadow)

.pz-resume-pic
  flex: none
  width: 64px
  height: 64px
  border-radius: 14px
  object-fit: cover

.pz-resume-text
  display: flex
  flex: 1
  flex-direction: column
  min-width: 0

.pz-resume-title
  font-size: 1.2rem
  font-weight: 900

.pz-resume-info
  font-weight: 700
  opacity: 0.85

.pz-resume-go
  font-size: 1.8rem
  font-weight: 800

.pz-pick
  display: flex
  flex-direction: column
  gap: 14px
  max-width: 760px
  margin: 0 auto
  padding: 6px 16px calc(40px + env(safe-area-inset-bottom, 0px))

.pz-card
  display: flex
  flex-direction: column
  gap: 12px
  padding: 16px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)

.pz-label
  margin: 0
  font-size: 1.1rem
  font-weight: 800

.pz-seg
  display: flex
  gap: 4px
  padding: 4px
  border-radius: 28px
  background: var(--lk-surface-2)
  border: 1px solid var(--lk-line)

// the kinds of pictures: too many for one row of a phone, they stand as chips that wrap
.pz-chips
  display: flex
  flex-wrap: wrap
  gap: 8px

  .pz-opt
    flex: 1 0 auto
    min-height: 44px
    padding: 4px 14px
    border: 1px solid var(--lk-line)
    background: var(--lk-surface-2)

    &.is-on
      background: var(--lk-accent)
      border-color: var(--lk-accent)

.pz-opt
  flex: 1
  min-width: 0
  min-height: 48px
  padding: 4px 6px
  border: 0
  border-radius: 24px
  background: transparent
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  font-size: 0.98rem
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    color: var(--lk-on-accent)

.pz-lamby
  display: flex
  align-items: center
  gap: 12px
  min-height: 56px
  cursor: pointer

.pz-lamby-img
  flex: none
  height: 52px
  width: auto

.pz-lamby-text
  flex: 1
  display: flex
  flex-direction: column
  min-width: 0

.pz-lamby-title
  font-weight: 800

.pz-lamby-hint
  font-size: 0.88rem
  line-height: 1.3
  color: var(--lk-muted)

// a switch: a track with a knob
.pz-switch
  flex: none
  appearance: none
  -webkit-appearance: none
  position: relative
  width: 56px
  height: 32px
  margin: 0
  border-radius: 16px
  border: 1px solid var(--lk-line)
  background: var(--lk-surface-2)
  cursor: pointer
  transition: background 0.15s ease

  &::after
    content: ''
    position: absolute
    top: 3px
    left: 3px
    width: 24px
    height: 24px
    border-radius: 50%
    background: #fff
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35)
    transition: transform 0.15s ease

  &:checked
    background: var(--lk-accent)
    border-color: var(--lk-accent)

  &:checked::after
    transform: translateX(24px)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

.pz-note
  margin: 0
  font-size: 0.98rem
  line-height: 1.4
  color: var(--lk-muted)

  &.is-bad
    color: var(--lk-text)
    font-weight: 700

.pz-grid
  display: grid
  grid-template-columns: repeat(3, minmax(0, 1fr))
  gap: 10px
  margin: 0
  padding: 0
  list-style: none

@media (min-width: 600px)
  .pz-grid
    grid-template-columns: repeat(4, minmax(0, 1fr))

.pz-thumb
  display: block
  width: 100%
  aspect-ratio: 1
  padding: 0
  border: 2px solid var(--lk-line)
  border-radius: 16px
  overflow: hidden
  background: var(--lk-surface-2)
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  img
    display: block
    width: 100%
    height: 100%
    object-fit: cover

// one part of a list with its heading
.pz-part + .pz-part
  margin-top: 16px

.pz-head
  margin: 0 0 8px
  font-size: 1rem
  font-weight: 800
  color: var(--lk-text)

// ── playing: the whole screen ──
.pz-play
  position: fixed
  inset: 0
  z-index: 30
  display: flex
  flex-direction: column
  padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px)
  background: var(--lk-bg) center / cover
  color: var(--lk-text)
  user-select: none
  -webkit-user-select: none
  overflow: hidden

// by night the table is dimmed, so that the light writing stays readable
:global(:root[data-theme='night'] .pz-play)
  background-blend-mode: multiply
  background-color: #2b2f33

.pz-top
  flex: none
  display: flex
  align-items: center
  gap: 6px
  padding: 6px 8px 0

.pz-round
  flex: none
  display: grid
  place-items: center
  width: 44px
  height: 44px
  padding: 0 0 4px
  border: 1px solid var(--lk-line)
  border-radius: 50%
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 1.9rem
  line-height: 1
  cursor: pointer
  -webkit-tap-highlight-color: transparent

// the table below the row: everything else is on it or in its corners
.pz-floor
  position: relative
  flex: 1
  min-height: 0

.pz-progress
  position: absolute
  top: 8px
  left: 10px
  z-index: 1
  padding: 3px 11px
  border-radius: 999px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  font-weight: 800
  font-size: 0.9rem
  pointer-events: none

// the small round buttons in the lower right corner
.pz-tools
  position: absolute
  right: 8px
  bottom: 8px
  z-index: 11
  display: flex
  flex-direction: row-reverse
  gap: 8px

.pz-tool
  flex: none
  display: grid
  place-items: center
  width: 46px
  height: 46px
  padding: 0
  border: 1px solid var(--lk-line)
  border-radius: 50%
  background: var(--lk-surface)
  color: var(--lk-text)
  box-shadow: var(--lk-shadow)
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    border-color: var(--lk-accent)
    color: var(--lk-on-accent)

  &:disabled
    opacity: 0.5

  :deep(.z-icon-outline)
    color: currentColor

.pz-tool-glyph
  font-size: 1.5rem
  line-height: 1

// all pieces over the table (the buttons stay free below)
.pz-heap
  position: absolute
  inset: 6px 8px 62px
  z-index: 10
  display: flex
  flex-wrap: wrap
  align-content: center
  justify-content: center
  overflow: hidden auto
  border: 1px solid var(--lk-line)
  border-radius: 22px
  background: var(--lk-surface)
  box-shadow: 0 18px 44px -14px rgba(0, 0, 0, 0.5)

.pz-heap-slot
  display: grid
  place-items: center
  width: var(--cell, 90px)
  height: var(--cell, 90px)
  padding: 0
  border: 0
  background: transparent
  cursor: grab
  touch-action: none
  -webkit-tap-highlight-color: transparent
  -webkit-touch-callout: none

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: -4px
    border-radius: 16px

.pz-heap-enter-active, .pz-heap-leave-active
  transition: opacity 0.18s ease, transform 0.18s ease

.pz-heap-enter-from, .pz-heap-leave-to
  opacity: 0
  transform: translateY(-14px)

// Lamby in the lower left corner: her words above her, her sound button beside her
.pz-side
  position: absolute
  left: 8px
  bottom: 6px
  z-index: 1
  display: grid
  grid-template-columns: auto auto
  grid-template-areas: 'talk talk' 'mate sound'
  align-items: end
  justify-items: start
  column-gap: 4px
  pointer-events: none

  > *
    pointer-events: auto

.pz-mate
  grid-area: mate
  position: relative
  width: 72px
  height: 72px
  padding: 0
  border: 0
  background: transparent
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  transition: transform 0.15s ease

  img
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 4px 6px rgba(10, 30, 30, 0.3))

  &:active
    transform: scale(0.94)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px
    border-radius: 20px

.pz-talk
  grid-area: talk
  max-width: min(260px, 62vw)

.pz-sound
  grid-area: sound

// a narrow phone: the sound button stands above Lamby, so that the round buttons at the right never lie on it
@media (orientation: portrait) and (max-width: 440px)
  .pz-side
    grid-template-columns: auto
    grid-template-areas: 'talk' 'sound' 'mate'

.pz-say
  margin: 0
  padding: 7px 12px
  border-radius: 16px 16px 16px 4px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  box-shadow: var(--lk-shadow)
  font-weight: 800
  font-size: 0.95rem
  line-height: 1.25

.pz-book:active .pz-thumb
  transform: scale(0.97)

.pz-book:focus-visible
  outline: 3px solid var(--lk-accent)
  outline-offset: 2px
  border-radius: 16px

.pz-book
  display: flex
  flex-direction: column
  gap: 4px
  width: 100%
  padding: 0
  border: 0
  background: transparent
  color: inherit
  font: inherit
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.pz-book-title
  font-size: 0.82rem
  font-weight: 700
  line-height: 1.2
  text-align: center
  display: -webkit-box
  -webkit-line-clamp: 2
  -webkit-box-orient: vertical
  overflow: hidden

.pz-book-head
  display: flex
  align-items: center
  gap: 10px

.pz-book-name
  min-width: 0
  font-weight: 800
  line-height: 1.2

.pz-pill
  flex: none
  min-height: 44px
  padding: 0 14px
  white-space: nowrap
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  font-size: 0.9rem
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-on
    background: var(--lk-accent)
    border-color: var(--lk-accent)
    color: var(--lk-on-accent)

// the wheel; its arrows lie on its two ends, so that the row is as wide as the screen
.pz-wheel-row
  position: relative
  flex: 1
  min-width: 0
  display: flex

.pz-arrow
  position: absolute
  top: 50%
  z-index: 2
  transform: translateY(-50%)
  display: grid
  place-items: center
  width: 30px
  height: 48px
  padding: 0 0 4px
  border: 1px solid var(--lk-line)
  border-radius: 15px
  background: var(--lk-surface)
  color: var(--lk-text)
  opacity: 0.85
  font-size: 1.6rem
  line-height: 1
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &.is-left
    left: 2px

  &.is-right
    right: 2px

.pz-wheel
  flex: 1
  min-width: 0
  height: calc(var(--slot, 84px) + 24px)
  overflow-x: auto
  overflow-y: hidden
  border-radius: 22px
  border: 1px solid var(--lk-line)
  background: var(--lk-surface-2)
  box-shadow: inset 0 2px 8px rgba(0, 0, 0, 0.12)
  scrollbar-width: none
  scroll-snap-type: x proximity
  overscroll-behavior-x: contain
  // the ends fade out: the row goes on like a wheel
  -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)
  mask-image: linear-gradient(90deg, transparent 0, #000 22px, #000 calc(100% - 22px), transparent 100%)

  &::-webkit-scrollbar
    display: none

.pz-wheel-in
  display: flex
  align-items: center
  height: 100%
  width: max-content
  min-width: 100%
  // (room at both ends, so that the first and the last piece can stand in the middle)
  padding: 0 calc(50% - var(--slot, 84px) / 2)

.pz-slot
  flex: none
  display: grid
  place-items: center
  width: var(--slot, 84px)
  height: calc(var(--slot, 84px) + 16px)
  padding: 0
  border: 0
  background: transparent
  cursor: grab
  scroll-snap-align: center
  // to the side the wheel turns, down the piece is lifted
  touch-action: pan-x
  -webkit-tap-highlight-color: transparent
  transform: scale(0.84)
  transition: transform 0.18s ease

  &.is-mid
    transform: scale(1.08)

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: -4px
    border-radius: 16px

.pz-slot-move, .pz-slot-enter-active, .pz-slot-leave-active
  transition: transform 0.22s ease, opacity 0.18s ease

.pz-slot-enter-from, .pz-slot-leave-to
  opacity: 0

.pz-slot-leave-active
  position: absolute

.pz-piece
  display: block
  overflow: visible
  pointer-events: none
  transition: transform 0.2s ease
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35))

.pz-edge
  fill: none
  stroke: rgba(40, 28, 12, 0.55)
  stroke-linejoin: round

.pz-shine
  fill: none
  stroke: rgba(255, 255, 255, 0.4)
  stroke-linejoin: round

.pz-hint
  margin: 0
  padding: 7px 12px
  border-radius: 16px 16px 16px 4px
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  font-size: 0.88rem
  line-height: 1.3
  color: var(--lk-muted)
  transition: opacity 0.3s ease

  &.is-wait
    opacity: 0

// the table with the picture; the pieces lie over Lamby, never under her
.pz-stage
  position: absolute
  inset: 0
  z-index: 2
  display: grid
  place-items: start center
  padding-top: 40px
  pointer-events: none

  > *
    pointer-events: auto

.pz-board
  position: relative
  border-radius: 6px
  background: var(--lk-surface)
  box-shadow: 0 0 0 2px var(--lk-line), var(--lk-shadow)

.pz-ghost
  position: absolute
  inset: 0
  width: 100%
  height: 100%
  border-radius: 6px
  opacity: 0
  transition: opacity 0.4s ease
  pointer-events: none

  &.is-on
    opacity: 0.22

  &.is-full
    opacity: 1

.pz-on-board
  position: absolute
  z-index: 2
  touch-action: none
  -webkit-touch-callout: none

  // let go, loose pieces slide the last bit (against a neighbour, back onto the board)
  &.is-loose
    transition: transform 0.2s ease, left 0.14s ease, top 0.14s ease

  &.is-placed
    z-index: 1
    filter: none
    transition: left 0.16s ease, top 0.16s ease, transform 0.16s ease, opacity 0.5s ease

  // the first moment: the picture whole, with its cuts; then every piece goes up into the row
  &.is-cut
    z-index: 1
    filter: none
    transition: transform 0.24s ease-in, opacity 0.24s ease-in

  &.is-up
    z-index: 4
    opacity: 0

  &.is-top
    z-index: 3

  &.is-drag
    z-index: 5
    transition: none
    filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.4))

  // Lamby carries it: one calm way to its place
  &.is-fly
    z-index: 4
    transition: left 0.72s ease-in-out, top 0.72s ease-in-out, transform 0.72s ease-in-out

// the puzzle is whole: it still looks like a puzzle, every piece with its cut and a light edge beside it (Anton 8.12.2026)
.pz-board.is-done
  box-shadow: 0 0 0 4px #b98a2e, 0 14px 30px -12px rgba(0, 0, 0, 0.55)

  .pz-edge
    stroke: rgba(45, 28, 8, 0.85)

  .pz-shine
    stroke: rgba(255, 255, 255, 0.65)

// a piece found its place: a warm light runs round its outline and fades (it does not move any more)
.pz-glow
  fill: none
  stroke: #ffd84d
  stroke-linejoin: round
  filter: drop-shadow(0 0 4px #ffd84d) drop-shadow(0 0 10px rgba(255, 190, 40, 0.9))
  animation: pz-light 0.9s ease-out forwards

@keyframes pz-light
  0%
    opacity: 0
  20%
    opacity: 1
  60%
    opacity: 1
  100%
    opacity: 0

.pz-on-board.is-glow
  z-index: 3

.pz-hit
  fill: transparent
  stroke: none
  pointer-events: all
  cursor: grab
  touch-action: none

.pz-done
  flex: 1
  min-width: 0
  min-height: calc(var(--slot, 84px) + 24px)
  // on a light plate (the wood is busy): the cup beside the words, the buttons below
  box-sizing: border-box
  display: grid
  grid-template-columns: auto minmax(0, auto)
  grid-template-areas: 'cup words' 'btns btns'
  align-content: center
  align-items: center
  justify-content: center
  gap: 6px 12px
  padding: 8px 10px
  border-radius: 20px
  background: var(--lk-surface)
  box-shadow: 0 4px 14px rgb(0 0 0 / 0.18)
  text-align: center
  animation: pz-done-in 0.35s ease 0.4s both

.pz-done-words
  grid-area: words

.pz-done-cup
  grid-area: cup
  height: 76px
  width: auto
  filter: drop-shadow(0 4px 6px rgb(0 0 0 / 0.25))

.pz-done-title
  margin: 0
  font-size: 1.5rem
  font-weight: 800
  line-height: 1.1

.pz-done-text
  margin: 2px 0 0
  font-size: 0.92rem
  line-height: 1.25
  color: var(--lk-muted)

.pz-done-btns
  grid-area: btns
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 8px

  .lk-btn
    min-height: 44px
    padding: 6px 14px
    font-size: 0.95rem

@keyframes pz-done-in
  from
    opacity: 0
    transform: translateY(-12px)

// a phone held wide: the row is slimmer
@media (max-height: 450px) and (orientation: landscape)
  .pz-done
    grid-template-columns: auto minmax(0, auto) auto
    grid-template-areas: 'cup words btns'
    padding: 4px 10px

  .pz-done-cup
    height: 64px

  .pz-wheel
    height: var(--slot, 72px)

  .pz-slot
    height: calc(var(--slot, 72px) - 4px)
    transform: scale(0.76)

    &.is-mid
      transform: scale(0.94)

// held wide: the picture stands in the middle, the buttons one above the other at the right
@media (orientation: landscape)
  .pz-stage
    place-items: center
    padding-top: 0

  .pz-tools
    flex-direction: column-reverse

  .pz-heap
    inset: 6px 66px 8px 8px

  // Lamby in her own narrow column left of the picture: her words, herself, her sound
  .pz-side
    grid-template-columns: 76px
    grid-template-areas: 'talk' 'mate' 'sound'
    justify-items: center
    left: 6px
    row-gap: 4px

  .pz-talk
    max-width: 76px
    text-align: center

  .pz-say, .pz-hint
    padding: 5px 6px
    border-radius: 12px
    font-size: 0.78rem

// a tablet: Lamby, her words and the buttons are bigger
@media (min-width: 700px) and (min-height: 700px)
  .pz-mate
    width: 116px
    height: 116px

  .pz-say
    font-size: 1.15rem

  .pz-hint
    font-size: 1rem

  .pz-tool
    width: 56px
    height: 56px

  .pz-progress
    font-size: 1.05rem

@media (min-width: 700px) and (min-height: 700px) and (orientation: portrait)
  .pz-heap
    bottom: 74px

@media (min-width: 700px) and (min-height: 700px) and (orientation: landscape)
  .pz-heap
    right: 76px

  .pz-side
    grid-template-columns: 112px

  .pz-talk
    max-width: 112px

  .pz-say, .pz-hint
    font-size: 0.95rem

@media (max-height: 450px) and (orientation: landscape)
  .pz-mate
    width: 62px
    height: 62px

  .pz-hint
    display: none

  .pz-say
    padding: 5px 9px
    font-size: 0.85rem

@media (prefers-reduced-motion: reduce)
  .pz-piece, .pz-slot, .pz-on-board, .pz-on-board.is-loose
    transition: none

  .pz-done
    animation: none
</style>
