/**
 * Sample data of the two new games of "Hiob: Mein Auge hat dich gesehen" (`hiob`) for the tests of their logic and of their components (the real data lie in `src/data/adventures/hiob.ts`).
 * Every sample passes the check of its game (`*Problems`), the tests of the components play it through. The places are made so that the checks hold; they are not the places of the painted pictures.
 */
import type { BreadTowerGame, DecantGame } from '@/utils/hiobNeu'

const G = 'images/abenteuer/spiele/hiob/'

export const DECANT: DecantGame = {
  background: `${G}umfuellen/hof.webp`,
  ratio: 1.1,
  jugs: [`${G}umfuellen/krug-klein.webp`, `${G}umfuellen/krug-gross.webp`],
  cup: { empty: `${G}umfuellen/becher-leer.webp`, full: `${G}umfuellen/becher-voll.webp` },
  ring: `${G}umfuellen/marke.webp`,
  well: `${G}umfuellen/brunnen.webp`,
  trough: `${G}umfuellen/trog.webp`,
  layout: { cols: [22, 24, 36.5, 17.5], ground: 91, jugW: [21, 28], cupW: 7.3, cupTop: [53, 42], well: { w: 20, bottom: 91 }, trough: { w: 17, bottom: 91 } },
  rounds: [
    { hint: 'Zwei Krüge, ein goldener Ring.', caps: [3, 5], target: 2, best: 2 },
    { hint: 'Dieselben Krüge, der Ring sitzt höher.', caps: [3, 5], target: 4, best: 6 }
  ]
}

export const BREAD: BreadTowerGame = {
  background: `${G}brotturm/tafel.webp`,
  ratio: 1,
  board: `${G}brotturm/brett.webp`,
  paddle: `${G}brotturm/schaufel.webp`,
  loaves: [1, 2, 3, 4, 5].map((n) => `${G}brotturm/fladen-${n}.webp`),
  layout: { boardX: 50, boardW: 60, boardTop: 85, loafX: 50, loafW: 56, pitch: 13.4, paddleW: 34, paddleRest: { x: 62, y: 86 } },
  rounds: [
    { hint: 'Vier Brote.', stack: [4, 2, 1, 3], best: 3 },
    { hint: 'Fünf Brote.', stack: [3, 5, 1, 4, 2], best: 5 }
  ]
}
