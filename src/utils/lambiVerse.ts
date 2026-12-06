/**
 * "A verse with Lamby" (Anton 3.12.2026): the memory verse of a finished adventure is practised word by word. Long verses are cut into
 * small pieces of words, so that there are never more than eight pieces to tap.
 */
export const MAX_PIECES = 8

export function versePieces(text: string, max = MAX_PIECES): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const count = Math.min(max, words.length)
  const out: string[] = []
  let at = 0
  // the words are shared out evenly: no piece is a single leftover word behind long ones
  for (let i = 0; i < count; i++) {
    const end = Math.round(((i + 1) * words.length) / count)
    out.push(words.slice(at, end).join(' '))
    at = end
  }
  return out
}

/** The pieces in another order than the verse (never the right order by chance when there are at least two different pieces). */
export function mixPieces(count: number, rnd: () => number = Math.random): number[] {
  const order = Array.from({ length: count }, (_, i) => i)
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  if (count > 1 && order.every((v, i) => v === i)) order.push(order.shift()!)
  return order
}

/** The verse that comes next: the finished adventure whose verse has not been practised for the longest time. */
export function nextVerse(finished: readonly string[], practised: readonly string[]): string | null {
  if (!finished.length) return null
  const open = finished.filter((id) => !practised.includes(id))
  if (open.length) return open[0]!
  return practised.find((id) => finished.includes(id)) ?? finished[0]!
}

/** Evening for Lamby: from seven in the evening until six in the morning. */
export const isEvening = (date: Date = new Date()): boolean => date.getHours() >= 19 || date.getHours() < 6
