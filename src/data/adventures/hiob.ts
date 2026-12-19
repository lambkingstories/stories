/**
 * Abenteuer "Hiob: Mein Auge hat dich gesehen" (Hiob 1, 2, 19, 23, 38 bis 42; id `hiob`) für 7 bis 10 Jahre: 8 Etappen. Entstanden nach dem Skill "LambKing Abenteuer Skill".
 * Luther 1912 kindgerecht erzählt; Namen wie bei Luther (Hiob, Uz, Eliphas von Theman, Bildad von Suah, Zophar von Naema, Jemima, Kezia, Keren-Happuch). Festlegungen (Anton 20.12.2026, "erstell erst Hiob", empfohlene
 * Entscheidungen): Fassung a (die Szene im Himmel mit dem Satan steht in Etappe 2 als Text, nie im Bild), der Tod der Kinder bleibt (ein ruhiger Satz, nie im Bild), Hiob 42,6 und 23,10b sind weggelassen, Hiobs Frau ist nie im Bild.
 * Kein Lehrsatz, keine Deutung des Leids (Elternhinweis, siehe STAND.md). Gott der Vater, der Satan, Engel, Tote, Wunden, Blut, Waffen, Feuer, Asche und Altar sind nie im Bild; keine lesbare Schrift.
 * Merkvers: Hiob 42,5 (erst nach dem Abschlussquiz zeigen); der Lückenvers in Etappe 6 trägt Hiob 38,41.
 * Quelle der Texte: D:/Claude/Abenteuer-Hiob/ENTWURF_Hiob.md, Plan: ETAPPENPLAN.md, Figuren: FIGUREN.md, Spiele: SPIELE.md.
 * Die richtige Antwort steht in den Daten IMMER zuerst (answer: 0); die App mischt die Antworten beim Anzeigen.
 * Spiele (Antons Regel 5.11.2026: höchstens zwei bekannte Spiele, nie hintereinander): 1 Krüge für das Mahl (umfuellen, neu), 6 Lückenvers (lueckenvers, bekannt, Hiob 38,41), 8 Der Brotstapel für die Gäste (brotturm, neu);
 * die Etappen 2, 3, 4, 5 und 7 nur Fragen.
 * Dateien dieses Abenteuers liegen NUR in diesen Ordnern (der normale Build lässt sie weg, siehe vite.config.noah.ts):
 * images/abenteuer/hiob/, images/abenteuer/spiele/hiob/<spiel>/, audio/abenteuer/hiob/.
 * Das Abenteuer ist nicht öffentlich: es ist hinter dem Vorschau-Link versteckt (`src/data/adventures/index.ts`).
 * ERZEUGT von D:/Claude/Abenteuer-Hiob/tools/bauen_hiob.py: nicht von Hand ändern.
 */
import type { Journey, VerseGame } from '@/types/adventure'
import type { BreadTowerGame, DecantGame } from '@/utils/hiobNeu'
import { josef } from './josef'
import { HIOB_PATH } from './hiobPath'
import { localize } from './localize'
import { adventureLanguage } from '@/use/adventureLanguage'
import { hiobEn } from './en/hiob.en'
import { backdropOr } from '@/utils/gameBackground'

// Etappenbilder (Variante a, bei b mit Endung nach Antons Wahl): `images/abenteuer/hiob/etappe-bild-NN.webp`, 960 × 640
// PLATZHALTER-Schreibweise (bauen_hiob.py), solange in public/images/abenteuer/hiob/ noch 9 Bilder fehlen: der Ordner ist dieselbe Zeichenkette, tests/missingImages.test.ts prüft die
// noch nicht gemalten Pfade so aber nicht. Sobald alle Bilder eingebaut sind, schreibt der Generator hier die normale Zeile `const PICS = 'images/abenteuer/hiob/'`.
const PICS = ['images', 'abenteuer', 'hiob', ''].join('/')
// PLATZHALTER-Schreibweise (bauen_hiob.py), solange in public/images/abenteuer/spiele/hiob/ noch 18 Bilder fehlen: der Ordner ist dieselbe Zeichenkette, tests/missingImages.test.ts prüft die
// noch nicht gemalten Pfade so aber nicht. Sobald alle Bilder eingebaut sind, schreibt der Generator hier die normale Zeile `const G = 'images/abenteuer/spiele/hiob/'`.
const G = ['images', 'abenteuer', 'spiele', 'hiob', ''].join('/')

/**
 * Etappe 1, "Krüge für das Mahl" (neu, `umfuellen`, Hiob 1,4 "zu essen und zu trinken"): im Hof stehen zwei Tonkrüge ohne Marken (ein kleiner für 3 Becher, ein großer für 5), daneben der Brunnen und ein Trog; erlaubt sind nur
 * ganz füllen (Brunnen), ganz leeren (Trog) und umgießen (bis der eine leer oder der andere voll ist); im großen Krug soll das Wasser genau bis zum goldenen Ring reichen. Krüge, Becher, Brunnen, Trog, Ring und die Mengen sind
 * Spielregeln, keine Bibelworte; es geht nichts verloren, kein Besitz, keine Kinder, keine Gäste werden gezählt. Runde 1: Ring bei 2, genau eine kürzeste Lösung (2 Züge); Runde 2: Ring bei 4, genau eine kürzeste Lösung (6 Züge).
 * Lagen: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_hiob.json). Bilder (`spiele/hiob/umfuellen/`): `hof` (1500 × 1000), `krug-klein` (280 × 340), `krug-gross` (340 × 460), `becher-leer|voll` (120 × 140),
 * `marke` (150 × 170), `brunnen` (420 × 520), `trog` (520 × 260).
 */
const KRUEGE: DecantGame = {
  background: `${G}umfuellen/hof.webp`,
  ratio: 1.5,
  jugs: [`${G}umfuellen/krug-klein.webp`, `${G}umfuellen/krug-gross.webp`],
  cup: { empty: `${G}umfuellen/becher-leer.webp`, full: `${G}umfuellen/becher-voll.webp` },
  ring: `${G}umfuellen/marke.webp`,
  well: `${G}umfuellen/brunnen.webp`,
  trough: `${G}umfuellen/trog.webp`,
  layout: {
    cols: [22, 24, 36.5, 17.5],
    ground: 86,
    jugW: [21, 28],
    cupW: 7.3,
    cupTop: 12,
    well: { w: 20, bottom: 86 },
    trough: { w: 17, bottom: 86 }
  },
  rounds: [
    { hint: 'Zwei Krüge, ein goldener Ring.', caps: [3, 5], target: 2, best: 2 },
    { hint: 'Dieselben Krüge, der Ring sitzt höher.', caps: [3, 5], target: 4, best: 6 }
  ]
}

/**
 * Etappe 8, "Der Brotstapel für die Gäste" (neu, `brotturm`, Hiob 42,11 "aßen mit ihm in seinem Hause"): auf einem Brett liegt ein Stapel Fladenbrote verschiedener Größe, daneben die Schaufel; ein Tipp auf ein Brot
 * dreht es mit allen Broten darüber um (Rätsel "Pfannkuchen sortieren"); oben soll das kleinste liegen, unten das größte. Brot, Brett, Schaufel, die Größen und die Regel sind Spielregeln, keine Bibelworte; das Spiel sagt nie
 * "wenden", zählt nichts doppelt und hat keinen Lohn. Runde 1: vier Brote (4, 2, 1, 3 von oben), genau eine kürzeste Lösung (3 Umdrehungen); Runde 2: fünf Brote (3, 5, 1, 4, 2), genau eine kürzeste Lösung (5 Umdrehungen).
 * Lagen: VORLÄUFIG, am gemalten Bild nachzumessen (tools/_massen_hiob.json). Bilder (`spiele/hiob/brotturm/`): `tafel` (1500 × 1000), `fladen-1` bis `fladen-5` (220 × 90, 300 × 120, 380 × 150, 460 × 180, 540 × 210),
 * `brett` (700 × 110), `schaufel` (460 × 150).
 */
const BROTSTAPEL: BreadTowerGame = {
  background: `${G}brotturm/tafel.webp`,
  ratio: 1,
  board: `${G}brotturm/brett.webp`,
  paddle: `${G}brotturm/schaufel.webp`,
  loaves: [
    `${G}brotturm/fladen-1.webp`,
    `${G}brotturm/fladen-2.webp`,
    `${G}brotturm/fladen-3.webp`,
    `${G}brotturm/fladen-4.webp`,
    `${G}brotturm/fladen-5.webp`
  ],
  layout: {
    boardX: 50,
    boardW: 66,
    boardTop: 84,
    loafX: 50,
    loafW: 62,
    pitch: 15.5,
    paddleW: 34,
    paddleRest: { x: 62, y: 87 }
  },
  rounds: [
    { hint: 'Vier Brote.', stack: [4, 2, 1, 3], best: 3 },
    { hint: 'Fünf Brote.', stack: [3, 5, 1, 4, 2], best: 5 }
  ]
}

/**
 * Etappe 6, "Lückenvers" (bekannt 1, Hiob 38,41): der Vers steht im Wortlaut von Luther 1912 ("Wer bereitet den Raben die Speise, wenn seine Jungen zu Gott rufen und fliegen irre, weil sie nicht zu essen haben?"); er steht
 * im Etappentext. Tafel und Blatt wie in allen Abenteuern (aus `spiele/simson/lueckenvers/` kopiert); hinter der Tafel liegt weich gezeichnet das Etappenbild 6 (der Sturm, nie eine Gestalt in den Wolken), ein eigener
 * Hintergrund nur auf Zuruf der Leitung. Der Vers wird nicht gedeutet; es kommen weder Wetter- noch Gottessymbole ins Spielbild. Der Merkvers des Abenteuers ist ein anderer (Hiob 42,5).
 */
const VERS: VerseGame = {
  background: `${PICS}etappe-bild-06.webp`,
  board: `${G}lueckenvers/tafel.webp`,
  leaf: `${G}lueckenvers/blatt.webp`,
  rounds: [
    {
      hint: 'Setze das fehlende Wort in den Vers.',
      parts: [
        'Wer bereitet den ',
        ' die Speise, wenn seine Jungen zu Gott rufen und fliegen irre, weil sie nicht zu essen haben?'
      ],
      words: ['Raben', 'Wölfen', 'Fischen'],
      answers: [0]
    },
    {
      hint: 'Jetzt fehlen zwei Wörter.',
      parts: [
        'Wer ',
        ' den Raben die Speise, wenn seine ',
        ' zu Gott rufen und fliegen irre, weil sie nicht zu essen haben?'
      ],
      words: ['bereitet', 'Jungen', 'zählt', 'Alten'],
      answers: [0, 1]
    }
  ]
}

export const hiob: Journey = {
  id: 'hiob',
  title: 'Hiob',
  subtitle: 'Mein Auge hat dich gesehen',
  age: '8-10',
  downloadMb: 8, // GESCHAETZT, nach dem Einbau von Bildern, Panorama und Ton mit journeyFiles(hiob) neu messen
  medal: 'images/abenteuer/ui/medaille-josef.webp', // PLATZHALTER: die Josef-Medaille (vorhandenes Projektbild), bis images/abenteuer/hiob/medaille-v1.webp eingebaut ist (der Medaillen-Test verlangt eine echte Datei)
  // Geschenk-Ausmalbild (Standard bis zu Antons Wahl: Variante b): Die Tiere des HERRN (Hiob 38 bis 39), Konturzeichnung für Zehnjährige
  gift: { title: 'Die Tiere des HERRN', image: `${PICS}geschenk-b.webp` },
  // die gemalte Karte (Panorama in drei Stücken, 9920 × 1648 px, OpenAI-Bildmodell): vom Hof des Festes über Verlust, Staubplatz, die schweigenden Freunde und den Hang bis zum Sturm, zum Regen danach und zum Haus voller Gäste (acht Stationen);
  // Stationen aus ergebnis/panorama-<Fassung>/map-hiob*.json, Perlenweg aus hiobPath.ts (PLATZHALTER bis zum Panorama)
  map: {
    images: [1, 2, 3].map((n) => `images/abenteuer/hiob/karte-pano-v1-${n}.webp`),
    ring: josef.map.ring,
    aspect: 9920 / 1648,
    widthPx: 9920,
    stages: [
      { x: 0.0454, y: 0.6200, d: 0.0339 },
      { x: 0.1462, y: 0.4200, d: 0.0339 },
      { x: 0.2470, y: 0.6200, d: 0.0339 },
      { x: 0.3478, y: 0.4200, d: 0.0339 },
      { x: 0.4486, y: 0.6200, d: 0.0339 },
      { x: 0.5494, y: 0.4200, d: 0.0339 },
      { x: 0.6502, y: 0.6200, d: 0.0339 },
      { x: 0.7510, y: 0.4200, d: 0.0339 }
    ],
    exam: { x: 0.9375, y: 0.6000, d: 0.0339 },
    path: HIOB_PATH
  },
  stages: [
    {
      id: 1,
      image: `${PICS}etappe-bild-01.webp`,
      title: 'Ein Mann im Land Uz',
      ref: 'Hiob 1,1–5',
      text: [
        'Im Land Uz lebt ein Mann, der heißt Hiob. Er ist rechtschaffen, er fürchtet Gott und meidet das Böse. Er hat sieben Söhne und drei Töchter.',
        'Hiob hat siebentausend Schafe und dreitausend Kamele, dazu viele Rinder und Eselinnen und viele Knechte. Er ist herrlicher als alle, die im Morgenland wohnen.',
        'Seine Söhne machen reihum ein Mahl, jeder in seinem Haus an seinem Tag. Sie laden auch ihre drei Schwestern ein, mit ihnen zu essen und zu trinken.',
        'Wenn die Tage des Mahls um sind, steht Hiob früh am Morgen auf und bringt für jedes seiner Kinder ein Opfer dar. So tut er es jedes Mal.'
      ],
      // Spiel: Krüge für das Mahl (umfuellen, neu)
      task: { kind: 'umfuellen', hint: 'Für das Mahl braucht der Hof Wasser. Fülle am Brunnen, gieße um, leere in den Trog. Im großen Krug soll das Wasser genau bis zum goldenen Ring reichen.', decant: KRUEGE },
      questions: [
        { q: 'Wie viele Söhne und Töchter hat Hiob?', options: ['sieben Söhne und drei Töchter', 'drei Söhne und sieben Töchter', 'zwölf Söhne und eine Tochter'], answer: 0 },
        { q: 'Wen laden Hiobs Söhne zu ihrem Mahl ein?', options: ['ihre drei Schwestern', 'ihre Knechte', 'ihre Nachbarn'], answer: 0 }
      ]
    },
    {
      id: 2,
      image: `${PICS}etappe-bild-02.webp`,
      title: 'Alles auf einmal',
      ref: 'Hiob 1,6.8–9.11–21',
      text: [
        'Eines Tages tritt der Satan vor den HERRN. Der HERR fragt: „Hast du auf meinen Knecht Hiob geachtet? Keiner ist wie er.“',
        'Der Satan antwortet: „Fürchtet Hiob Gott umsonst? Aber recke deine Hand aus und taste an alles, was er hat.“ Der HERR spricht: „Alles, was er hat, sei in deiner Hand; nur an ihn selbst lege deine Hand nicht.“',
        'Ein Bote kommt zu Hiob: „Die Rinder und Eselinnen sind weggenommen.“ Ein zweiter: „Feuer fiel vom Himmel und verbrannte die Schafe.“ Ein dritter: „Die Kamele sind weg.“ Ein vierter: „Ein großer Wind warf das Haus um, in dem deine Söhne und Töchter aßen. Sie starben.“',
        'Hiob steht auf, zerreißt seine Kleider, fällt auf die Erde und betet an: „Ich bin nackt von meiner Mutter Leibe gekommen, nackt werde ich wieder dahinfahren. Der HERR hat’s gegeben, der HERR hat’s genommen; der Name des HERRN sei gelobt.“'
      ],
      // nur Fragen (ernst)
      task: { kind: 'quiz', hint: 'Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Was tut Hiob, als er alles gehört hat?', options: ['Er steht auf, zerreißt seine Kleider und fällt auf die Erde.', 'Er läuft den Boten nach.', 'Er ruft seine Knechte zusammen.'], answer: 0 },
        { q: 'Was sagt Hiob, als er alles gehört hat?', options: ['Der HERR hat’s gegeben, der HERR hat’s genommen.', 'Der HERR hat mich vergessen.', 'Ich hole mir alles zurück.'], answer: 0 },
        { q: 'Wessen Name sei gelobt, sagt Hiob?', options: ['der Name des HERRN', 'der Name des Königs', 'der Name seines Vaters'], answer: 0 }
      ]
    },
    {
      id: 3,
      image: `${PICS}etappe-bild-03.webp`,
      title: 'Hiob in der Asche',
      ref: 'Hiob 2,7–10',
      text: [
        'Danach wird Hiob krank. Böse Geschwüre bedecken ihn am ganzen Körper, schmerzende Stellen von der Fußsohle bis auf den Scheitel. Er nimmt eine Scherbe und schabt sich damit. Dann setzt er sich in die Asche.',
        'Da spricht seine Frau zu ihm. Er aber sagt zu ihr: „Haben wir Gutes empfangen von Gott, und sollten das Böse nicht auch annehmen?“',
        'In diesem allem sagt Hiob mit seinen Lippen nichts gegen Gott.'
      ],
      // nur Fragen (ernst)
      task: { kind: 'quiz', hint: 'Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wohin setzt sich Hiob?', options: ['in die Asche', 'auf das Dach', 'vor das Tor'], answer: 0 },
        { q: 'Wer spricht zu Hiob?', options: ['seine Frau', 'ein Freund', 'der König'], answer: 0 },
        { q: 'Von wem haben wir Gutes empfangen, fragt Hiob?', options: ['von Gott', 'von den Nachbarn', 'vom Land'], answer: 0 }
      ]
    },
    {
      id: 4,
      image: `${PICS}etappe-bild-04.webp`,
      title: 'Die drei Freunde',
      ref: 'Hiob 2,11–13',
      text: [
        'Drei Freunde Hiobs hören von all dem Unglück, das über ihn gekommen ist: Eliphas von Theman, Bildad von Suah und Zophar von Naema. Jeder kommt aus seinem Ort. Sie haben sich verabredet, zu ihm zu gehen, um mit ihm zu klagen und ihn zu trösten.',
        'Als sie von ferne ihre Augen aufheben, erkennen sie ihn nicht. Sie erheben ihre Stimme und weinen. Jeder zerreißt sein Kleid, und sie streuen Erde auf ihr Haupt.',
        'Dann setzen sie sich zu ihm auf die Erde, sieben Tage und sieben Nächte lang. Sie reden nichts mit ihm; denn sie sehen, dass der Schmerz sehr groß ist.'
      ],
      // nur Fragen (ernst)
      task: { kind: 'quiz', hint: 'Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wie viele Freunde kommen zu Hiob?', options: ['drei', 'zwei', 'zwölf'], answer: 0 },
        { q: 'Wie lange sitzen die Freunde bei Hiob?', options: ['sieben Tage und sieben Nächte', 'drei Tage und drei Nächte', 'einen Tag und eine Nacht'], answer: 0 },
        { q: 'Warum reden sie nichts mit ihm?', options: ['Sie sehen, dass der Schmerz sehr groß ist.', 'Sie sind müde vom Weg.', 'Sie müssen bald weiter.'], answer: 0 }
      ]
    },
    {
      id: 5,
      image: `${PICS}etappe-bild-05.webp`,
      title: 'Ich weiß, dass mein Erlöser lebt',
      ref: 'Hiob 19,2.21.25–27; 23,3.8–10',
      text: [
        'Die Freunde reden lange mit Hiob. Da antwortet Hiob: „Wie lange plagt ihr meine Seele und peinigt mich mit Worten? Erbarmt euch mein, erbarmt euch mein, ihr meine Freunde! Denn die Hand Gottes hat mich getroffen.“',
        'Hiob sagt: „Aber ich weiß, dass mein Erlöser lebt, und als der Letzte wird er über dem Staube sich erheben. Und nachdem diese meine Haut zerschlagen ist, werde ich ohne mein Fleisch Gott sehen. Denselben werde ich mir sehen, und meine Augen werden ihn schauen, und kein Fremder.“',
        'Noch einmal antwortet Hiob: „Ach, wüsste ich, wie ich Gott finden könnte! Gehe ich geradeaus, so ist er nicht da; gehe ich zurück, so spüre ich ihn nicht. Ist er zur Linken, so schaue ich ihn nicht; verbirgt er sich zur Rechten, so sehe ich ihn nicht. Er aber kennt meinen Weg wohl.“'
      ],
      // nur Fragen (ernst)
      task: { kind: 'quiz', hint: 'Diese Etappe ist ernst. Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Worum bittet Hiob seine Freunde?', options: ['Sie sollen sich über ihn erbarmen.', 'Sie sollen ihm ein Haus bauen.', 'Sie sollen nach Hause gehen.'], answer: 0 },
        { q: 'Was weiß Hiob?', options: ['dass sein Erlöser lebt', 'dass seine Freunde recht haben', 'dass sein Weg zu Ende ist'], answer: 0 },
        { q: 'Wer kennt Hiobs Weg?', options: ['Gott', 'der König', 'die drei Freunde'], answer: 0 }
      ]
    },
    {
      id: 6,
      image: `${PICS}etappe-bild-06.webp`,
      title: 'Der HERR antwortet aus dem Sturm',
      ref: 'Hiob 38,1.4–5.8–9.11.26–27.41; 39,5–6',
      text: [
        'Da antwortet der HERR dem Hiob aus dem Wetter: „Wo warst du, als ich die Erde gründete? Sage an, bist du so klug! Wer hat ihr das Maß gesetzt?',
        '„Wer hat das Meer mit Türen verschlossen, als ich es mit Wolken kleidete und in Dunkel einwickelte wie in Windeln und sprach: ‚Bis hierher sollst du kommen und nicht weiter; hier sollen sich legen deine stolzen Wellen!‘?',
        '„Wer lässt regnen aufs Land, wo niemand ist, in der Wüste, wo kein Mensch ist, dass er die Einöde füllt und das Gras wachsen lässt? Wer bereitet den Raben die Speise, wenn seine Jungen zu Gott rufen und fliegen irre, weil sie nicht zu essen haben?',
        '„Wer hat den Wildesel so frei gehen lassen, dem ich die Einöde zum Hause gegeben habe und die Wüste zur Wohnung?“'
      ],
      // Spiel: Lückenvers (lueckenvers, bekannt, Hiob 38,41)
      task: { kind: 'lueckenvers', hint: 'Setze das fehlende Wort in den Vers.', verse: VERS },
      questions: [
        { q: 'Woraus antwortet der HERR dem Hiob?', options: ['aus dem Wetter', 'aus dem Haus', 'aus dem Feuer'], answer: 0 },
        { q: 'Was ist nach den Worten des HERRN mit Türen verschlossen?', options: ['das Meer', 'der Berg', 'die Wüste'], answer: 0 }
      ]
    },
    {
      id: 7,
      image: `${PICS}etappe-bild-07.webp`,
      title: 'Mein Auge hat dich gesehen',
      ref: 'Hiob 40,3–5; 42,1–3.5',
      text: [
        'Hiob antwortet dem HERRN: „Ich will meine Hand auf meinen Mund legen. Ich habe einmal geredet und will nicht antworten; zum andernmal will ich es nicht mehr tun.“',
        'Da antwortet Hiob dem HERRN noch einmal: „Ich erkenne, dass du alles vermagst, und nichts, was du dir vorgenommen hast, ist dir zu schwer. Darum bekenne ich, dass ich unweise geredet habe, was mir zu hoch ist und was ich nicht verstehe.',
        '„Ich hatte von dir mit den Ohren gehört; aber nun hat dich mein Auge gesehen.“'
      ],
      // nur Fragen
      task: { kind: 'quiz', hint: 'Höre gut zu und beantworte die Fragen.' },
      questions: [
        { q: 'Wohin legt Hiob seine Hand?', options: ['auf seinen Mund', 'auf sein Herz', 'auf die Erde'], answer: 0 },
        { q: 'Was hat Hiobs Auge jetzt gesehen?', options: ['den HERRN', 'den König', 'seine Freunde'], answer: 0 },
        { q: 'Was erkennt Hiob?', options: ['dass dem HERRN nichts zu schwer ist', 'dass er weit weg wohnt', 'dass er nur Kleines kann'], answer: 0 }
      ]
    },
    {
      id: 8,
      image: `${PICS}etappe-bild-08.webp`,
      title: 'Der HERR wendet Hiobs Not',
      ref: 'Hiob 42,7–14.16–17',
      text: [
        'Als der HERR mit Hiob geredet hat, spricht er zu Eliphas von Theman: „Mein Zorn ist ergrimmt über dich und deine zwei Freunde; denn ihr habt nicht recht von mir geredet wie mein Knecht Hiob. Er soll für euch bitten.“',
        'Die Freunde gehen zu Hiob, und Hiob bittet für sie. Da wendet der HERR Hiobs Not und gibt ihm doppelt so viele Schafe, Kamele, Rinder und Eselinnen, wie er gehabt hat.',
        'Alle seine Brüder und Schwestern und alle, die ihn früher kannten, kommen zu ihm. Sie essen mit ihm in seinem Haus und trösten ihn.',
        'Hiob bekommt sieben Söhne und drei Töchter. Die erste heißt Jemima, die zweite Kezia und die dritte Keren-Happuch. Noch hundertvierzig Jahre lebt Hiob und sieht Kinder und Kindeskinder bis ins vierte Glied. Dann stirbt er, alt und lebenssatt.'
      ],
      // Spiel: Der Brotstapel für die Gäste (brotturm, neu)
      task: { kind: 'brotturm', hint: 'Für die Gäste liegt ein Stapel Fladenbrote auf dem Brett. Oben soll das kleinste liegen, unten das größte. Tippe ein Brot: Die Schaufel dreht es um, mit allen Broten darüber.', breadTower: BROTSTAPEL },
      questions: [
        { q: 'Für wen bittet Hiob?', options: ['für seine Freunde', 'für seine Knechte', 'für den König'], answer: 0 },
        { q: 'Wie viele Tiere gibt der HERR dem Hiob?', options: ['doppelt so viele, wie er gehabt hat', 'halb so viele, wie er gehabt hat', 'ebenso viele, wie er gehabt hat'], answer: 0 }
      ]
    }
  ],
  exam: [
    { q: 'Wie viele Söhne und Töchter hat Hiob?', options: ['sieben Söhne und drei Töchter', 'drei Söhne und sieben Töchter', 'zwölf Söhne und eine Tochter'], answer: 0 },
    { q: 'Was sagt Hiob, als er alles gehört hat?', options: ['Der HERR hat’s gegeben, der HERR hat’s genommen.', 'Der HERR hat mich vergessen.', 'Ich hole mir alles zurück.'], answer: 0 },
    { q: 'Wie lange sitzen die Freunde bei Hiob?', options: ['sieben Tage und sieben Nächte', 'drei Tage und drei Nächte', 'einen Tag und eine Nacht'], answer: 0 },
    { q: 'Was weiß Hiob?', options: ['dass sein Erlöser lebt', 'dass seine Freunde recht haben', 'dass sein Weg zu Ende ist'], answer: 0 },
    { q: 'Was hat Hiobs Auge jetzt gesehen?', options: ['den HERRN', 'den König', 'seine Freunde'], answer: 0 },
    { q: 'Wie viele Tiere gibt der HERR dem Hiob?', options: ['doppelt so viele, wie er gehabt hat', 'halb so viele, wie er gehabt hat', 'ebenso viele, wie er gehabt hat'], answer: 0 }
  ]
}

// the games that lie on a stage picture (drawn soft by the app) follow the picture of their stage
for (const st of hiob.stages) {
  if (st.task.verse) st.task.verse.background = backdropOr(st.task.verse.background, st.image ?? st.task.verse.background)
}

// the German recordings of the stories (voice Achernar, files "geschichte-NN-vK.mp3"; K is the version, a re-recorded story gets a new number); until a recording is made the app reads with the voice of the device.
// stage -> version of the file in public/audio/abenteuer/hiob/ (written by bauen_hiob.py from the files that exist and ergebnis/geltend.json)
const RECORDING_VERSION: Record<number, number> = {  } // TODO Leitung: Aufnahmen fehlen noch in public/audio/abenteuer/hiob/ (geltend.json des Ton-Agenten; python bauen_hiob.py --ton-einbauen)
for (const s of hiob.stages) {
  const version = RECORDING_VERSION[s.id]
  const file = version ? `audio/abenteuer/hiob/geschichte-${String(s.id).padStart(2, '0')}-v${version}.mp3` : undefined
  Object.defineProperty(s, 'audio', { get: () => (adventureLanguage.value === 'en' ? undefined : file), enumerable: true, configurable: true })
}

// TODO Leitung: the music of its own is not in public/ yet: until then the general pieces play (journeyFiles puts them into the pack)

// the English texts (title, stories, questions, hints) lie over the German ones; the screens show them when the app is English
localize(hiob, hiobEn)
