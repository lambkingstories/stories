/**
 * "Treasure hunt" with Lamby (Anton 3.12.2026): he has lost something, it lies on a tile of one of the five screens of the app, and the child looks
 * for it. Lamby says how close it is: cold (another screen), warm (this screen, further up or down) or hot (it can be seen).
 */
export type TreasureId = 'gloeckchen' | 'ball' | 'laterne' | 'floete' | 'schluessel' | 'schleife'
export const TREASURES: readonly TreasureId[] = ['gloeckchen', 'ball', 'laterne', 'floete', 'schluessel', 'schleife']
/** How many things are lost in one hunt. */
export const HUNT_SIZE = 3

export const treasureImage = (id: TreasureId): string => `images/maskottchen/schatz/${id}.webp`

/** The things of one hunt: three different ones in a mixed order. */
export function pickTreasures(count = HUNT_SIZE, rnd: () => number = Math.random): TreasureId[] {
  const pool = [...TREASURES]
  const out: TreasureId[] = []
  while (out.length < count && pool.length) out.push(pool.splice(Math.min(pool.length - 1, Math.floor(rnd() * pool.length)), 1)[0]!)
  return out
}

/** Where the next thing lies: mostly on another screen than the child is on, never on the same one twice in a row. */
export function pickScreen(screens: readonly string[], here: string, before = '', rnd: () => number = Math.random): string {
  const pool = screens.filter((s) => s !== here && s !== before)
  const from = pool.length ? pool : screens
  return from[Math.min(from.length - 1, Math.floor(rnd() * from.length))]!
}

export type Warmth = 'cold' | 'up' | 'down' | 'hot'

/**
 * `y` is the place of the thing on the screen (px from the top; negative or larger than the screen: not to be seen). The strip at the top (with
 * the pill of the game) and the tab bar at the foot do not count as seen.
 */
export function warmthOf(onItsScreen: boolean, y: number, viewHeight: number): Warmth {
  if (!onItsScreen) return 'cold'
  if (y < 190) return 'up'
  if (y > viewHeight - 90) return 'down'
  return 'hot'
}
