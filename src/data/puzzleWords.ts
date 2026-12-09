/** The words of the family game "Puzzle" (read, not spoken: what Lamby says in this game are her recorded lines of the games, see data/lambiPlay). */
import type { LambiLang } from '@/data/lambiTalk'

export type PuzzleSource = 'painted' | 'adventures' | 'stories' | 'books' | 'mine' | 'cards'
export type PuzzleLevel = 'easy' | 'mid' | 'hard' | 'huge'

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
  allOf: Record<'adventures' | 'stories' | 'books' | 'mine', string>
  pictureBooks: string
  from5: string
  from9: string
  jesus: string
  sheets: string
  groupFailed: string
  askLamby: string
  hintLamby: string
  hintGroup: string
  ghostShort: string
  bigOn: string
  bigOff: string
  musicOn: string
  musicOff: string
  allShow: string
  allClose: string
}

export const PUZZLE_UI: Record<LambiLang, PuzzleWords> = {
  de: {
    title: 'Puzzle',
    sub: 'Such dir ein Bild aus und setz es zusammen.',
    hub: 'Puzzle',
    hubSub: 'Deine Bilder als Puzzle',
    free: 'Frei',
    pieces: 'Wie groß?',
    levels: { easy: 'Klein', mid: 'Mittel', hard: 'Groß', huge: 'Sehr groß' },
    withLamby: 'Lamby puzzelt mit',
    withLambyHint: 'Nach jedem Teil von dir legt Lamby von selbst eins.',
    choose: 'Welches Bild?',
    sources: { painted: 'Gemalt', adventures: 'Abenteuer', stories: 'Geschichten', books: 'Bücher', mine: 'Gekauft', cards: 'Karten' },
    empty: {
      painted: 'Du hast noch kein Bild gemalt. Mal eins aus, dann kannst du es hier puzzeln.',
      adventures: 'Hier stehen die Bilder der Abenteuer. Im Moment ist keins da.',
      stories: 'Hier stehen die Bilder der Geschichten. Dafür braucht es einmal Internet.',
      books: 'Hier stehen die freien Seiten der Bücher. Im Moment ist keine da.',
      mine: 'Hier stehen die Bücher, die ihr gekauft habt.',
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
    pieceLabel: 'Puzzleteil',
    allOf: { adventures: 'Alle Abenteuer', stories: 'Alle Reihen', books: 'Alle Bücher', mine: 'Alle Bücher' },
    pictureBooks: 'Bilderbücher',
    from5: 'Malbücher ab 5 Jahren',
    from9: 'Malbücher ab 9 Jahren',
    jesus: 'Jesus kennenlernen',
    sheets: 'Ausmalblätter',
    groupFailed: 'Die Bilder lassen sich gerade nicht öffnen.',
    askLamby: 'Lamby, such ein Teil',
    hintLamby: 'Tipp auf Lamby, dann sucht sie ein Teil.',
    hintGroup: 'Passende Teile halten zusammen. Halt ein Teil lange fest, dann löst es sich.',
    ghostShort: 'Bild',
    bigOn: 'Teile oben größer zeigen',
    bigOff: 'Teile oben kleiner zeigen',
    musicOn: 'Ruhige Musik einschalten',
    musicOff: 'Musik ausschalten',
    allShow: 'Alle Teile',
    allClose: 'Zuklappen'
  },
  en: {
    title: 'Puzzle',
    sub: 'Pick a picture and put it together.',
    hub: 'Puzzle',
    hubSub: 'Your pictures as a puzzle',
    free: 'Free',
    pieces: 'How big?',
    levels: { easy: 'Small', mid: 'Medium', hard: 'Large', huge: 'Very large' },
    withLamby: 'Lamby joins in',
    withLambyHint: 'After each of your pieces Lamby places one by herself.',
    choose: 'Which picture?',
    sources: { painted: 'Painted', adventures: 'Adventures', stories: 'Stories', books: 'Books', mine: 'Bought', cards: 'Cards' },
    empty: {
      painted: 'You have not painted a picture yet. Color one and you can puzzle it here.',
      adventures: 'The pictures of the adventures go here. There is none right now.',
      stories: 'The pictures of the stories go here. It needs the internet once.',
      books: 'The free pages of the books go here. There is none right now.',
      mine: 'The books you have bought go here.',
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
    pieceLabel: 'Puzzle piece',
    allOf: { adventures: 'All adventures', stories: 'All series', books: 'All books', mine: 'All books' },
    pictureBooks: 'Picture books',
    from5: 'Coloring books from age 5',
    from9: 'Coloring books from age 9',
    jesus: 'Meet Jesus',
    sheets: 'Coloring pages',
    groupFailed: 'These pictures cannot be opened right now.',
    askLamby: 'Lamby, find a piece',
    hintLamby: 'Tap Lamby and she finds a piece.',
    hintGroup: 'Pieces that fit hold together. Hold one for a long time and it comes off.',
    ghostShort: 'Picture',
    bigOn: 'Show the pieces at the top bigger',
    bigOff: 'Show the pieces at the top smaller',
    musicOn: 'Switch calm music on',
    musicOff: 'Switch the music off',
    allShow: 'All pieces',
    allClose: 'Close'
  },
  es: {
    title: 'Puzle',
    sub: 'Elige una imagen y ármala.',
    hub: 'Puzle',
    hubSub: 'Tus imágenes como puzle',
    free: 'Gratis',
    pieces: '¿De qué tamaño?',
    levels: { easy: 'Pequeño', mid: 'Mediano', hard: 'Grande', huge: 'Muy grande' },
    withLamby: 'Lamby ayuda',
    withLambyHint: 'Después de cada pieza tuya, Lamby pone otra sola.',
    choose: '¿Qué imagen?',
    sources: { painted: 'Pintado', adventures: 'Aventuras', stories: 'Historias', books: 'Libros', mine: 'Comprado', cards: 'Cartas' },
    empty: {
      painted: 'Aún no has pintado ningún dibujo. Pinta uno y podrás armarlo aquí.',
      adventures: 'Aquí están las imágenes de las aventuras. Ahora no hay ninguna.',
      stories: 'Aquí están las imágenes de las historias. Hace falta internet una vez.',
      books: 'Aquí están las páginas gratis de los libros. Ahora no hay ninguna.',
      mine: 'Aquí están los libros que han comprado.',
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
    pieceLabel: 'Pieza del puzle',
    allOf: { adventures: 'Todas las aventuras', stories: 'Todas las series', books: 'Todos los libros', mine: 'Todos los libros' },
    pictureBooks: 'Libros ilustrados',
    from5: 'Libros para colorear desde 5 años',
    from9: 'Libros para colorear desde 9 años',
    jesus: 'Conoce a Jesús',
    sheets: 'Dibujos para colorear',
    groupFailed: 'Estas imágenes no se pueden abrir ahora.',
    askLamby: 'Lamby, busca una pieza',
    hintLamby: 'Toca a Lamby y ella busca una pieza.',
    hintGroup: 'Las piezas que encajan se quedan juntas. Mantén una pulsada y se suelta.',
    ghostShort: 'Imagen',
    bigOn: 'Mostrar las piezas de arriba más grandes',
    bigOff: 'Mostrar las piezas de arriba más pequeñas',
    musicOn: 'Activar música tranquila',
    musicOff: 'Apagar la música',
    allShow: 'Todas las piezas',
    allClose: 'Cerrar'
  }
}

/** How many pieces a level has, and whether the pieces lie turned in the tray. */
export const PUZZLE_LEVELS: Record<PuzzleLevel, { count: number; turned: boolean }> = {
  easy: { count: 6, turned: false },
  mid: { count: 12, turned: true },
  hard: { count: 24, turned: true },
  huge: { count: 48, turned: true }
}
