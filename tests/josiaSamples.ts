/**
 * Sample data of the three new games of "Josia: Das Buch im Haus des HERRN" (`josia`) for the tests of their logic and of their components (the real data lie in `src/data/adventures/josia.ts`).
 * Every sample passes the check of its game (`*Problems`), the tests of the components play it through. The places are made so that the checks hold; they are not the places of the painted pictures
 * (copied from the first data, 1.12.2026, tools/samples_josia.py).
 */
import type { FeastTableGame, MoneyOutGame, WallworkGame } from '@/utils/josiaNeu'

const G = 'images/abenteuer/spiele/josia/'

export const WALL: WallworkGame = {
  backgrounds: [`${G}mauerwerk/wand-1.webp`, `${G}mauerwerk/wand-2.webp`],
  ratio: 1.5,
  hollow: `${G}mauerwerk/luecke.webp`,
  pieces: {
    1: [`${G}mauerwerk/stein-1a.webp`, `${G}mauerwerk/stein-1b.webp`],
    2: [`${G}mauerwerk/stein-2a.webp`, `${G}mauerwerk/stein-2b.webp`],
    3: [`${G}mauerwerk/stein-3a.webp`, `${G}mauerwerk/stein-3b.webp`]
  },
  crack: `${G}mauerwerk/riss.webp`,
  mason: `${G}mauerwerk/maurer.webp`,
  masonRatio: 0.692,
  masonAt: { x: 8, y: 99, w: 13 },
  rounds: [
    {
      hint: 'Drei Mauerstücke, eine Lücke.',
      width: 6,
      rows: [[2, 2, 2], [1, 2, 3], 'gap'],
      pile: [1, 2, 3],
      box: { x: 25, y: 30, w: 50, h: 36 }
    },
    {
      hint: 'Vier Mauerstücke. Jetzt liegen oben und unten Fugen.',
      width: 8,
      rows: [[3, 2, 3], [1, 3, 2, 1, 1], 'gap', [1, 3, 2, 2], [2, 3, 3]],
      pile: [1, 2, 2, 3],
      box: { x: 16.667, y: 20, w: 66.667, h: 60 }
    }
  ]
}

export const MONEY: MoneyOutGame = {
  background: `${G}herausnehmen/kammer.webp`,
  ratio: 1,
  chest: `${G}herausnehmen/truhe.webp`,
  chestBox: { x: 2, y: 2, w: 96, h: 96 },
  grid: { x: 12, y: 12, w: 76, h: 76 },
  bags: [`${G}herausnehmen/saeckchen-a.webp`, `${G}herausnehmen/saeckchen-b.webp`],
  basket: `${G}herausnehmen/korb.webp`,
  loop: `${G}herausnehmen/schlaufe.webp`,
  scroll: `${G}herausnehmen/rolle.webp`,
  box: `${G}herausnehmen/kasten.webp`,
  rounds: [
    {
      hint: 'Elf Säckchen liegen in der Truhe.',
      cols: 4,
      rows: 4,
      items: [
        { kind: 'bag', x: 2, y: 1, w: 1, dir: 'R' },
        { kind: 'bag', x: 2, y: 0, w: 1, dir: 'R' },
        { kind: 'bag', x: 1, y: 1, w: 1, dir: 'R' },
        { kind: 'bag', x: 3, y: 1, w: 1, dir: 'D' },
        { kind: 'bag', x: 1, y: 2, w: 1, dir: 'D' },
        { kind: 'bag', x: 1, y: 3, w: 1, dir: 'D' },
        { kind: 'bag', x: 3, y: 0, w: 1, dir: 'D' },
        { kind: 'bag', x: 0, y: 3, w: 1, dir: 'U' },
        { kind: 'bag', x: 2, y: 3, w: 1, dir: 'L' },
        { kind: 'bag', x: 2, y: 2, w: 1, dir: 'D' },
        { kind: 'bag', x: 3, y: 2, w: 1, dir: 'D' }
      ],
      scroll: { x: 1, y: 1 }
    },
    {
      hint: 'Sechzehn Stücke, auch flache Körbe.',
      cols: 5,
      rows: 5,
      items: [
        { kind: 'bag', x: 2, y: 0, w: 1, dir: 'R' },
        { kind: 'basket', x: 2, y: 4, w: 2, dir: 'R' },
        { kind: 'bag', x: 0, y: 4, w: 1, dir: 'U' },
        { kind: 'basket', x: 2, y: 2, w: 2, dir: 'R' },
        { kind: 'bag', x: 4, y: 0, w: 1, dir: 'U' },
        { kind: 'bag', x: 1, y: 4, w: 1, dir: 'R' },
        { kind: 'bag', x: 4, y: 2, w: 1, dir: 'D' },
        { kind: 'bag', x: 4, y: 4, w: 1, dir: 'D' },
        { kind: 'bag', x: 3, y: 1, w: 1, dir: 'U' },
        { kind: 'bag', x: 1, y: 2, w: 1, dir: 'D' },
        { kind: 'bag', x: 2, y: 3, w: 1, dir: 'R' },
        { kind: 'bag', x: 2, y: 1, w: 1, dir: 'R' },
        { kind: 'bag', x: 0, y: 2, w: 1, dir: 'U' },
        { kind: 'bag', x: 4, y: 3, w: 1, dir: 'D' },
        { kind: 'bag', x: 0, y: 3, w: 1, dir: 'R' },
        { kind: 'bag', x: 3, y: 0, w: 1, dir: 'R' }
      ],
      scroll: { x: 2, y: 2 }
    }
  ]
}

export const FEAST: FeastTableGame = {
  background: `${G}festtafel/hof.webp`,
  ratio: 1,
  cloth: `${G}festtafel/tuch.webp`,
  clothBox: { x: 10, y: 12, w: 80, h: 80 },
  grid: { x: 15, y: 17, w: 70, h: 70 },
  place: `${G}festtafel/platz.webp`,
  placeFixed: `${G}festtafel/platz-fest.webp`,
  foods: [
    { id: 1, image: `${G}festtafel/brot.webp`, label: 'Fladenbrot' },
    { id: 2, image: `${G}festtafel/oliven.webp`, label: 'Oliven' },
    { id: 3, image: `${G}festtafel/krug.webp`, label: 'Krug' },
    { id: 4, image: `${G}festtafel/kraeuter.webp`, label: 'Kräuter' }
  ],
  lamps: {
    off: `${G}festtafel/lampe-aus.webp`,
    on: `${G}festtafel/lampe-an.webp`,
    w: 8,
    spots: [{ x: 1, y: 15 }, { x: 91, y: 15 }, { x: 1, y: 60 }, { x: 91, y: 60 }]
  },
  rounds: [
    { hint: 'Drei Sorten: Brot, Oliven und Krug.', size: 3, givens: [[0, 0, 1], [3, 1, 0], [0, 0, 0]] },
    {
      hint: 'Vier Sorten: dazu die Kräuter.',
      size: 4,
      givens: [[0, 0, 0, 0], [0, 0, 2, 4], [4, 1, 0, 0], [0, 0, 1, 3]]
    }
  ]
}
