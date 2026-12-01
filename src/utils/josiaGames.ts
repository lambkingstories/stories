/**
 * The stars of the three new games of "Josia: Das Buch im Haus des HERRN" (`josia`): `mauerwerk` (Layer by layer, 2 Kings 22,5-6), `herausnehmen` (Take the money out, 2 Chronicles 34,14) and `festtafel`
 * (The feast table, 2 Chronicles 35,17). The same count as in the other adventures (Anton): up to `soft` mistakes three stars, up to `hard` two stars, then one; skipping gives none (the stage page does that).
 * `mauerwerk`: a piece that breaks the rule of the joints and every dead end (once for each); `herausnehmen`: a tap on a thing that is not free; `festtafel`: a food put where it clashes with its row or column.
 * "Help me" costs nothing, "One piece back" and "Undo" cost nothing. The verse of stage 6 (`lueckenvers`) uses `mistakeStars` like the other adventures.
 */
import { mistakeStars } from '@/utils/adventureScore'

export function josiaStars(mistakes: number, soft: number, hard: number): number {
  return mistakeStars(Math.max(0, mistakes), soft, hard)
}

export const WALL_STARS: [number, number] = [2, 4]
export const MONEY_STARS: [number, number] = [4, 8]
export const FEAST_STARS: [number, number] = [2, 5]

export const wallStars = (mistakes: number): number => josiaStars(mistakes, ...WALL_STARS)
export const moneyStars = (mistakes: number): number => josiaStars(mistakes, ...MONEY_STARS)
export const feastStars = (mistakes: number): number => josiaStars(mistakes, ...FEAST_STARS)
