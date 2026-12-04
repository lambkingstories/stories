/**
 * The thinking of Lambi, the lamb that lives in the app: plain functions without screen and without timers, so that they can be tested.
 * Which question belongs to which answer, how hungry he is, which tip comes next, and on which screens he may walk around at all.
 */
import { FAQ, FAQ_FALLBACK, TIPS, type Faq, type LambiLang } from '@/data/lambiTalk'

export const toLang = (locale: string): LambiLang => (locale === 'en' || locale === 'es' ? locale : 'de')

/** A question in small letters, without accents and marks, with a space at each end (so that short words like "hi" are found as words). */
export function normalize(text: string): string {
  const plain = text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ñ/g, 'n')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return ` ${plain} `
}

/** The topic of a question: the one with the most key pieces in it (the longer pieces count more); nothing found gives `null`. */
export function matchFaq(text: string, lang: LambiLang): Faq | null {
  const q = normalize(text)
  if (q.trim().length < 2) return null
  let best: Faq | null = null
  let bestScore = 0
  // "help" is only for questions that fit nowhere else ("where is ...", "how do ..." are in every sentence)
  for (const faq of [...FAQ.filter((f) => f.id !== 'help'), ...FAQ.filter((f) => f.id === 'help')]) {
    if (faq.id === 'help' && best) break
    let score = 0
    for (const key of faq.keys[lang]) {
      const k = normalize(key)
      // a key that ends with a space is a whole word ("hi "), the others are pieces of words ("mal" in "malen")
      const piece = key.endsWith(' ') ? k : k.trim()
      if (piece.length >= 2 && q.includes(piece)) score += piece.trim().length
    }
    if (score > bestScore) {
      best = faq
      bestScore = score
    }
  }
  return best
}

export const answerOf = (faq: Faq | null, lang: LambiLang): string => (faq ? faq.answer[lang] : FAQ_FALLBACK[lang])

/**
 * Puts the name of the child into a line: "Hello, {name}!" becomes "Hello, Anna!". Without a name (the child has not entered one) the place of the name is left
 * out together with its comma or space: "Hello!". The lines are written so that this always reads well.
 */
export function withName(text: string, name: string): string {
  const n = name.trim()
  return text.replace(/(,?)\s?\{name\}/g, (_m, comma: string) => (n ? `${comma} ${n}` : ''))
}

/** After this time without food he is hungry (the share grows from 0 to 1). */
export const HUNGER_AFTER_MS = 3 * 60 * 60 * 1000
/** Three meals within a quarter of an hour fill him up. */
export const FULL_WINDOW_MS = 15 * 60 * 1000
export const FULL_MEALS = 3

export const hungerOf = (fedAt: number, now: number): number => (fedAt <= 0 ? 0.6 : Math.max(0, Math.min(1, (now - fedAt) / HUNGER_AFTER_MS)))

/** Meals are kept as time stamps; only the ones of the last quarter of an hour count. */
export const recentMeals = (meals: number[], now: number): number[] => meals.filter((m) => now - m < FULL_WINDOW_MS)
export const isFull = (meals: number[], now: number): boolean => recentMeals(meals, now).length >= FULL_MEALS

/** A line from the list, not the one that was said last. */
export function pickLine(list: readonly string[], last = '', rnd: () => number = Math.random): string {
  if (!list.length) return ''
  const pool = list.length > 1 ? list.filter((l) => l !== last) : list
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!
}

/**
 * The next tip for the screen: first the ones of the screen, then the general ones; a tip that has been told stays out until all have been told.
 * `told` holds the tips already told (it is emptied when all of them are through).
 */
export function nextTip(route: string, lang: LambiLang, told: Set<string>, rnd: () => number = Math.random): string {
  const all = [...(TIPS[route]?.[lang] ?? []), ...TIPS.any![lang]]
  let fresh = all.filter((t) => !told.has(t))
  if (!fresh.length) {
    told.clear()
    fresh = all
  }
  const tip = fresh[Math.min(fresh.length - 1, Math.floor(rnd() * fresh.length))]!
  told.add(tip)
  return tip
}

/** The screens where he walks around: the start, the reading, the adventures, the painting menu, the rewards ... not in games, questions, the reader, the painting sheet, payments. */
const WALK_ROUTES = new Set([
  'app-main', 'app-read', 'app-books', 'app-coloring-books', 'app-coloring-book', 'app-all-books', 'app-all-new-books', 'app-series', 'app-book',
  'app-profile', 'app-adventure', 'app-adventure-map', 'app-adventure-stats', 'app-collection', 'app-gameroom', 'app-games-adventure', 'app-games-stage',
  'app-family', 'app-journal', 'app-voices', 'app-jesus', 'app-goodnight', 'app-awards'
])
export function lambiMayWalkOn(routeName: unknown, coloringMenuShown: boolean): boolean {
  const name = String(routeName ?? '')
  if (name === 'app-coloring') return coloringMenuShown
  return WALK_ROUTES.has(name)
}
