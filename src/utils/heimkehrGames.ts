/**
 * The stars of the three new games of "Die Heimkehr: Ein neues Haus für den HERRN" (`heimkehr`): `umladen` (Carry the bowls over, Ezra 1,6-8), `hebebaum` (The lever, Ezra 3,7-8) and `rollenregal`
 * (The roll on the shelf, Ezra 6,1-2). The same count as in the other adventures (Anton): up to `soft` mistakes three stars, up to `hard` two stars, then one; skipping gives none (the stage page does that).
 * `umladen`: a bowl that is put on a smaller one is refused (once for each try); `hebebaum`: a try that fails (the builders do not manage it, or the block does not rise high enough); `rollenregal`: a roll
 * that does not fit every clue. "Help me", "One move back" and "Start again" cost nothing, and lifting a bowl and putting it down again is no mistake. The verse of stage 9 (`lueckenvers`) uses `mistakeStars`.
 */
import { mistakeStars } from '@/utils/adventureScore'

export function heimkehrStars(mistakes: number, soft: number, hard: number): number {
  return mistakeStars(Math.max(0, mistakes), soft, hard)
}

export const VESSEL_STARS: [number, number] = [4, 8]
export const LEVER_STARS: [number, number] = [5, 9]
export const SHELF_STARS: [number, number] = [1, 3]

export const vesselStars = (mistakes: number): number => heimkehrStars(mistakes, ...VESSEL_STARS)
export const leverStars = (mistakes: number): number => heimkehrStars(mistakes, ...LEVER_STARS)
export const shelfStars = (mistakes: number): number => heimkehrStars(mistakes, ...SHELF_STARS)
