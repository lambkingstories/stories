/**
 * Sample data of the three new games of "Die Heimkehr: Ein neues Haus für den HERRN" (`heimkehr`) for the tests of their logic and of their components (the real data lie in `src/data/adventures/heimkehr.ts`).
 * Every sample passes the check of its game (`*Problems`), the tests of the components play it through. The places are made so that the checks hold; they are not the places of the painted pictures
 * (copied from the first data, 19.12.2026, tools/samples_heimkehr.py).
 */
import type { LeverLiftGame, RollShelfGame, VesselMoveGame } from '@/utils/heimkehrNeu'

const G = 'images/abenteuer/spiele/heimkehr/'

export const VESSEL: VesselMoveGame = {
  background: `${G}umladen/hof.webp`,
  ratio: 1.5,
  places: { table: `${G}umladen/tisch.webp`, chest: `${G}umladen/kiste.webp`, cart: `${G}umladen/karren.webp` },
  bowls: [
    `${G}umladen/becken-1.webp`,
    `${G}umladen/becken-2.webp`,
    `${G}umladen/becken-3.webp`,
    `${G}umladen/becken-4.webp`
  ],
  layout: { at: [17, 50, 83], placeW: 32, placeBottom: 84, surface: [68, 67, 71], stackW: 24 },
  rounds: [
    { hint: 'Drei Becken stehen auf dem Tisch.', size: 3, stacks: [[3, 2, 1], [], []], goal: 2 },
    { hint: 'Vier Becken, auf drei Plätze verteilt.', size: 4, stacks: [[4, 1], [3], [2]], goal: 2 }
  ]
}

export const LEVER: LeverLiftGame = {
  background: `${G}hebebaum/grube.webp`,
  ratio: 1.5,
  beam: `${G}hebebaum/balken.webp`,
  prop: `${G}hebebaum/stuetzstein.webp`,
  plate: `${G}hebebaum/marke.webp`,
  men: { ready: `${G}hebebaum/maenner-bereit.webp`, push: `${G}hebebaum/maenner-druecken.webp` },
  roller: `${G}hebebaum/rundholz.webp`,
  length: 10,
  strength: 4,
  push: 4,
  layout: {
    ground: 84,
    beamX: 39.4,
    beamW: 44,
    menX: 80,
    menW: 18,
    overlap: 2.5,
    scale: 0.063,
    unitH: 3,
    pitX: 4,
    pitY: 68
  },
  rounds: [
    {
      hint: 'Ein Quader, ein Balken, ein Stützstein.',
      stones: [{ id: 'mittel', image: `${G}hebebaum/quader-mittel.webp`, weight: 2, need: 2, start: 2, direction: true }]
    },
    {
      hint: 'Zwei Quader. Probiere den Stützstein aus.',
      stones: [
        { id: 'flach', image: `${G}hebebaum/quader-flach.webp`, weight: 1, need: 2, start: 9, direction: false },
        { id: 'gross', image: `${G}hebebaum/quader-gross.webp`, weight: 3, need: 3, start: 3, direction: false }
      ]
    }
  ]
}

export const SHELF: RollShelfGame = {
  ratio: 1.05,
  rounds: [
    {
      hint: 'Sechs Rollen, zwei Hinweise. Tippe einen Hinweis an: Was nicht passt, wird dunkel.',
      focus: 64.6,
      background: `${G}rollenregal/wand-1.webp`,
      cols: 3,
      rows: 2,
      box: { x: 2.36, y: 29.8, w: 95.29, h: 42.4 },
      rolls: [
        { old: false, thick: true, seal: true },
        { old: true, thick: false, seal: false },
        { old: true, thick: true, seal: false },
        { old: false, thick: false, seal: true },
        { old: false, thick: true, seal: false },
        { old: true, thick: true, seal: true }
      ],
      target: 1,
      clues: [{ kind: 'old', value: true }, { kind: 'thick', value: false }],
      tool: true
    },
    {
      hint: 'Zwölf Rollen, drei Hinweise. Jetzt musst du allein vergleichen.',
      focus: 72,
      background: `${G}rollenregal/wand-2.webp`,
      cols: 4,
      rows: 3,
      box: { x: 5.05, y: 25.5, w: 89.9, h: 46.05 },
      rolls: [
        { old: true, thick: false, seal: false },
        { old: true, thick: false, seal: true },
        { old: false, thick: false, seal: false },
        { old: true, thick: true, seal: true },
        { old: false, thick: true, seal: true },
        { old: false, thick: false, seal: false },
        { old: false, thick: true, seal: false },
        { old: false, thick: false, seal: true },
        { old: true, thick: false, seal: true },
        { old: true, thick: true, seal: true },
        { old: false, thick: true, seal: true },
        { old: true, thick: true, seal: false }
      ],
      target: 5,
      clues: [{ kind: 'thick', value: false }, { kind: 'seal', value: false }, { kind: 'notRow', row: 0 }],
      tool: false
    }
  ],
  rolls: {
    newThin: `${G}rollenregal/rolle-neu-duenn.webp`,
    newThick: `${G}rollenregal/rolle-neu-dick.webp`,
    oldThin: `${G}rollenregal/rolle-alt-duenn.webp`,
    oldThick: `${G}rollenregal/rolle-alt-dick.webp`
  },
  seal: `${G}rollenregal/siegel.webp`,
  card: `${G}rollenregal/hinweiskarte.webp`,
  desk: `${G}rollenregal/pult.webp`,
  layout: { rollW: 80, sealAt: { x: 50, y: 50 }, sealW: 25 }
}
