/**
 * The stars of the two new games of "Hiob: Mein Auge hat dich gesehen" (`hiob`): `umfuellen` (Jugs for the meal, Job 1,4) and `brotturm` (The stack of bread for the guests, Job 42,11).
 * The same count as in the other adventures (Anton): up to `soft` extra moves three stars, up to `hard` two stars, then one; skipping gives none (the stage page does that).
 * Extra moves = the moves of the LAST try of each round (after the last "Start again") minus the shortest way of that round, only moves that change something; "Help me", "One step back" and
 * "Start again" cost nothing, and a tap that changes nothing is no move. The verse game of stage 6 (`lueckenvers`) uses `mistakeStars`.
 */
import { mistakeStars } from '@/utils/adventureScore'

export function hiobStars(extraMoves: number, soft: number, hard: number): number {
  return mistakeStars(Math.max(0, extraMoves), soft, hard)
}

export const DECANT_STARS: [number, number] = [8, 16]
export const BREAD_STARS: [number, number] = [6, 12]

export const decantStars = (extraMoves: number): number => hiobStars(extraMoves, ...DECANT_STARS)
export const breadStars = (extraMoves: number): number => hiobStars(extraMoves, ...BREAD_STARS)

/** The extra moves of one round: the moves of the last try minus the shortest way (never below zero). */
export const extraMoves = (moves: number, best: number): number => Math.max(0, moves - best)
