/**
 * The quiz with the dice and the board (Anton 10.12.2026): the pure parts, so they can be tested. A ring of circles leads from START once around
 * to the GOAL; in the middle lies the die. The die shows 1, 2 or 3: that is the level of the question (1 easy, 2 medium, 3 hard) and the number
 * of fields every right answer moves forward. Everybody answers the same question at the same time (a number from 1 to 4), one person types
 * in who said what. Who is right moves, who is wrong stays. Whoever reaches the goal first has won (several in the same round share it).
 */
import { pickQuestions, type FamilyQuestion } from '@/utils/familyQuiz'

export type BoardLevel = 1 | 2 | 3
export const BOARD_LEVELS: BoardLevel[] = [1, 2, 3]

/** How many fields lie between START (field 0) and the GOAL (the last field) for the three lengths of the way. */
export const BOARD_STEPS = { short: 14, mid: 20, long: 28 } as const
export type BoardLength = keyof typeof BOARD_STEPS
export const BOARD_LENGTHS: BoardLength[] = ['short', 'mid', 'long']

export const BOARD_MIN_SEATS = 2
export const BOARD_MAX_SEATS = 8

/** One roll of the die among the levels that are allowed (a die that shows only those numbers). */
export function rollDie(levels: readonly BoardLevel[], rand: () => number = Math.random): BoardLevel {
  const pool = levels.length ? levels : BOARD_LEVELS
  return pool[Math.min(pool.length - 1, Math.floor(rand() * pool.length))]!
}

export interface BoardPoint {
  /** Percent of the width and of the height of the board (0 to 100). */
  x: number
  y: number
}

/** The ring is a little smaller than the board, so that the circles never touch the edge. */
export const RING_RADIUS = 40

/**
 * The middle of field `i` of a way with `steps` fields after START, in percent of the board. The ring has `steps + 3` places, one of them (at the
 * bottom, in the middle) stays empty: START stands at its left, the GOAL at its right, and the way goes round clockwise.
 */
export function fieldPoint(i: number, steps: number): BoardPoint {
  const slots = steps + 3
  const angle = Math.PI / 2 + ((i + 1) * 2 * Math.PI) / slots
  return { x: 50 + RING_RADIUS * Math.cos(angle), y: 50 + RING_RADIUS * Math.sin(angle) }
}

/** The diameter of a field circle in percent of the board: as big as the room between two circles allows, but not bigger than 12. */
export function fieldSize(steps: number): number {
  const gap = (2 * Math.PI * RING_RADIUS) / (steps + 3)
  return Math.min(12, Math.round(gap * 78) / 100)
}

/** Where a piece stands on its field when several stand on the same one (spread on a small ring around the middle, by their order). `size` is the width of a piece in percent of the board. */
export function pieceOffset(order: number, together: number, size: number): BoardPoint {
  if (together <= 1) return { x: 0, y: 0 }
  // two stand side by side, more of them on a ring (the first one at the top)
  const angle = (together === 2 ? Math.PI : -Math.PI / 2) + (order * 2 * Math.PI) / together
  const r = size * (together === 2 ? 0.5 : together <= 4 ? 0.6 : 0.75)
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r }
}

/** The state of the questions during a round: which ones were asked already (per level, they are used up before one is asked again). */
export interface Deck {
  used: Record<BoardLevel, string[]>
}
export const newDeck = (): Deck => ({ used: { 1: [], 2: [], 3: [] } })

/** A question of the level that was not asked yet (when all of the level were asked, they start again); the options are shuffled. */
export function drawQuestion(bank: readonly FamilyQuestion[], level: BoardLevel, deck: Deck, rand: () => number = Math.random): { question: FamilyQuestion; deck: Deck } | null {
  const all = bank.filter((q) => q.level === level)
  if (!all.length) return null
  let used = deck.used[level]
  let fresh = all.filter((q) => !used.includes(q.q))
  if (!fresh.length) {
    used = []
    fresh = all
  }
  const [question] = pickQuestions(fresh, 1, rand)
  if (!question) return null
  return { question, deck: { used: { ...deck.used, [level]: [...used, question.q] } } }
}

/** The answers of a round: for every seat the number the person said (0-based index of the option), or null when nobody gave one. */
export type RoundAnswers = (number | null)[]

export interface RoundResult {
  /** Who was right (in the order of the seats). */
  right: boolean[]
  /** The fields after the round. */
  positions: number[]
  /** The seats that reached the goal in this round (they have won). */
  winners: number[]
}

/** The result of one round: the right ones move forward by `die` fields (never past the goal), the others stay. */
export function playRound(positions: readonly number[], answers: RoundAnswers, correct: number, die: BoardLevel, steps: number): RoundResult {
  const right = positions.map((_, i) => answers[i] === correct)
  const next = positions.map((p, i) => (right[i] ? Math.min(steps, p + die) : p))
  const winners = next.map((p, i) => (p >= steps ? i : -1)).filter((i) => i >= 0)
  return { right, positions: next, winners }
}

/** The fields a piece passes on its way from `from` to `to` (one after the other, `to` included). */
export function pathBetween(from: number, to: number): number[] {
  const out: number[] = []
  for (let p = from + 1; p <= to; p++) out.push(p)
  return out
}

/** The levels that are switched on: never none (then all of them), always in order. */
export function normalizeLevels(levels: readonly BoardLevel[]): BoardLevel[] {
  const on = BOARD_LEVELS.filter((l) => levels.includes(l))
  return on.length ? on : [...BOARD_LEVELS]
}

/** The ranking at the end: the winners first, then by the field they reached; the same field shares a rank. */
export function boardRanking(positions: readonly number[]): { seat: number; rank: number }[] {
  const order = positions.map((p, seat) => ({ seat, p })).sort((a, b) => b.p - a.p || a.seat - b.seat)
  const out: { seat: number; rank: number }[] = []
  order.forEach((o, i) => out.push({ seat: o.seat, rank: i > 0 && o.p === order[i - 1]!.p ? out[i - 1]!.rank : i + 1 }))
  return out
}
