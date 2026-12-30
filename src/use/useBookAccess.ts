/**
 * How much of a book may be seen without paying.
 *
 *   - Stories (and every book that is not a coloring book) are free in full, with reading aloud.
 *   - A coloring book: the first picture, to try it. Band 1 of the Buntstift series ("Gott erschafft die Welt") is the trial book: its first three pictures
 *     are free (`TRIAL_PAGES`, Anton 30.12.2026; before that it was free in full). No coloring book is free in full.
 *
 * The rest opens with the subscription (Lamby Plus) or when the single book was bought. All of this only
 * applies when `VITE_PREMIUM_TEASER=true` (see `usePremium`): while nothing can be bought yet, a book is
 * free in full, so nobody gets stuck in front of a lock they cannot open.
 */
import { PREMIUM_TEASER, hasBook } from '@/use/usePremium'

export const FREE_COLORING_PAGES = 1

/** Books with more free pictures than the others (the id is the one of the backend, see `BOOK_PAGES`). A number set in the AdminUI counts before this one. */
export const TRIAL_PAGES: Readonly<Record<string, number>> = { 'ba-02-gott-erschafft-die-welt': 3 }

/** The number of free pictures of a coloring book: its own number (AdminUI), else the trial of this book, else the rule of the app. */
export const freePicturesOf = (bookId: string, own?: number | null): number => (typeof own === 'number' && own >= 0 ? own : (TRIAL_PAGES[bookId] ?? FREE_COLORING_PAGES))

export type BookKind = 'story' | 'coloring'

/**
 * How many of `total` pages (pictures for a coloring book) of this book are free. A coloring book can carry its own
 * number (`freePages`, set in the AdminUI); without one the rule of the app applies (`freePicturesOf`).
 */
export function freePageCount(bookId: string, kind: BookKind, total: number, own?: number | null): number {
  if (total <= 0) return 0
  if (kind === 'story') return total
  return Math.min(freePicturesOf(bookId, own), total)
}

/** Number of pages of this book the person may use right now (all of them when unlocked). */
export function allowedPages(bookId: string, kind: BookKind, total: number, own?: number | null): number {
  if (!PREMIUM_TEASER || hasBook(bookId)) return total
  return freePageCount(bookId, kind, total, own)
}

export function isBookLocked(bookId: string, kind: BookKind, total: number, own?: number | null): boolean {
  return allowedPages(bookId, kind, total, own) < total
}
