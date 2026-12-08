/** The words of the family game "Puzzle" (read, not spoken: Lamby says nothing in this game, there are no recordings for it). */
import type { LambiLang } from '@/data/lambiTalk'

export type PuzzleSource = 'painted' | 'books' | 'cards'
export type PuzzleLevel = 'easy' | 'mid' | 'hard'

interface PuzzleWords {
  title: string
  sub: string
  hub: string
  hubSub: string
  free: string
  pieces: string
  levels: Record<PuzzleLevel, string>
  withLamby: string
  withLambyHint: string
  choose: string
  sources: Record<PuzzleSource, string>
  empty: Record<PuzzleSource, string>
  loading: string
  failed: string
  back: string
  showPicture: string
  hidePicture: string
  wheelLeft: string
  wheelRight: string
  hint: string
  hintTurn: string
  progress: string
  doneTitle: string
  doneWithLamby: string
  doneAlone: string
  again: string
  other: string
  pieceLabel: string
}

export const PUZZLE_UI: Record<LambiLang, PuzzleWords> = {
  de: {
    title: 'Puzzle',
    sub: 'Such dir ein Bild aus und setz es zusammen.',
    hub: 'Puzzle',
    hubSub: 'Deine Bilder als Puzzle',
    free: 'Frei',
    pieces: 'Wie viele Teile?',
    levels: { easy: '6 Teile', mid: '12 Teile', hard: '24 Teile' },
    withLamby: 'Lamby puzzelt mit',
    withLambyHint: 'Nach jedem Teil von dir legt Lamby auch eins.',
    choose: 'Welches Bild?',
    sources: { painted: 'Gemalt', books: 'Bücher', cards: 'Karten' },
    empty: {
      painted: 'Du hast noch kein Bild gemalt. Mal eins aus, dann kannst du es hier puzzeln.',
      books: 'Hier stehen die Bilder deiner Bücher. Im Moment ist keins da.',
      cards: 'Du hast noch keine Sammelkarte. Geh ein Abenteuer bis zum Ende, dann bekommst du eine.'
    },
    loading: 'Das Puzzle wird geschnitten …',
    failed: 'Das Bild lässt sich gerade nicht öffnen. Nimm ein anderes.',
    back: 'Zurück',
    showPicture: 'Bild zeigen',
    hidePicture: 'Bild verstecken',
    wheelLeft: 'Teile nach links drehen',
    wheelRight: 'Teile nach rechts drehen',
    hint: 'Zieh ein Teil nach unten auf seinen Platz.',
    hintTurn: 'Zieh ein Teil nach unten. Tippst du es an, dreht es sich.',
    progress: '{n} von {all}',
    doneTitle: 'Geschafft!',
    doneWithLamby: 'Du und Lamby habt das Puzzle zusammengesetzt.',
    doneAlone: 'Du hast das Puzzle zusammengesetzt.',
    again: 'Noch einmal',
    other: 'Anderes Bild',
    pieceLabel: 'Puzzleteil'
  },
  en: {
    title: 'Puzzle',
    sub: 'Pick a picture and put it together.',
    hub: 'Puzzle',
    hubSub: 'Your pictures as a puzzle',
    free: 'Free',
    pieces: 'How many pieces?',
    levels: { easy: '6 pieces', mid: '12 pieces', hard: '24 pieces' },
    withLamby: 'Lamby joins in',
    withLambyHint: 'After each of your pieces Lamby places one too.',
    choose: 'Which picture?',
    sources: { painted: 'Painted', books: 'Books', cards: 'Cards' },
    empty: {
      painted: 'You have not painted a picture yet. Color one and you can puzzle it here.',
      books: 'The pictures of your books go here. There is none right now.',
      cards: 'You have no card yet. Finish an adventure and you will get one.'
    },
    loading: 'Cutting the puzzle …',
    failed: 'This picture cannot be opened right now. Take another one.',
    back: 'Back',
    showPicture: 'Show picture',
    hidePicture: 'Hide picture',
    wheelLeft: 'Turn the pieces to the left',
    wheelRight: 'Turn the pieces to the right',
    hint: 'Drag a piece down to its place.',
    hintTurn: 'Drag a piece down. Tap it and it turns.',
    progress: '{n} of {all}',
    doneTitle: 'Well done!',
    doneWithLamby: 'You and Lamby put the puzzle together.',
    doneAlone: 'You put the puzzle together.',
    again: 'Once more',
    other: 'Another picture',
    pieceLabel: 'Puzzle piece'
  },
  es: {
    title: 'Puzle',
    sub: 'Elige una imagen y ármala.',
    hub: 'Puzle',
    hubSub: 'Tus imágenes como puzle',
    free: 'Gratis',
    pieces: '¿Cuántas piezas?',
    levels: { easy: '6 piezas', mid: '12 piezas', hard: '24 piezas' },
    withLamby: 'Lamby ayuda',
    withLambyHint: 'Después de cada pieza tuya, Lamby pone otra.',
    choose: '¿Qué imagen?',
    sources: { painted: 'Pintado', books: 'Libros', cards: 'Cartas' },
    empty: {
      painted: 'Aún no has pintado ningún dibujo. Pinta uno y podrás armarlo aquí.',
      books: 'Aquí están las imágenes de tus libros. Ahora no hay ninguna.',
      cards: 'Aún no tienes ninguna carta. Termina una aventura y recibirás una.'
    },
    loading: 'Cortando el puzle …',
    failed: 'Esta imagen no se puede abrir ahora. Elige otra.',
    back: 'Atrás',
    showPicture: 'Mostrar imagen',
    hidePicture: 'Ocultar imagen',
    wheelLeft: 'Girar las piezas a la izquierda',
    wheelRight: 'Girar las piezas a la derecha',
    hint: 'Arrastra una pieza hacia abajo a su sitio.',
    hintTurn: 'Arrastra una pieza hacia abajo. Si la tocas, gira.',
    progress: '{n} de {all}',
    doneTitle: '¡Lo lograste!',
    doneWithLamby: 'Tú y Lamby armaron el puzle.',
    doneAlone: 'Armaste el puzle.',
    again: 'Otra vez',
    other: 'Otra imagen',
    pieceLabel: 'Pieza del puzle'
  }
}

/** How many pieces a level has, and whether the pieces lie turned in the tray. */
export const PUZZLE_LEVELS: Record<PuzzleLevel, { count: number; turned: boolean }> = {
  easy: { count: 6, turned: false },
  mid: { count: 12, turned: true },
  hard: { count: 24, turned: true }
}
