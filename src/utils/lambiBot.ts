/**
 * Lambi as a player in the games (Anton 6.12.2026): she takes a seat of her own and plays by rules that are worked out on the device. Nothing is
 * sent anywhere and nothing is "asked": these are plain game rules with three levels (easy, medium, strong), so that she is a fair opponent
 * for a small child and a real one for a big child. All parts here are pure (the chance comes in as `rand`), so they can be tested.
 */
export type BotLevel = 'easy' | 'medium' | 'strong'
export const BOT_LEVELS: readonly BotLevel[] = ['easy', 'medium', 'strong']
export const isBotLevel = (v: unknown): v is BotLevel => typeof v === 'string' && (BOT_LEVELS as readonly string[]).includes(v)

/** The seat number of Lambi for the pictures (a travel token with this number shows her instead of one of the eight figures). */
export const LAMBI_SEAT = 99
export const LAMBI_NAME = 'Lambi'

/** How long she "thinks" before a move (ms): never at once, so that the child can follow what she does. */
export const BOT_THINK_MS = 950

type Rand = () => number
const pickOne = <T>(list: readonly T[], rand: Rand): T => list[Math.min(list.length - 1, Math.floor(rand() * list.length))]!

// ── find the pairs ──────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she keeps a card in mind that was turned over (by anybody). */
export const MEMORY_RECALL: Record<BotLevel, number> = { easy: 0.35, medium: 0.65, strong: 0.95 }

export interface BotCard {
  id: number
  scene: number
}

/**
 * What Lambi keeps in mind of the cards that were turned over, and which card she turns next. She only knows what everybody at the table could
 * see: a card is known to her only after it lay face up (she never looks under the cards).
 */
export class MemoryMind {
  private known = new Map<number, number>()
  constructor(
    readonly level: BotLevel,
    private rand: Rand = Math.random
  ) {}

  /** A card was turned over; she keeps it in mind or not (by her level). */
  see(id: number, scene: number): void {
    if (this.known.has(id)) return
    if (this.rand() < MEMORY_RECALL[this.level]) this.known.set(id, scene)
  }

  /** These cards are gone (a pair that was found). */
  forget(ids: readonly number[]): void {
    for (const id of ids) this.known.delete(id)
  }

  knows(id: number): boolean {
    return this.known.has(id)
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
      return pickOne(this.level !== 'easy' && unknown.length ? unknown : hidden, this.rand).id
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
export const QUIZ_KNOWS: Record<BotLevel, number> = { easy: 0.45, medium: 0.7, strong: 0.9 }

/** The answer she gives: the right one (by her level) or one of the wrong ones. */
export function botAnswer(correct: number, options: number, level: BotLevel, rand: Rand = Math.random): number {
  if (options <= 1 || rand() < QUIZ_KNOWS[level]) return correct
  const wrong = Array.from({ length: options }, (_, i) => i).filter((i) => i !== correct)
  return pickOne(wrong, rand)
}

// ── the order race ──────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she knows which stage comes next. */
export const ORDER_KNOWS: Record<BotLevel, number> = { easy: 0.5, medium: 0.75, strong: 0.93 }

/** The card she taps: `right` is the one that comes next, `left` are all cards that still lie there (the right one among them). */
export function botOrderPick<T>(right: T, left: readonly T[], level: BotLevel, rand: Rand = Math.random): T {
  const wrong = left.filter((c) => c !== right)
  if (!wrong.length || rand() < ORDER_KNOWS[level]) return right
  return pickOne(wrong, rand)
}

// ── the Wortreise ───────────────────────────────────────────────────────────────────────────────────────────────
/** How likely she finds a word of the grid on her turn (else she passes). */
export const WORD_FINDS: Record<BotLevel, number> = { easy: 0.45, medium: 0.7, strong: 0.92 }

/** The word she draws, or `null` (she passes). The easy level likes the short words, the strong one the long ones. */
export function botWord(open: readonly string[], level: BotLevel, rand: Rand = Math.random): string | null {
  if (!open.length || rand() >= WORD_FINDS[level]) return null
  const sorted = [...open].sort((a, b) => a.length - b.length || a.localeCompare(b))
  if (level === 'easy') return sorted[0]!
  if (level === 'strong') return sorted[sorted.length - 1]!
  return pickOne(sorted, rand)
}
