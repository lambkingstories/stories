/**
 * Lamby as a player in the games (Anton 6.12.2026): she takes a seat of her own and plays by rules that are worked out on the device. Nothing is
 * sent anywhere and nothing is "asked": these are plain game rules with three levels (easy, medium, strong), so that she is a fair opponent
 * for a small child and a real one for a big child. All parts here are pure (the chance comes in as `rand`), so they can be tested.
 */
/** The three fixed levels, and "auto": she plays about as well as the child (she gets better when the child wins, and eases off when it loses). */
export type FixedLevel = 'easy' | 'medium' | 'strong'
export type BotLevel = FixedLevel | 'auto'
export const FIXED_LEVELS: readonly FixedLevel[] = ['easy', 'medium', 'strong']
export const BOT_LEVELS: readonly BotLevel[] = ['easy', 'medium', 'strong', 'auto']
export const isBotLevel = (v: unknown): v is BotLevel => typeof v === 'string' && (BOT_LEVELS as readonly string[]).includes(v)

/** How well she plays as one number: 0 (easy) to 1 (strong). All her rules work with this number, so "auto" can sit anywhere in between. */
export const LEVEL_SKILL: Record<FixedLevel, number> = { easy: 0, medium: 0.5, strong: 1 }
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)
export const skillOf = (level: BotLevel, auto: number): number => (level === 'auto' ? clamp01(auto) : LEVEL_SKILL[level])
/** Where "auto" starts: between easy and medium. */
export const AUTO_START = 0.25
export const AUTO_STEP = 0.15
/** "Auto" after a round: a little better when the child has won, a little weaker when she has won herself. */
export function nextSkill(skill: number, winner: 'child' | 'lambi' | 'tie'): number {
  return clamp01(clamp01(skill) + (winner === 'child' ? AUTO_STEP : winner === 'lambi' ? -AUTO_STEP : 0))
}
/** A value for a skill between the three fixed ones (easy, medium, strong). */
const curve = (t: Record<FixedLevel, number>, skill: number): number => {
  const s = clamp01(skill)
  return s <= 0.5 ? t.easy + (t.medium - t.easy) * (s / 0.5) : t.medium + (t.strong - t.medium) * ((s - 0.5) / 0.5)
}
/** She plays like the easy level (she just takes any card) below this, like the strong one above the other. */
const isEasy = (skill: number) => skill < 0.25
const isStrong = (skill: number) => skill > 0.75

/** The seat number of Lamby for the pictures (a travel token with this number shows her instead of one of the eight figures). */
export const LAMBI_SEAT = 99
export const LAMBI_NAME = 'Lamby'

/** How long she "thinks" before a move (ms): never at once, so that the child can follow what she does. */
export const BOT_THINK_MS = 950

type Rand = () => number
const pickOne = <T>(list: readonly T[], rand: Rand): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))]!

// ── find the pairs ──────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she keeps a card in mind that was turned over (by anybody). */
export const MEMORY_RECALL: Record<FixedLevel, number> = { easy: 0.35, medium: 0.65, strong: 0.95 }

export interface BotCard {
  id: number
  scene: number
}

/**
 * What Lamby keeps in mind of the cards that were turned over, and which card she turns next. She only knows what everybody at the table could
 * see: a card is known to her only after it lay face up (she never looks under the cards).
 */
export class MemoryMind {
  private known = new Map<number, number>()
  constructor(
    readonly skill: number,
    private rand: Rand = Math.random
  ) {}

  /** A card was turned over; she keeps it in mind or not (by her level). */
  see(id: number, scene: number): void {
    if (this.known.has(id)) return
    if (this.rand() < curve(MEMORY_RECALL, this.skill)) this.known.set(id, scene)
  }

  /** These cards are gone (a pair that was found). */
  forget(ids: readonly number[]): void {
    for (const id of ids) this.known.delete(id)
  }

  knows(id: number): boolean {
    return this.known.has(id)
  }

  /** A card she is sure about (for her tip): the partner of the open card, or one of a pair she knows; `null` when she knows nothing that helps. */
  sure(cards: readonly BotCard[], open: readonly number[], found: readonly number[]): number | null {
    const hidden = cards.filter((c) => !open.includes(c.id) && !found.includes(c.id))
    if (open.length === 1) {
      const first = cards.find((c) => c.id === open[0])
      return (first && hidden.find((c) => this.known.get(c.id) === first.scene)?.id) ?? null
    }
    const byScene = new Map<number, number>()
    for (const c of hidden) {
      const scene = this.known.get(c.id)
      if (scene === undefined) continue
      if (byScene.has(scene)) return byScene.get(scene)!
      byScene.set(scene, c.id)
    }
    return null
  }

  /** The card she turns now. `open` are the cards that lie face up in this move (none or one), `found` the pairs that are gone. */
  pick(cards: readonly BotCard[], open: readonly number[], found: readonly number[]): number | null {
    const hidden = cards.filter((c) => !open.includes(c.id) && !found.includes(c.id))
    if (!hidden.length) return null
    const unknown = hidden.filter((c) => !this.known.has(c.id))
    if (open.length === 1) {
      // the second card: the partner if she knows where it is
      const first = cards.find((c) => c.id === open[0])
      const partner = first && hidden.find((c) => this.known.get(c.id) === first.scene)
      if (partner) return partner.id
      // else a card she does not know yet (one she knows would be a sure miss); the easy level just takes any
      return pickOne(!isEasy(this.skill) && unknown.length ? unknown : hidden, this.rand).id
    }
    // the first card: one of a pair she knows completely
    const byScene = new Map<number, number>()
    for (const c of hidden) {
      const scene = this.known.get(c.id)
      if (scene === undefined) continue
      if (byScene.has(scene)) return byScene.get(scene)!
      byScene.set(scene, c.id)
    }
    // else something new
    return pickOne(unknown.length ? unknown : hidden, this.rand).id
  }
}

// ── questions with one right answer (quiz) ──────────────────────────────────────────────────────────────────────
/** How likely she knows the answer to a question. */
export const QUIZ_KNOWS: Record<FixedLevel, number> = { easy: 0.45, medium: 0.7, strong: 0.9 }

/** The answer she gives: the right one (by her level) or one of the wrong ones. */
export function botAnswer(correct: number, options: number, skill: number, rand: Rand = Math.random): number {
  if (options <= 1 || rand() < curve(QUIZ_KNOWS, skill)) return correct
  const wrong = Array.from({ length: options }, (_, i) => i).filter((i) => i !== correct)
  return pickOne(wrong, rand)
}

// ── the order race ──────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she knows which stage comes next. */
export const ORDER_KNOWS: Record<FixedLevel, number> = { easy: 0.5, medium: 0.75, strong: 0.93 }

/** The card she taps: `right` is the one that comes next, `left` are all cards that still lie there (the right one among them). */
export function botOrderPick<T>(right: T, left: readonly T[], skill: number, rand: Rand = Math.random): T {
  const wrong = left.filter((c) => c !== right)
  if (!wrong.length || rand() < curve(ORDER_KNOWS, skill)) return right
  return pickOne(wrong, rand)
}

// ── the Wortreise ───────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she finds a word of the grid on her turn (else she passes). */
export const WORD_FINDS: Record<FixedLevel, number> = { easy: 0.45, medium: 0.7, strong: 0.92 }

/** The word she draws, or `null` (she passes). The easy level likes the short words, the strong one the long ones. */
export function botWord(open: readonly string[], skill: number, rand: Rand = Math.random): string | null {
  if (!open.length || rand() >= curve(WORD_FINDS, skill)) return null
  const sorted = [...open].sort((a, b) => a.length - b.length || a.localeCompare(b))
  if (isEasy(skill)) return sorted[0]!
  if (isStrong(skill)) return sorted[sorted.length - 1]!
  return pickOne(sorted, rand)
}

// ── who has won (for "auto", and for her trophy shelf) ──────────────────────────────────────────────────────────
/** The end of a round with her: `scores` of all seats, her seat is the last. Together (one team) there is no winner. */
export function roundWinner(scores: readonly number[]): 'child' | 'lambi' | 'tie' {
  if (scores.length < 2) return 'tie'
  const hers = scores[scores.length - 1] ?? 0
  const best = Math.max(...scores.slice(0, -1))
  return best > hers ? 'child' : best < hers ? 'lambi' : 'tie'
}
