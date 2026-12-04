/**
 * Abenteuer "Josia: Das Buch im Haus des HERRN" (2. Könige 22 und 23, 2. Chronik 34 und 35; id `josia`) für 7 bis 10 Jahre: 8 Etappen. Entstanden nach dem Skill "LambKing Abenteuer Skill".
 * Luther 1912 kindgerecht erzählt; weggelassen (ETAPPENPLAN.md): die Namen der Vorfahren (Amon, Manasse), das Verbrennen und die Götzenpriester, die Höhen, Moloch, Bethel und Josias Ende (Megiddo, Anton 1.12.2026).
 * Etappe 5 (Hulda) nennt auch das Unglück über die Stadt (Variante b, Anton 1.12.2026). Gott der Vater, Engel, Götterfiguren und Opferszenen sind nie im Bild; kein Blut, keine Waffen, keine Soldaten, keine Schrift im Bild.
 * Merkvers: 2. Könige 23,2 (Lückenvers in Etappe 6).
 * Quelle der Texte: D:/Claude/Abenteuer-Josia/ENTWURF_Josia.md, Plan: ETAPPENPLAN.md, Figuren: FIGUREN.md, Spiele: SPIELE.md.
 * Die richtige Antwort steht in den Daten IMMER zuerst (answer: 0); die App mischt die Antworten beim Anzeigen.
 * Spiele (Antons Regel 5.11.2026: höchstens zwei bekannte Spiele, nie hintereinander): 2 Stein auf Stein (mauerwerk, neu), 3 Das Geld herausnehmen (herausnehmen, neu), 6 Lückenvers (lueckenvers, bekannt,
 * Merkvers 2. Kön 23,2), 8 Der Festtisch (festtafel, neu); die Etappen 1, 4 (ernst), 5 und 7 nur Fragen.
 * Dateien dieses Abenteuers liegen NUR in diesen Ordnern (der normale Build lässt sie weg, siehe vite.config.noah.ts):
 * images/abenteuer/josia/, images/abenteuer/spiele/josia/<spiel>/, audio/abenteuer/josia/.
 * Das Abenteuer ist nicht öffentlich: es ist hinter dem Vorschau-Link versteckt (`src/data/adventures/index.ts`).
 * ERZEUGT von D:/Claude/Abenteuer-Josia/tools/bauen_josia.py: nicht von Hand ändern.
 */
import type { Journey, VerseGame } from '@/types/adventure'
import type { FeastTableGame, MoneyOutGame, WallworkGame } from '@/utils/josiaNeu'
import { josef } from './josef'
import { JOSIA_PATH } from './josiaPath'
import { localize } from './localize'
import { adventureLanguage } from '@/use/adventureLanguage'
import { josiaEn } from './en/josia.en'
import { backdropOr } from '@/utils/gameBackground'

// Etappenbilder (Variante a, bei b mit Endung nach Antons Wahl): `images/abenteuer/josia/etappe-bild-NN.webp`, 960 × 640
const PICS = 'images/abenteuer/josia/'
const G = 'images/abenteuer/spiele/josia/'

/**
 * Etappe 2, "Stein auf Stein" (neu, `mauerwerk`, 2. Kön 22,5-6; 2. Chr 34,10-12): in der Wand am Haus des HERRN fehlt eine Reihe; die Mauerstücke (ein, zwei oder drei Felder breit) werden von links nach rechts in
 * die Lücke gelegt, keine Fuge darf genau über oder unter einer Fuge der Nachbarreihe liegen (der Mauerverband). Die Fugenregel, die Längen und die Zahl der Stücke sind Spielregeln, keine Bibelworte.
 * Runde 1: Breite 6, eine Lösung (2-3-1); Runde 2: Breite 8, eine Lösung (2-1-2-3) und drei Irrwege. Lagen der Öffnung: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_josia.json).
 * Bilder (`spiele/josia/mauerwerk/`): `wand-1|2` (je 1500 × 1000), `stein-1a|1b|2a|2b|3a|3b` (250 / 500 / 750 × 240), `luecke` (1500 × 240), `riss` (70 × 300), `maurer` (360 × 520).
 */
const MAUERWERK: WallworkGame = {
  backgrounds: [`${G}mauerwerk/wand-1-v2.webp`, `${G}mauerwerk/wand-2.webp`],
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
  masonAt: { x: 8, y: 99, w: 15 },
  rounds: [
    {
      hint: 'Drei Mauerstücke, eine Lücke.',
      width: 6,
      rows: [[2, 2, 2], [1, 2, 3], 'gap'],
      pile: [1, 2, 3],
      box: { x: 25.133, y: 31.9, w: 49.8, h: 38.3 }
    },
    {
      hint: 'Vier Mauerstücke. Jetzt liegen oben und unten Fugen.',
      width: 8,
      rows: [[3, 2, 3], [1, 3, 2, 1, 1], 'gap', [1, 3, 2, 2], [2, 3, 3]],
      pile: [1, 2, 2, 3],
      box: { x: 18.267, y: 20.4, w: 63.2, h: 62.2 }
    }
  ]
}

/**
 * Etappe 3, "Das Geld herausnehmen" (neu, `herausnehmen`, 2. Chr 34,14; 2. Kön 22,9): von oben gesehen liegen Säckchen (und in Runde 2 zwei flache Körbe) dicht in einer offenen Truhe, jedes mit einer Schlaufe; es geht nur
 * in Richtung seiner Schlaufe hinaus, wenn nichts im Weg liegt. Ist das Geld weg, liegt die Rolle auf dem Boden (nie angefasst; kein Wort darüber). Dass die Rolle unter dem Geld liegt, die Schlaufen, die
 * Richtungen und die Zahl der Stücke (11 und 16) sind Spielregeln und Festlegungen, keine Bibelaussagen. Runde 1: vier Wellen (3, 3, 3, 2); Runde 2: fünf Wellen (3, 3, 5, 4, 1).
 * Lagen (Truhe, Boden): VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_josia.json). Das Spielfeld ist quadratisch, die Kammer (3:2) wird an den Seiten beschnitten.
 * Bilder (`spiele/josia/herausnehmen/`): `kammer` (1500 × 1000), `truhe` (1200 × 1200), `saeckchen-a|b` (je 240 × 240), `korb` (480 × 240), `schlaufe` (120 × 120), `rolle` (480 × 220), `kasten` (400 × 300).
 */
const HERAUSNEHMEN: MoneyOutGame = {
  background: `${G}herausnehmen/kammer.webp`,
  ratio: 1,
  chest: `${G}herausnehmen/truhe.webp`,
  chestBox: { x: 1, y: 1, w: 98, h: 98 },
  grid: { x: 14.7, y: 17.7, w: 70.6, h: 68.6 },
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

/**
 * Etappe 6, "Lückenvers" (bekannt 1, 2. Kön 23,2, der Merkvers): der Vers steht im Wortlaut von Luther 1912 („Und man las vor ihren Ohren alle Worte aus dem Buch des Bundes, das im Hause des HERRN gefunden war“).
 * Tafel und Blatt wie in allen Abenteuern (aus `spiele/simson/lueckenvers/` kopiert), Hintergrund `hintergrund/vers-hintergrund` (Vorhof des Tempels, ohne Menschen).
 */
const VERS: VerseGame = {
  background: `${G}hintergrund/vers-hintergrund.webp`,
  board: `${G}lueckenvers/tafel.webp`,
  leaf: `${G}lueckenvers/blatt.webp`,
  rounds: [
    {
      hint: 'Setze das fehlende Wort in den Vers.',
      parts: ['Und man las vor ihren Ohren alle Worte aus dem ', ' des Bundes, das im Hause des HERRN gefunden war.'],
      words: ['Buch', 'Brief', 'Lied'],
      answers: [0]
    },
    {
      hint: 'Jetzt fehlen zwei Wörter.',
      parts: ['Und man las vor ihren Ohren alle ', ' aus dem Buch des Bundes, das im Hause des HERRN ', ' war.'],
      words: ['Worte', 'gefunden', 'Lieder', 'verloren'],
      answers: [0, 1]
    }
  ]
}

/**
 * Etappe 8, "Der Festtisch" (neu, `festtafel`, 2. Chr 35,17; 2. Kön 23,21-23): von oben gesehen stehen die Plätze eines Festtisches in Zeilen und Spalten; auf jeden Platz kommt eine Sorte (Fladenbrot, Oliven, Krug, in
 * Runde 2 auch Kräuter), in keiner Zeile und in keiner Spalte darf eine Sorte zweimal stehen. Die Speisen, das Raster und die Regel sind Spielregeln und Festlegungen, keine Bibelaussagen; kein Lamm, kein Fleisch, kein Feuer.
 * Runde 1: 3 × 3, drei feste Plätze, sechs zu setzen; Runde 2: 4 × 4, sechs feste Plätze, zehn zu setzen; je genau eine Lösung, durch Einzelfeld-Schlüsse lösbar.
 * Lagen (Tuch, Plätze, Lampen): VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_josia.json). Das Spielfeld ist quadratisch, der Hof (3:2) wird an den Seiten beschnitten.
 * Bilder (`spiele/josia/festtafel/`): `hof` (1500 × 1000), `tuch` (1200 × 1200), `platz`, `platz-fest`, `brot`, `oliven`, `krug`, `kraeuter` (je 220 × 220), `lampe-aus|an` (je 160 × 300).
 */
const FESTTAFEL: FeastTableGame = {
  background: `${G}festtafel/hof.webp`,
  ratio: 1,
  cloth: `${G}festtafel/tuch.webp`,
  clothBox: { x: 14, y: 26, w: 72, h: 72 },
  grid: { x: 18.5, y: 30.5, w: 63, h: 63 },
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
    spots: [{ x: 3, y: 30 }, { x: 89, y: 30 }, { x: 3, y: 62 }, { x: 89, y: 62 }]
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

export const josia: Journey = {
  id: 'josia',
  title: 'Josia: Das Buch im Haus des HERRN',
  subtitle: 'Vom Kind auf dem Thron bis zum großen Passahfest',
  age: '8-10',
  downloadMb: 11, // gemessen 1.12.2026: alle 101 Dateien von journeyFiles(josia) = 10,57 MB, aufgerundet
  medal: `${PICS}medaille-v1.webp`, // Medaille 1 bis zu Antons Wahl
  // Geschenk-Ausmalbild (Standard bis zu Antons Wahl: Variante b): Das Buch im Haus des HERRN, Konturzeichnung für Zehnjährige
  gift: { title: 'Das Buch im Haus des HERRN', image: `${PICS}geschenk-b-v2.webp` },
  // die gemalte Karte (Panorama in drei Stücken, 9920 × 1648 px, OpenAI-Bildmodell): vom Thronsaal über das Haus des HERRN, das Volk im Vorhof und die Stadt bis zum großen Passahfest (acht Stationen);
  // Stationen aus ergebnis/panorama-<Fassung>/map-josia*.json, Perlenweg aus josiaPath.ts
  map: {
    images: [1, 2, 3].map((n) => `images/abenteuer/josia/karte-pano-v1-${n}.webp`),
    ring: josef.map.ring,
    aspect: 9920 / 1648,
    widthPx: 9920,
    stages: [
      { x: 0.0524, y: 0.7282, d: 0.0339 },
      { x: 0.1452, y: 0.7160, d: 0.0339 },
      { x: 0.2843, y: 0.7221, d: 0.0339 },
      { x: 0.4435, y: 0.7706, d: 0.0339 },
      { x: 0.5403, y: 0.4854, d: 0.0339 },
      { x: 0.7046, y: 0.6614, d: 0.0339 },
      { x: 0.8357, y: 0.3034, d: 0.0339 },
      { x: 0.9778, y: 0.5643, d: 0.0339 }
    ],
    exam: { x: 0.9839, y: 0.2184, d: 0.0339 },
    path: JOSIA_PATH
  },
  stages: [
    {
      id: 1,
      image: `${PICS}etappe-bild-01.webp`,
      music: 'audio/abenteuer/josia/musik-koenigskind-v1.mp3',
      title: 'Ein Kind wird König',
      ref: '2. Könige 22,1–2; 2. Chronik 34,3',
      text: [
        'Josia ist acht Jahre alt, als er König wird. Seine Mutter heißt Jedida. Einunddreißig Jahre lang regiert er als König in Jerusalem.',
        'Josia tut, was dem HERRN gefällt. Er geht in allem auf dem Weg seines Vorfahren David und weicht nicht ab, weder nach rechts noch nach links.',
        'Im achten Jahr, seit er König ist, ist Josia noch jung. Da fängt er an, den Gott seines Vorfahren David zu suchen.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wie alt ist Josia, als er König wird?', options: ['acht Jahre', 'zwölf Jahre', 'fünfundzwanzig Jahre'], answer: 0 },
        { q: 'Wie viele Jahre regiert Josia in Jerusalem?', options: ['einunddreißig Jahre', 'neunundzwanzig Jahre', 'acht Jahre'], answer: 0 },
        { q: 'Wen fängt Josia an zu suchen?', options: ['den Gott seines Vorfahren David', 'den König von Assyrien', 'den Propheten Jesaja'], answer: 0 }
      ]
    },
    {
      id: 2,
      image: `${PICS}etappe-bild-02.webp`,
      music: 'audio/abenteuer/josia/musik-koenigskind-v1.mp3',
      title: 'Das Haus des HERRN wird ausgebessert',
      ref: '2. Könige 22,3–7; 2. Chronik 34,12',
      text: [
        'Im achtzehnten Jahr, seit Josia König ist, schickt er den Schreiber Saphan in das Haus des HERRN. „Geh hinauf zu dem Hohenpriester Hilkia“, sagt der König. „Er soll das Geld abgeben, das die Türhüter vom Volk gesammelt haben. Es geht an die Werkmeister, die am Haus des HERRN bestellt sind.',
        '„Die Werkmeister geben es den Zimmerleuten, den Bauleuten und den Maurern und denen, die Holz und gehauene Steine kaufen. Denn das Haus ist baufällig, und sie sollen es bessern.“',
        'Der König verlangt keine Rechnung von ihnen, denn sie handeln auf Treu und Glauben. Die Männer arbeiten am Haus. Über ihnen sind Leviten gesetzt, die das Werk vorantreiben, und andere Leviten, die das Saitenspiel verstehen.'
      ],
      // Spiel: Stein auf Stein (mauerwerk, neu)
      task: { kind: 'mauerwerk', hint: 'Die Wand hat eine Lücke. Lege die Mauerstücke hinein. Keine Fuge darf genau über einer anderen Fuge liegen.', wallwork: MAUERWERK },
      questions: [
        { q: 'Wen schickt der König in das Haus des HERRN?', options: ['den Schreiber Saphan', 'einen Läufer aus Juda', 'den Propheten Jeremia'], answer: 0 },
        { q: 'Was kaufen die Männer von dem Geld?', options: ['Holz und gehauene Steine', 'Brot und Wein', 'Schafe und Rinder'], answer: 0 }
      ]
    },
    {
      id: 3,
      image: `${PICS}etappe-bild-03.webp`,
      music: 'audio/abenteuer/josia/musik-schriftrolle-v1.mp3',
      title: 'Das Buch im Haus des HERRN',
      ref: '2. Könige 22,8–10; 2. Chronik 34,14',
      text: [
        'Als man das Geld herausnimmt, das in das Haus des HERRN gebracht worden ist, findet der Hohepriester Hilkia das Buch des Gesetzes des HERRN, das durch Mose gegeben war.',
        'Hilkia sagt zu dem Schreiber Saphan: „Ich habe das Gesetzbuch gefunden im Hause des HERRN.“ Er gibt Saphan das Buch, damit er es liest.',
        'Saphan geht zum König und gibt ihm Bericht: „Deine Knechte haben das Geld ausgeschüttet und den Werkmeistern gegeben, die am Haus des HERRN bestellt sind.“',
        'Dann sagt Saphan: „Der Priester Hilkia hat mir ein Buch gegeben.“ Und Saphan liest es vor dem König.'
      ],
      // Spiel: Das Geld herausnehmen (herausnehmen, neu)
      task: { kind: 'herausnehmen', hint: 'Das Geld wird herausgenommen. Tippe ein Säckchen an. Es geht dorthin hinaus, wohin seine Schlaufe zeigt, wenn nichts im Weg liegt.', moneyOut: HERAUSNEHMEN },
      questions: [
        { q: 'Wer findet das Buch?', options: ['der Hohepriester Hilkia', 'der Schreiber Saphan', 'der König Josia'], answer: 0 },
        { q: 'Wer liest das Buch vor dem König?', options: ['Saphan', 'Hilkia', 'Josia'], answer: 0 }
      ]
    },
    {
      id: 4,
      image: `${PICS}etappe-bild-04-v2.webp`,
      music: 'audio/abenteuer/josia/musik-schriftrolle-v1.mp3',
      title: 'Der König zerreißt seine Kleider',
      ref: '2. Könige 22,11–13',
      text: [
        'Als der König die Worte aus dem Gesetzbuch hört, zerreißt er seine Kleider.',
        'Dann gebietet er dem Priester Hilkia, dem Schreiber Saphan und drei anderen Männern: „Geht hin und fragt den HERRN für mich, für das Volk und für ganz Juda nach den Worten dieses Buches, das gefunden ist.',
        '„Denn groß ist der Grimm des HERRN, der über uns entbrannt ist. Unsere Väter haben den Worten dieses Buches nicht gehorcht und nicht getan, was darin geschrieben steht.“'
      ],
      // nur Fragen (ernst)
      task: { kind: 'quiz', hint: 'Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Was tut der König, als er die Worte aus dem Gesetzbuch hört?', options: ['Er zerreißt seine Kleider.', 'Er läuft aus dem Haus.', 'Er schreibt einen Brief.'], answer: 0 },
        { q: 'Wen sollen die Männer fragen?', options: ['den HERRN', 'den Schreiber', 'das ganze Volk'], answer: 0 },
        { q: 'Was haben die Väter nicht getan?', options: ['Sie haben den Worten dieses Buches nicht gehorcht.', 'Sie haben das Haus nicht gebaut.', 'Sie haben den König nicht gefragt.'], answer: 0 }
      ]
    },
    {
      id: 5,
      image: `${PICS}etappe-bild-05-v2.webp`,
      music: 'audio/abenteuer/josia/musik-schriftrolle-v1.mp3',
      title: 'Hulda, die Prophetin',
      ref: '2. Könige 22,14–20',
      text: [
        'Hilkia, Saphan und die drei anderen Männer gehen zu der Prophetin Hulda. Sie wohnt in Jerusalem, im zweiten Teil der Stadt. Die Männer reden mit ihr.',
        'Hulda spricht: „So spricht der HERR, der Gott Israels: Ich will Unglück über diese Stätte und ihre Einwohner bringen. Denn sie haben mich verlassen und anderen Göttern Weihrauch verbrannt.',
        'Aber sagt dem König von Juda, der euch gesandt hat: Dein Herz ist weich geworden, und du hast dich vor dem HERRN gedemütigt. Du hast deine Kleider zerrissen und vor mir geweint. Darum habe ich dich erhört, spricht der HERR.',
        'Ich will dich zu deinen Vätern sammeln. In Frieden sollst du in dein Grab kommen.“ Und die Männer sagen es dem König wieder.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Zu wem gehen die Männer?', options: ['zu der Prophetin Hulda', 'zu dem Propheten Jesaja', 'zu dem Schreiber Saphan'], answer: 0 },
        { q: 'Wo wohnt Hulda?', options: ['in Jerusalem', 'in Ägypten', 'in Ninive'], answer: 0 },
        { q: 'Was hat der König getan, sagt der HERR?', options: ['Er hat seine Kleider zerrissen und geweint.', 'Er hat ein neues Haus gebaut.', 'Er hat viel Silber gegeben.'], answer: 0 }
      ]
    },
    {
      id: 6,
      image: `${PICS}etappe-bild-06.webp`,
      music: 'audio/abenteuer/josia/musik-zuhoeren-v1.mp3',
      title: 'Alle hören das Buch',
      ref: '2. Könige 23,1–3',
      text: [
        'Der König sendet hin, und alle Ältesten von Juda und von Jerusalem kommen zu ihm. Dann geht er hinauf in das Haus des HERRN. Alle Männer von Juda gehen mit ihm und alle Einwohner von Jerusalem, die Priester, die Propheten und das ganze Volk, Klein und Groß.',
        'Der König liest vor ihren Ohren alle Worte aus dem Buch des Bundes, das im Haus des HERRN gefunden worden ist.',
        'Dann tritt er an die Säule und schließt vor dem HERRN einen Bund: Sie sollen dem HERRN nachwandeln und seine Gebote halten, von ganzem Herzen und von ganzer Seele, und tun, was in diesem Buch geschrieben steht. Und alles Volk tritt in den Bund.'
      ],
      // Spiel: Lückenvers (lueckenvers, bekannt, Merkvers 2. Kön 23,2)
      task: { kind: 'lueckenvers', hint: 'Setze das fehlende Wort in den Vers.', verse: VERS },
      questions: [
        { q: 'Wer kommt zum Haus des HERRN?', options: ['das ganze Volk, Klein und Groß', 'nur die Priester', 'nur die Ältesten'], answer: 0 },
        { q: 'Was tut der König an der Säule?', options: ['Er schließt einen Bund mit dem HERRN.', 'Er sammelt Geld.', 'Er feiert ein Fest.'], answer: 0 }
      ]
    },
    {
      id: 7,
      image: `${PICS}etappe-bild-07.webp`,
      music: 'audio/abenteuer/josia/musik-zuhoeren-v1.mp3',
      title: 'Das Haus wird aufgeräumt',
      ref: '2. Könige 23,4.12; 2. Chronik 34,5',
      text: [
        'Josia gebietet dem Hohenpriester Hilkia, den Priestern nach ihm und den Hütern an der Schwelle: Sie sollen aus dem Haus des HERRN alle Geräte hinaustun, die für den Baal und für andere Götter gemacht worden sind.',
        'Die Priester und die Hüter tragen die Geräte aus dem Haus des HERRN hinaus, vor die Stadt Jerusalem.',
        'Auch die Altäre in den beiden Höfen am Haus des HERRN, die Manasse gemacht hat, bricht der König ab.',
        'So reinigt Josia Juda und Jerusalem.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Was sollen die Priester aus dem Haus des HERRN hinaustun?', options: ['die Geräte für den Baal und für andere Götter', 'das Buch des Bundes', 'das Geld der Werkleute'], answer: 0 },
        { q: 'Wohin tragen sie die Geräte?', options: ['vor die Stadt Jerusalem', 'auf den Berg Zion', 'in das Haus des Königs'], answer: 0 },
        { q: 'Was bricht der König ab?', options: ['die Altäre in den beiden Höfen, die Manasse gemacht hat', 'die Mauer der Stadt', 'die Häuser der Werkmeister'], answer: 0 }
      ]
    },
    {
      id: 8,
      image: `${PICS}etappe-bild-08-v2.webp`,
      music: 'audio/abenteuer/josia/musik-zuhoeren-v1.mp3',
      title: 'Das große Passahfest',
      ref: '2. Könige 23,21–23.25; 2. Chronik 35,2.15.17',
      text: [
        'Der König gebietet dem ganzen Volk: „Haltet dem HERRN, eurem Gott, Passah, wie es geschrieben steht in diesem Buch des Bundes!“',
        'Josia stellt die Priester an ihren Dienst im Haus des HERRN und stärkt sie. Die Sänger stehen an ihrem Platz, und die Torhüter stehen an allen Toren. Die Kinder Israel, die da sind, halten zu der Zeit das Passah und sieben Tage lang das Fest der ungesäuerten Brote.',
        'Es ist kein Passah so gehalten worden wie dieses, von der Zeit der Richter an und in allen Zeiten der Könige. Im achtzehnten Jahr des Königs Josia wird dieses Passah dem HERRN in Jerusalem gehalten.',
        'Seinesgleichen war vor Josia kein König gewesen, der sich so von ganzem Herzen, von ganzer Seele und mit allen Kräften zum HERRN bekehrte, nach allem Gesetz des Mose.'
      ],
      // Spiel: Der Festtisch (festtafel, neu)
      task: { kind: 'festtafel', hint: 'Das Fest wird gedeckt. Stelle auf jeden Platz eine Sorte. In jeder Zeile und in jeder Spalte darf jede Sorte nur einmal stehen.', feastTable: FESTTAFEL },
      questions: [
        { q: 'Was gebietet der König dem Volk?', options: ['Haltet dem HERRN Passah.', 'Baut eine neue Mauer.', 'Bringt mir Silber.'], answer: 0 },
        { q: 'In welchem Jahr des Königs Josia wird dieses Passah gehalten?', options: ['im achtzehnten Jahr', 'im ersten Jahr', 'im zwölften Jahr'], answer: 0 }
      ]
    }
  ],
  exam: [
    { q: 'Wie alt ist Josia, als er König wird?', options: ['acht Jahre', 'zwölf Jahre', 'fünfundzwanzig Jahre'], answer: 0 },
    { q: 'Wer findet das Buch?', options: ['der Hohepriester Hilkia', 'der Schreiber Saphan', 'der König Josia'], answer: 0 },
    { q: 'Was tut der König, als er die Worte aus dem Gesetzbuch hört?', options: ['Er zerreißt seine Kleider.', 'Er läuft aus dem Haus.', 'Er schreibt einen Brief.'], answer: 0 },
    { q: 'Zu wem gehen die Männer?', options: ['zu der Prophetin Hulda', 'zu dem Propheten Jesaja', 'zu dem Schreiber Saphan'], answer: 0 },
    { q: 'Wer kommt zum Haus des HERRN?', options: ['das ganze Volk, Klein und Groß', 'nur die Priester', 'nur die Ältesten'], answer: 0 },
    { q: 'Was gebietet der König dem Volk?', options: ['Haltet dem HERRN Passah.', 'Baut eine neue Mauer.', 'Bringt mir Silber.'], answer: 0 }
  ]
}

// the games that lie on a stage picture (drawn soft by the app) follow the picture of their stage
for (const st of josia.stages) {
  if (st.task.verse) st.task.verse.background = backdropOr(st.task.verse.background, st.image ?? st.task.verse.background)
}

// the German recordings of the stories (voice Achernar, files "geschichte-NN-vK.mp3"; K is the version, a re-recorded story gets a new number); until a recording is made the app reads with the voice of the device.
// stage -> version of the file in public/audio/abenteuer/josia/ (written by bauen_josia.py from the files that exist and ergebnis/geltend.json)
const RECORDING_VERSION: Record<number, number> = { 1: 2, 2: 4, 3: 8, 4: 8, 5: 4, 6: 2, 7: 4, 8: 2 }
for (const s of josia.stages) {
  const version = RECORDING_VERSION[s.id]
  const file = version ? `audio/abenteuer/josia/geschichte-${String(s.id).padStart(2, '0')}-v${version}.mp3` : undefined
  Object.defineProperty(s, 'audio', { get: () => (adventureLanguage.value === 'en' ? undefined : file), enumerable: true, configurable: true })
}

// the background music of this adventure: pieces made with Google's Lyria; they follow one another at random (a stage with its own `music` plays exactly that piece)
josia.music = [
  'audio/abenteuer/josia/musik-koenigskind-v1.mp3',
  'audio/abenteuer/josia/musik-schriftrolle-v1.mp3',
  'audio/abenteuer/josia/musik-zuhoeren-v1.mp3'
]

// the English texts (title, stories, questions, hints) lie over the German ones; the screens show them when the app is English
localize(josia, josiaEn)
