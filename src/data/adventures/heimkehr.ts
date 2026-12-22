/**
 * Abenteuer "Die Heimkehr: Ein neues Haus für den HERRN" (Jeremia 29, Esra 1 bis 6, Haggai 1; id `heimkehr`) für 7 bis 10 Jahre: 9 Etappen. Entstanden nach dem Skill "LambKing Abenteuer Skill".
 * Luther 1912 kindgerecht erzählt; Namen wie bei Luther (Kores, Serubabel, Jesua, Sesbazar, Ahmetha, Thathnai, Haggai, Sacharja, Darius). Weggelassen (ETAPPENPLAN.md): die Listen von Esra 2, die Briefe von Esra 4,6-23,
 * die Drohung von Esra 6,11-12, die Zahlen der Opfer, Haggai 2. Etappe 4 nennt die Brandopfer in einem ruhigen Satz, im Bild gibt es kein Opfer (der Altar ist kalt); Etappe 6 nennt "die Gegner von Juda und Benjamin"
 * (Anton 19.12.2026, "Ja, wie empfohlen"). Gott der Vater, Engel (Haggai ist ein Mensch im Bild), Götterfiguren und Opferszenen sind nie im Bild; kein Blut, keine Waffen, keine Soldaten, keine Schrift im Bild.
 * Merkvers: Esra 3,11 (das Lobwort beim Grundlegen, nach dem Abschlussquiz); der Lückenvers in Etappe 9 trägt Esra 6,22, erster Teil.
 * Quelle der Texte: D:/Claude/Abenteuer-Heimkehr/ENTWURF_Heimkehr.md, Plan: ETAPPENPLAN.md, Figuren: FIGUREN.md, Spiele: SPIELE.md.
 * Die richtige Antwort steht in den Daten IMMER zuerst (answer: 0); die App mischt die Antworten beim Anzeigen.
 * Spiele (Antons Regel 5.11.2026: höchstens zwei bekannte Spiele, nie hintereinander): 3 Die Gefäße umladen (umladen, neu), 5 Der Hebebaum (hebebaum, neu), 8 Die Rolle im Regal (rollenregal, neu),
 * 9 Lückenvers (lueckenvers, bekannt, Esra 6,22 erster Teil); die Etappen 1, 2, 4, 6 und 7 nur Fragen.
 * Dateien dieses Abenteuers liegen NUR in diesen Ordnern (der normale Build lässt sie weg, siehe vite.config.noah.ts):
 * images/abenteuer/heimkehr/, images/abenteuer/spiele/heimkehr/<spiel>/, audio/abenteuer/heimkehr/.
 * Das Abenteuer ist nicht öffentlich: es ist hinter dem Vorschau-Link versteckt (`src/data/adventures/index.ts`).
 * ERZEUGT von D:/Claude/Abenteuer-Heimkehr/tools/bauen_heimkehr.py: nicht von Hand ändern.
 */
import type { Journey, VerseGame } from '@/types/adventure'
import type { LeverLiftGame, RollShelfGame, VesselMoveGame } from '@/utils/heimkehrNeu'
import { josef } from './josef'
import { HEIMKEHR_PATH } from './heimkehrPath'
import { localize } from './localize'
import { adventureLanguage } from '@/use/adventureLanguage'
import { heimkehrEn } from './en/heimkehr.en'
import { backdropOr } from '@/utils/gameBackground'

// Etappenbilder (Variante a, bei b mit Endung nach Antons Wahl): `images/abenteuer/heimkehr/etappe-bild-NN.webp`, 960 × 640
const PICS = 'images/abenteuer/heimkehr/'
const G = 'images/abenteuer/spiele/heimkehr/'

/**
 * Etappe 3, "Die Gefäße umladen" (neu, `umladen`, Esra 1,6-8.11): die Becken stehen als Turm auf dem Tisch im Palasthof und sollen auf den Karren; das Kind trägt immer nur das oberste Becken eines Platzes an einen
 * anderen Platz, ein großes Becken darf nie auf einem kleinen liegen (Rätsel nach dem Turm von Hanoi; die Kiste ist der Platz dazwischen). Tisch, Kiste, Karren, die Regel und die Zahl der Becken (drei und vier)
 * sind Spielregeln, keine Bibelworte; das Spiel nennt keine Zahl der Bibel (5400, 42 360).
 * Runde 1: drei Becken auf dem Tisch, genau eine kürzeste Lösung (7 Züge); Runde 2: vier Becken, [[4,1],[3],[2]], genau eine kürzeste Lösung (10 Züge). Lagen: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_heimkehr.json).
 * Bilder (`spiele/heimkehr/umladen/`): `hof` (1500 × 1000), `tisch` und `kiste` (600 × 340), `karren` (640 × 380), `becken-1` bis `becken-4` (132 × 60, 190 × 86, 255 × 116, 330 × 150).
 */
const UMLADEN: VesselMoveGame = {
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

/**
 * Etappe 5, "Der Hebebaum" (neu, `hebebaum`, Esra 3,7-8.10): von der Seite liegt am Rand der Baugrube ein großer behauener Quader; die zwei Bauleute haben einen Balken darunter geschoben; das Kind legt den Stützstein
 * auf eine von neun Platten und lässt die Bauleute drücken. Je weiter der Stützstein vom Quader weg ist, desto höher hebt sich der Quader, aber desto schwerer ist es für die Bauleute; der Quader muss bis zur goldenen Linie
 * steigen und die Bauleute müssen es schaffen (Kraft: Gewicht × Platz ≤ Kraft × (10 − Platz); Höhe: Hub × Platz ≥ Höhe × (10 − Platz); Kraft 4, Hub 4). Hebebaum, Stützstein, Platten, goldene Linie und alle Zahlen sind
 * Spielregeln, keine Bibelworte; das Spiel zeigt weder Jauchzen noch Weinen. Runde 1: ein Quader (Platz 4 bis 6); Runde 2: ein flacher (Platz 4 bis 8) und der große, der Grundstein (nur Platz 5).
 * Lagen: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_heimkehr.json). Bilder (`spiele/heimkehr/hebebaum/`): `grube` (1500 × 1000), `quader-mittel|gross|flach` (380 × 230, 520 × 300, 340 × 140),
 * `balken` (1200 × 100), `stuetzstein` (190 × 150), `marke` (110 × 36), `maenner-bereit|druecken` (je 520 × 520), `rundholz` (440 × 110).
 */
const HEBEBAUM: LeverLiftGame = {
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

/**
 * Etappe 8, "Die Rolle im Regal" (neu, `rollenregal`, Esra 5,3.6; 6,1-2): in der Schlossbibliothek von Ahmetha liegen Rollen in den Nischen eines Regals; Hinweiskarten sagen, wie die gesuchte Rolle aussieht (alt oder neu,
 * dünn oder dick, mit Siegel oder ohne, nicht in der obersten Reihe); das Kind tippt die eine Rolle, auf die alle Hinweise passen. Die Rollen bleiben zugerollt, nichts wird gelesen oder genannt. Regal, Merkmale, Hinweise und
 * Reihen sind Spielregeln, keine Bibelworte (die Siegel tragen kein Zeichen).
 * Runde 1: 3 × 2 Nischen, Hinweise "alt" und "dünn", Werkzeug (Hinweis antippen = Rollen dunkel); Runde 2: 4 × 3 Nischen, Hinweise "dünn", "kein Siegel", "nicht in der obersten Reihe", zwei gleiche Rollen (die Zwillinge),
 * kein Werkzeug (nur die Hilfe). In jeder Runde passt genau eine Rolle auf alle Hinweise, jeder Hinweis ist nötig. Lagen des Regals: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_heimkehr.json).
 * Bilder (`spiele/heimkehr/rollenregal/`): `wand-1|2` (1500 × 1000), `rolle-neu-duenn|neu-dick|alt-duenn|alt-dick` (240 × 60 / 100), `siegel` (60 × 60), `hinweiskarte` (360 × 200), `pult` (640 × 300).
 */
const ROLLENREGAL: RollShelfGame = {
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

/**
 * Etappe 9, "Lückenvers" (bekannt 1, Esra 6,22, erster Teil): der Vers steht im Wortlaut von Luther 1912 („Und hielten das Fest der ungesäuerten Brote sieben Tage mit Freuden“); der zweite Teil („denn der HERR hatte
 * sie fröhlich gemacht“) steht bewusst nicht im Spiel, er ist die Antwort von Frage 2 der Etappe. Tafel und Blatt wie in allen Abenteuern (aus `spiele/simson/lueckenvers/` kopiert), Hintergrund `hintergrund/vers-hintergrund`
 * (Vorhof des fertigen Hauses am Abend, ohne Menschen). Der Merkvers des Abenteuers ist ein anderer (Esra 3,11).
 */
const VERS: VerseGame = {
  background: `${G}hintergrund/vers-hintergrund.webp`,
  board: `${G}lueckenvers/tafel.webp`,
  leaf: `${G}lueckenvers/blatt.webp`,
  rounds: [
    {
      hint: 'Setze das fehlende Wort in den Vers.',
      parts: ['Und hielten das Fest der ungesäuerten ', ' sieben Tage mit Freuden.'],
      words: ['Brote', 'Krüge', 'Lieder'],
      answers: [0]
    },
    {
      hint: 'Jetzt fehlen zwei Wörter.',
      parts: ['Und hielten das ', ' der ungesäuerten Brote ', ' Tage mit Freuden.'],
      words: ['Fest', 'sieben', 'Haus', 'vierzehn'],
      answers: [0, 1]
    }
  ]
}

export const heimkehr: Journey = {
  id: 'heimkehr',
  title: 'Die Heimkehr: Ein neues Haus für den HERRN',
  subtitle: 'Von Babel zurück nach Jerusalem, bis das Haus fertig ist',
  age: '8-10',
  downloadMb: 12, // gemessen 20.12.2026: alle 101 Dateien von journeyFiles(heimkehr) = 11,70 MB, aufgerundet
  medal: `${PICS}medaille-v3.webp`, // Medaille 3 (Antons Wahl 23.12.2026)
  // Geschenk-Ausmalbild (Standard bis zu Antons Wahl: Variante b): Der Grundstein, Konturzeichnung für Zehnjährige
  gift: { title: 'Das neue Haus', image: `${PICS}geschenk-b.webp` },
  // die gemalte Karte (Panorama in drei Stücken, 9920 × 1648 px, OpenAI-Bildmodell): von Babel über den Zug und den Altar, den Grundstein, die Arbeit, die Propheten und den Brief an den König bis zum fertigen Haus (neun Stationen);
  // Stationen aus ergebnis/panorama-<Fassung>/map-heimkehr*.json, Perlenweg aus heimkehrPath.ts
  map: {
    images: [1, 2, 3].map((n) => `images/abenteuer/heimkehr/karte-pano-v1-${n}.webp`),
    ring: josef.map.ring,
    aspect: 9920 / 1648,
    widthPx: 9920,
    stages: [
      { x: 0.0907, y: 0.6432, d: 0.0339 },
      { x: 0.1341, y: 0.2002, d: 0.0339 },
      { x: 0.3589, y: 0.6553, d: 0.0339 },
      { x: 0.4083, y: 0.2670, d: 0.0339 },
      { x: 0.5847, y: 0.6371, d: 0.0339 },
      { x: 0.6552, y: 0.1517, d: 0.0339 },
      { x: 0.7056, y: 0.6311, d: 0.0339 },
      { x: 0.7681, y: 0.1340, d: 0.0339 },
      { x: 0.8548, y: 0.5947, d: 0.0339 }
    ],
    exam: { x: 0.9758, y: 0.2427, d: 0.0339 },
    path: HEIMKEHR_PATH
  },
  stages: [
    {
      id: 1,
      image: `${PICS}etappe-bild-01-b.webp`,
      music: 'audio/abenteuer/heimkehr/musik-ferne-v1.mp3',
      title: 'Ein Brief nach Babel',
      ref: 'Jeremia 29,1.4–5.7.10–11.13–14',
      text: [
        'Das Volk Juda lebt in Babel, weit weg von Jerusalem. Nebukadnezar hat die Menschen von dort weggeführt. Nun schreibt der Prophet Jeremia ihnen einen Brief aus Jerusalem.',
        '„So spricht der HERR, der Gott Israels: Baut Häuser, in denen ihr wohnen könnt, und pflanzt Gärten und esst ihre Früchte. Sucht der Stadt Bestes, in die ich euch habe wegführen lassen, und betet für sie zum HERRN. Denn wenn es ihr wohl geht, so geht es auch euch wohl.',
        '„Wenn in Babel siebzig Jahre um sind, will ich euch wieder an diesen Ort bringen. Ich weiß wohl, was ich für Gedanken über euch habe: Gedanken des Friedens und nicht des Leidens, dass ich euch gebe, worauf ihr wartet.',
        '„Ihr werdet mich suchen und finden. Wenn ihr mich von ganzem Herzen sucht, will ich mich von euch finden lassen.“'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wer schreibt den Brief?', options: ['der Prophet Jeremia', 'der König Kores', 'der Prophet Haggai'], answer: 0 },
        { q: 'Was sollen die Menschen in Babel bauen und pflanzen?', options: ['Häuser und Gärten', 'Mauern und Türme', 'Altäre und Zelte'], answer: 0 },
        { q: 'Wie viele Jahre dauert es, bis der HERR sie zurückbringt?', options: ['siebzig Jahre', 'zwölf Jahre', 'vierzig Jahre'], answer: 0 }
      ]
    },
    {
      id: 2,
      image: `${PICS}etappe-bild-02-b.webp`,
      music: 'audio/abenteuer/heimkehr/musik-ferne-v1.mp3',
      title: 'Kores ruft aus',
      ref: 'Esra 1,1–4',
      text: [
        'Im ersten Jahr des Kores, des Königs in Persien, erweckt der HERR den Geist des Königs. So erfüllt sich das Wort, das der HERR durch Jeremia geredet hat. Kores lässt durch sein ganzes Königreich ausrufen und auch aufschreiben:',
        '„So spricht Kores, der König in Persien: Der HERR, der Gott des Himmels, hat mir alle Königreiche der Erde gegeben. Er hat mir befohlen, ihm ein Haus zu bauen zu Jerusalem in Juda.',
        '„Wer nun unter euch zu seinem Volk gehört, mit dem sei sein Gott, und er ziehe hinauf nach Jerusalem in Juda und baue das Haus des HERRN, des Gottes Israels. Er ist der Gott, der zu Jerusalem ist.',
        '„Und wer noch übrig ist, wo er auch fremd ist, dem sollen die Leute seines Ortes helfen mit Silber und Gold, mit Gut und Vieh.“'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wer ist Kores?', options: ['der König in Persien', 'der Prophet in Babel', 'ein Priester in Jerusalem'], answer: 0 },
        { q: 'Was hat der HERR dem Kores befohlen?', options: ['ihm ein Haus zu bauen zu Jerusalem', 'eine Mauer um Babel zu bauen', 'das Volk Juda zu zählen'], answer: 0 },
        { q: 'Womit sollen die Leute seines Ortes helfen?', options: ['mit Silber und Gold, mit Gut und Vieh', 'mit Brot und Wein', 'mit Zelten und Wagen'], answer: 0 }
      ]
    },
    {
      id: 3,
      image: `${PICS}etappe-bild-03.webp`,
      music: 'audio/abenteuer/heimkehr/musik-ferne-v1.mp3',
      title: 'Sie machen sich auf',
      ref: 'Esra 1,5–8.11; 2,1–2.64',
      text: [
        'Da machen sich die Obersten der Familien aus Juda und Benjamin auf, dazu die Priester und die Leviten, alle, deren Geist Gott erweckt hat. Sie wollen nach Jerusalem hinaufziehen und das Haus des HERRN bauen. Alle ringsum stärken ihnen die Hände mit silbernem und goldenem Gerät, mit Gut und Vieh.',
        'König Kores gibt heraus, was Nebukadnezar aus dem Haus des HERRN in Jerusalem genommen hat: die goldenen und silbernen Gefäße. Sie werden Sesbazar, dem Fürsten von Juda, zugezählt. Es sind fünftausendvierhundert.',
        'Sesbazar bringt sie alle hinauf. Aus Babel ziehen Serubabel und Jesua und zweiundvierzigtausenddreihundertsechzig Menschen nach Jerusalem und Juda, ein jeder in seine Stadt.'
      ],
      // Spiel: Die Gefäße umladen (umladen, neu)
      task: { kind: 'umladen', hint: 'Die Becken sollen auf den Karren. Trage immer das oberste Becken an einen anderen Platz. Ein großes Becken darf nie auf einem kleinen liegen.', vesselMove: UMLADEN },
      questions: [
        { q: 'Woher hat Nebukadnezar die Gefäße genommen?', options: ['aus dem Haus des HERRN in Jerusalem', 'aus dem Haus des Königs von Tyrus', 'aus dem Schatz des Darius'], answer: 0 },
        { q: 'Wem werden die Gefäße zugezählt?', options: ['Sesbazar, dem Fürsten von Juda', 'dem Propheten Jeremia', 'dem König Nebukadnezar'], answer: 0 }
      ]
    },
    {
      id: 4,
      image: `${PICS}etappe-bild-04-b.webp`,
      music: 'audio/abenteuer/heimkehr/musik-grundstein-v1.mp3',
      title: 'Der Altar',
      ref: 'Esra 3,1–2.4.6',
      text: [
        'Als der siebente Monat kommt, sind die Kinder Israel in ihren Städten. Da kommt das Volk in Jerusalem zusammen wie ein Mann.',
        'Jesua und seine Brüder, die Priester, machen sich auf, und mit ihnen Serubabel und seine Brüder. Sie bauen den Altar des Gottes Israels, wie es geschrieben steht im Gesetz Moses, des Mannes Gottes.',
        'Sie halten das Laubhüttenfest, wie es geschrieben steht, und am ersten Tag des siebenten Monats fangen sie an, dem HERRN Brandopfer zu bringen. Aber der Grund des Tempels ist noch nicht gelegt.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wie kommt das Volk in Jerusalem zusammen?', options: ['wie ein Mann', 'in kleinen Gruppen', 'nacheinander'], answer: 0 },
        { q: 'Was bauen Jesua und Serubabel?', options: ['den Altar des Gottes Israels', 'die Mauer von Jerusalem', 'ein Haus für den König'], answer: 0 },
        { q: 'Was ist noch nicht gelegt?', options: ['der Grund des Tempels', 'der Altar', 'der Boden des Vorhofs'], answer: 0 }
      ]
    },
    {
      id: 5,
      image: `${PICS}etappe-bild-05.webp`,
      music: 'audio/abenteuer/heimkehr/musik-grundstein-v1.mp3',
      title: 'Der Grundstein',
      ref: 'Esra 3,7–8.10–13',
      text: [
        'Die Heimgekehrten geben den Steinmetzen und Zimmerleuten Geld und lassen Zedernholz vom Libanon holen, wie Kores es befohlen hat. Im zweiten Jahr nach ihrer Ankunft in Jerusalem fangen Serubabel und Jesua mit den Priestern und Leviten an zu bauen.',
        'Als die Bauleute den Grund am Tempel des HERRN legen, stehen die Priester in ihren Kleidern mit Trompeten da und die Leviten mit Zimbeln. Sie loben den HERRN und singen: „Er ist gütig, und seine Barmherzigkeit währt ewiglich über Israel.“ Und alles Volk jauchzt laut.',
        'Aber viele der alten Priester und Leviten und Obersten, die das erste Haus gesehen haben, weinen laut, als dieses Haus vor ihren Augen gegründet wird. Viele andere jauchzen mit Freuden. Das Volk kann das Jauchzen und das laute Weinen nicht unterscheiden; denn das Volk jauchzt so laut, dass man es weit in der Ferne hört.'
      ],
      // Spiel: Der Hebebaum (hebebaum, neu)
      task: { kind: 'hebebaum', hint: 'Der große Quader soll in die Grube. Schiebe den Stützstein unter den Balken und drücke. Der Quader muss bis zur goldenen Linie steigen.', leverLift: HEBEBAUM },
      questions: [
        { q: 'Wer weint laut, als der Grund gelegt wird?', options: ['die alten Priester und Leviten', 'die Steinmetzen und Zimmerleute', 'die Kinder und die jungen Männer'], answer: 0 },
        { q: 'Was kann das Volk nicht unterscheiden?', options: ['das Jauchzen und das laute Weinen', 'die Trompeten und die Zimbeln', 'die Priester und die Leviten'], answer: 0 }
      ]
    },
    {
      id: 6,
      image: `${PICS}etappe-bild-06.webp`,
      music: 'audio/abenteuer/heimkehr/musik-grundstein-v1.mp3',
      title: 'Die Arbeit ruht',
      ref: 'Esra 4,1–4.24',
      text: [
        'Als die Gegner von Juda und Benjamin hören, dass die Heimgekehrten dem HERRN, dem Gott Israels, den Tempel bauen, kommen sie zu Serubabel und zu den Obersten der Familien. „Wir wollen mit euch bauen“, sagen sie, „denn wir suchen euren Gott gleichwie ihr, und wir haben ihm geopfert, seit der König von Assyrien uns heraufgebracht hat.“',
        'Serubabel und Jesua und die anderen Obersten antworten: „Es ziemt sich nicht, dass ihr und wir das Haus unseres Gottes bauen. Wir wollen allein dem HERRN, dem Gott Israels, bauen, wie uns Kores, der König in Persien, geboten hat.“',
        'Da hindern die Gegner die Hände des Volkes Juda und schrecken sie ab im Bauen. Die Arbeit am Haus Gottes in Jerusalem hört auf. Sie ruht bis ins zweite Jahr des Darius.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Was sagen die Gegner von Juda und Benjamin zuerst?', options: ['Wir wollen mit euch bauen.', 'Wir wollen das Haus kaufen.', 'Wir bringen euch Holz.'], answer: 0 },
        { q: 'Was antworten Serubabel und Jesua?', options: ['Wir wollen allein dem HERRN bauen.', 'Wir bauen gern zusammen.', 'Wir fragen erst den König.'], answer: 0 },
        { q: 'Bis wann ruht die Arbeit am Haus Gottes?', options: ['bis ins zweite Jahr des Darius', 'bis ins erste Jahr des Kores', 'bis zum siebenten Monat'], answer: 0 }
      ]
    },
    {
      id: 7,
      image: `${PICS}etappe-bild-07.webp`,
      music: 'audio/abenteuer/heimkehr/musik-heimhaus-v1.mp3',
      title: 'Haggai und Sacharja',
      ref: 'Esra 5,1–2; Haggai 1,1–2.4.8.12–14',
      text: [
        'Im zweiten Jahr des Königs Darius reden die Propheten Haggai und Sacharja im Namen des Gottes Israels zu den Juden.',
        'Haggai spricht: „So spricht der HERR: Dies Volk spricht: ‚Die Zeit ist noch nicht da, dass man des HERRN Haus baue.‘ Aber eure Zeit ist da, dass ihr in getäfelten Häusern wohnt, und dies Haus muss wüst stehen? Geht hin auf das Gebirge und holt Holz und baut das Haus; das soll mir angenehm sein.“',
        'Da hören Serubabel und Jesua und alle übrigen des Volkes auf die Worte des Propheten Haggai. Haggai, der die Botschaft des HERRN hat, spricht zum Volk: „Ich bin mit euch, spricht der HERR.“',
        'Der HERR erweckt den Geist Serubabels und Jesuas und des ganzen Volkes. Sie kommen und arbeiten wieder am Haus des HERRN, und die Propheten Gottes sind bei ihnen und stärken sie.'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Welche Propheten reden zu den Juden?', options: ['Haggai und Sacharja', 'Jeremia und Daniel', 'Jesaja und Elia'], answer: 0 },
        { q: 'Was sollen sie auf dem Gebirge holen?', options: ['Holz', 'Steine', 'Lehm'], answer: 0 },
        { q: 'Was sagt der HERR durch Haggai zum Volk?', options: ['Ich bin mit euch.', 'Wartet noch ein Jahr.', 'Geht zurück nach Babel.'], answer: 0 }
      ]
    },
    {
      id: 8,
      image: `${PICS}etappe-bild-08.webp`,
      music: 'audio/abenteuer/heimkehr/musik-heimhaus-v1.mp3',
      title: 'Der Brief an den König Darius',
      ref: 'Esra 5,3.6.11.13; 6,1–3.6–8',
      text: [
        'Zu der Zeit kommt Thathnai, der Landpfleger des Königs, nach Jerusalem. Er fragt die Ältesten der Juden: „Wer hat euch befohlen, dies Haus zu bauen?“',
        'Die Ältesten antworten: „Wir sind Knechte des Gottes des Himmels und der Erde. Im ersten Jahr des Kores hat der König Kores befohlen, dieses Haus Gottes zu bauen.“ Thathnai schreibt darüber an den König Darius.',
        'Darius lässt in den Schriften des Königs suchen. In Ahmetha, im Schloss in Medien, findet man ein Buch. Darin steht: „Im ersten Jahr des Königs Kores befahl der König Kores, das Haus Gottes zu Jerusalem zu bauen.“',
        'Darius schreibt an Thathnai: „Haltet euch fern von ihnen. Lasst sie arbeiten am Haus Gottes. Die Kosten gebt ihnen aus des Königs Gütern, und wehrt ihnen nicht.“'
      ],
      // Spiel: Die Rolle im Regal (rollenregal, neu)
      task: { kind: 'rollenregal', hint: 'Die Schreiber suchen eine bestimmte Rolle im Regal. Die Hinweise sagen, wie sie aussieht. Tippe die Rolle an, auf die alle Hinweise passen.', rollShelf: ROLLENREGAL },
      questions: [
        { q: 'Wer kommt nach Jerusalem und fragt, wer das Bauen befohlen hat?', options: ['Thathnai, der Landpfleger', 'der König Darius', 'der Prophet Haggai'], answer: 0 },
        { q: 'Was findet man in Ahmetha?', options: ['ein Buch mit dem Befehl des Kores', 'einen Brief von Nebukadnezar', 'eine Kiste mit Gold'], answer: 0 }
      ]
    },
    {
      id: 9,
      image: `${PICS}etappe-bild-09.webp`,
      music: 'audio/abenteuer/heimkehr/musik-heimhaus-v1.mp3',
      title: 'Das Haus wird fertig',
      ref: 'Esra 6,13–16.18–19.22',
      text: [
        'Thathnai und seine Männer tun mit Fleiß, was Darius ihnen geschrieben hat. Die Ältesten der Juden bauen, und es geht gut voran durch die Worte der Propheten Haggai und Sacharja.',
        'Am dritten Tag des Monats Adar, im sechsten Jahr des Königs Darius, ist das Haus fertig.',
        'Die Kinder Israel, die Priester, die Leviten und die anderen, die aus Babel heimgekehrt sind, weihen das Haus Gottes ein, mit Freuden. Sie bestellen die Priester und die Leviten in ihren Ordnungen, damit sie Gott in Jerusalem dienen, wie es geschrieben steht im Buch Moses.',
        'Am vierzehnten Tag des ersten Monats halten sie Passah. Sieben Tage lang feiern sie das Fest der ungesäuerten Brote mit Freuden; denn der HERR hat sie fröhlich gemacht und das Herz des Königs zu ihnen gewandt, dass sie gestärkt werden im Werk am Haus Gottes.'
      ],
      // Spiel: Lückenvers (lueckenvers, bekannt, Esra 6,22 erster Teil)
      task: { kind: 'lueckenvers', hint: 'Setze das fehlende Wort in den Vers.', verse: VERS },
      questions: [
        { q: 'In welchem Jahr des Königs Darius wird das Haus fertig?', options: ['im sechsten Jahr', 'im ersten Jahr', 'im zwölften Jahr'], answer: 0 },
        { q: 'Wer hat sie fröhlich gemacht?', options: ['der HERR', 'der König Darius', 'die Propheten'], answer: 0 }
      ]
    }
  ],
  exam: [
    { q: 'Wie viele Jahre dauert es, bis der HERR sein Volk zurückbringt?', options: ['siebzig Jahre', 'zwölf Jahre', 'vierzig Jahre'], answer: 0 },
    { q: 'Was hat der HERR dem Kores befohlen?', options: ['ihm ein Haus zu bauen zu Jerusalem', 'eine Mauer um Babel zu bauen', 'das Volk Juda zu zählen'], answer: 0 },
    { q: 'Was bauen Jesua und Serubabel im siebenten Monat?', options: ['den Altar des Gottes Israels', 'die Mauer von Jerusalem', 'ein Haus für den König'], answer: 0 },
    { q: 'Was kann das Volk nicht unterscheiden?', options: ['das Jauchzen und das laute Weinen', 'die Trompeten und die Zimbeln', 'die Priester und die Leviten'], answer: 0 },
    { q: 'Was sagt der HERR durch Haggai zum Volk?', options: ['Ich bin mit euch.', 'Wartet noch ein Jahr.', 'Geht zurück nach Babel.'], answer: 0 },
    { q: 'In welchem Jahr des Königs Darius wird das Haus fertig?', options: ['im sechsten Jahr', 'im ersten Jahr', 'im zwölften Jahr'], answer: 0 }
  ]
}

// the games that lie on a stage picture (drawn soft by the app) follow the picture of their stage
for (const st of heimkehr.stages) {
  if (st.task.verse) st.task.verse.background = backdropOr(st.task.verse.background, st.image ?? st.task.verse.background)
}

// the German recordings of the stories (voice Achernar, files "geschichte-NN-vK.mp3"; K is the version, a re-recorded story gets a new number); until a recording is made the app reads with the voice of the device.
// stage -> version of the file in public/audio/abenteuer/heimkehr/ (written by bauen_heimkehr.py from the files that exist and ergebnis/geltend.json)
const RECORDING_VERSION: Record<number, number> = { 1: 5, 2: 3, 3: 2, 4: 1, 5: 3, 6: 1, 7: 1, 8: 2, 9: 4 }
for (const s of heimkehr.stages) {
  const version = RECORDING_VERSION[s.id]
  const file = version ? `audio/abenteuer/heimkehr/geschichte-${String(s.id).padStart(2, '0')}-v${version}.mp3` : undefined
  Object.defineProperty(s, 'audio', { get: () => (adventureLanguage.value === 'en' ? undefined : file), enumerable: true, configurable: true })
}

// the background music of this adventure: pieces made with Google's Lyria; they follow one another at random (a stage with its own `music` plays exactly that piece)
heimkehr.music = [
  'audio/abenteuer/heimkehr/musik-ferne-v1.mp3',
  'audio/abenteuer/heimkehr/musik-grundstein-v1.mp3',
  'audio/abenteuer/heimkehr/musik-heimhaus-v1.mp3'
]

// the English texts (title, stories, questions, hints) lie over the German ones; the screens show them when the app is English
localize(heimkehr, heimkehrEn)
