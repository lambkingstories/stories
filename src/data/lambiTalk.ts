/**
 * What Lamby, the lamb that lives in the app, says: his introduction, his tips, the question "How are you?", the answers to what a child asks him
 * (a fixed list of topics found by key words, nothing is sent anywhere) and the places he takes a child to ("Come with me!").
 * Short, warm, a little funny; he never teaches, never scolds and says only what is true about the app. German, English, Spanish.
 */
import type { LambiNotice } from '@/use/useLambiNotice'

export type LambiLang = 'de' | 'en' | 'es'
type L3<T> = Record<LambiLang, T>

/**
 * The places Lamby can lead a child to (Anton 3.12.2026): he does not carry the child there. He sits down on the next button that has to be tapped,
 * frames it, and the child taps it itself; at the end the thing that was looked for is framed for a moment.
 */
export type TourId =
  | 'malen' | 'abenteuer' | 'lesen' | 'ich' | 'start' | 'spiele' | 'gutenacht' | 'sammlung' | 'familie' | 'jesus'
  | 'ausstellung' | 'meinebilder' | 'freimalen' | 'foto' | 'malbuch' | 'buchmalen' | 'buch' | 'auszeichnungen' | 'dankbuch' | 'sprache' | 'einstellungen' | 'stall' | 'statistik'

/** A button on the way: `find` are CSS selectors, tried in this order; `tab:<name>` is a button of the tab bar. */
export interface TourStep {
  find: string[]
  say: L3<string>
  /** Better words that wait for their recording (see `utils/lambiFresh`); until then `say` is said. */
  fresh?: L3<string>
}
/** What is framed at the end, on the screen of the place. */
export interface TourMark {
  find: string
  say: L3<string>
  /** Better words that wait for their recording; until then `say` is said. */
  fresh?: L3<string>
  /** A tap on it leads on to another way. */
  then?: TourId
  /** A tap on it opens the painting sheet: Lamby comes along and has ideas there. */
  paints?: boolean
}
export interface Tour {
  /** The name of the screen in the router. */
  route: string
  label: L3<string>
  /** What he says when they have arrived (when nothing is framed). */
  arrived: L3<string>
  steps: TourStep[]
  mark?: TourMark[]
  /** On arrival he asks which one: the titles of the cards of the screen are offered, and the chosen card is framed. */
  pick?: { cards: string; title: string; ask: L3<string> }
}

const tabStep = (tab: string, name: L3<string>): TourStep => ({
  find: [`tab:${tab}`],
  say: { de: `Tipp unten auf „${name.de}“.`, en: `Tap “${name.en}” below.`, es: `Toca «${name.es}» abajo.` }
})
const TAB = {
  start: tabStep('start', { de: 'Start', en: 'Start', es: 'Inicio' }),
  lesen: tabStep('lesen', { de: 'Lesen', en: 'Read', es: 'Leer' }),
  abenteuer: tabStep('abenteuer', { de: 'Abenteuer', en: 'Adventures', es: 'Aventuras' }),
  malen: tabStep('malen', { de: 'Malen', en: 'Paint', es: 'Pintar' }),
  // "Me" is not in the bar any more (Anton 8.12.2026): the picture of the child at the top right leads there (the line is the recorded one of that picture)
  ich: { find: ['tab:ich'], say: { de: 'Das bist du! Tipp auf dein Bild, dann kommst du zu „Ich“.', en: 'That is you! Tap your picture to get to “Me”.', es: '¡Ese eres tú! Toca tu imagen para ir a «Yo».' } } as TourStep
}
const press = (find: string[], de: string, en: string, es: string): TourStep => ({ find, say: { de, en, es } })
const mark = (find: string, de: string, en: string, es: string, more: Partial<TourMark> = {}): TourMark => ({ find, say: { de, en, es }, ...more })

// Since 6.12.2026 the games are the tab "Spielen" and the settings are behind the gear of "Me".
const HERE: L3<string> = { de: 'Hier ist es!', en: 'Here it is!', es: '¡Aquí está!' }
const MY_GAMES: TourStep = { find: ['tab:spielen'], say: { de: 'Tipp unten auf „Spielen“.', en: 'Tap “Play” below.', es: 'Toca «Jugar» abajo.' } }
const GEAR: TourStep = { find: ['[data-test="open-settings"]'], say: { de: 'Jetzt auf das Zahnrad.', en: 'Now tap the gear.', es: 'Ahora toca la rueda.' } }
const MY_REWARDS = press(['[data-guide="me-rewards"]'], 'Jetzt auf „Meine Errungenschaften“.', 'Now tap “My achievements”.', 'Ahora toca «Mis logros».')
const FIRST_PICTURE = mark('[data-test="first-go"]', 'Male zuerst ein Bild: Tipp hier.', 'Paint a picture first: tap here.', 'Primero pinta un dibujo: toca aquí.', { paints: true })

export const TOURS: Record<TourId, Tour> = {
  start: { route: 'app-main', label: { de: 'Zum Start', en: 'To the start', es: 'Al inicio' }, arrived: { de: 'Zurück am Start!', en: 'Back at the start!', es: '¡De vuelta en el inicio!' }, steps: [TAB.start] },
  malen: { route: 'app-coloring', label: { de: 'Zum Malen', en: 'To painting', es: 'A pintar' }, arrived: { de: 'Hier wird gemalt! Such dir ein Bild aus.', en: 'This is where we paint! Pick a picture.', es: '¡Aquí se pinta! Elige un dibujo.' }, steps: [TAB.malen] },
  abenteuer: { route: 'app-adventure', label: { de: 'Zu den Abenteuern', en: 'To the adventures', es: 'A las aventuras' }, arrived: { de: 'Hier beginnen die Abenteuer. Such dir eins aus!', en: 'Here the adventures begin. Choose one!', es: 'Aquí empiezan las aventuras. ¡Elige una!' }, steps: [TAB.abenteuer] },
  lesen: { route: 'app-read', label: { de: 'Zu den Geschichten', en: 'To the stories', es: 'A las historias' }, arrived: { de: 'Hier sind die Geschichten und Bücher.', en: 'Here are the stories and books.', es: 'Aquí están las historias y los libros.' }, steps: [TAB.lesen] },
  ich: { route: 'app-profile', label: { de: 'Zu „Ich“', en: 'To “Me”', es: 'A «Yo»' }, arrived: { de: 'Das ist deine Seite.', en: 'This is your page.', es: 'Esta es tu página.' }, steps: [TAB.ich] },
  ausstellung: {
    route: 'app-coloring',
    label: { de: 'Ein Bild ausstellen', en: 'Hang up a picture', es: 'Exponer un dibujo' },
    arrived: { de: 'Hier hängen deine Bilder.', en: 'Your pictures hang here.', es: 'Aquí cuelgan tus dibujos.' },
    steps: [TAB.malen],
    mark: [
      mark('[data-test="exhibition-add"]', 'Hier! Tipp drauf und such dein Bild aus.', 'Here! Tap it and choose your picture.', '¡Aquí! Toca y elige tu dibujo.'),
      mark('[data-test="exhibition"]', 'Das ist deine Ausstellung. Tipp ein Bild an, dann kannst du es abhängen.', 'This is your exhibition. Tap a picture to take it down.', 'Esta es tu exposición. Toca un dibujo para quitarlo.'),
      FIRST_PICTURE
    ]
  },
  meinebilder: {
    route: 'app-coloring',
    label: { de: 'Meine gemalten Bilder', en: 'My paintings', es: 'Mis dibujos' },
    arrived: { de: 'Hier sind deine Bilder.', en: 'Here are your pictures.', es: 'Aquí están tus dibujos.' },
    steps: [TAB.malen],
    mark: [mark('[data-test="recent-gallery"]', 'Hier sind sie. Wisch zur Seite, dann siehst du mehr.', 'Here they are. Swipe sideways to see more.', 'Aquí están. Desliza a un lado para ver más.'), FIRST_PICTURE]
  },
  freimalen: {
    route: 'app-coloring',
    label: { de: 'Frei malen', en: 'Paint freely', es: 'Pintar libre' },
    arrived: { de: 'Hier wird gemalt!', en: 'This is where we paint!', es: '¡Aquí se pinta!' },
    steps: [TAB.malen],
    mark: [mark('[data-test="new-sheet"]', 'Hier gibt es ein leeres Blatt. Tipp drauf!', 'Here is an empty sheet. Tap it!', 'Aquí hay una hoja en blanco. ¡Tócala!', { paints: true }), FIRST_PICTURE]
  },
  foto: {
    route: 'app-coloring',
    label: { de: 'Ein eigenes Bild laden', en: 'Open my own picture', es: 'Abrir mi propia imagen' },
    arrived: { de: 'Hier wird gemalt!', en: 'This is where we paint!', es: '¡Aquí se pinta!' },
    steps: [TAB.malen],
    mark: [mark('[data-test="own-image"]', 'Hier öffnest du ein Foto oder ein eigenes Bild.', 'Here you open a photo or a picture of your own.', 'Aquí abres una foto o una imagen tuya.', { paints: true })]
  },
  malbuch: {
    route: 'app-coloring-books',
    label: { de: 'Ein Malbuch aussuchen', en: 'Choose a coloring book', es: 'Elegir un libro para colorear' },
    arrived: { de: 'Hier sind die Malbücher.', en: 'Here are the coloring books.', es: 'Aquí están los libros para colorear.' },
    steps: [TAB.malen, press(['.ac-door', '.ac-allbooks', '.ac-onebook-go'], 'Jetzt hier zu den Malbüchern.', 'Now tap here for the coloring books.', 'Ahora toca aquí para ver los libros.')],
    pick: { cards: '.cb-page li[data-book-id]', title: '.cb-title', ask: { de: 'Welches Malbuch suchst du?', en: 'Which coloring book are you looking for?', es: '¿Qué libro buscas?' } }
  },
  buchmalen: {
    route: 'app-coloring',
    label: { de: 'Ein Buch ausmalen', en: 'Color in a book', es: 'Colorear un libro' },
    arrived: { de: 'Hier wird gemalt!', en: 'This is where we paint!', es: '¡Aquí se pinta!' },
    steps: [TAB.malen],
    mark: [
      mark('[data-test="shelf-paint"]', 'Tipp hier, dann malen wir in diesem Buch.', 'Tap here and we paint in this book.', 'Toca aquí y pintamos en este libro.', { paints: true }),
      mark('.ac-door', 'Hier suchen wir uns zuerst ein Buch aus.', 'Let us choose a book first.', 'Primero elegimos un libro.', { then: 'malbuch' })
    ]
  },
  buch: {
    route: 'app-library',
    label: { de: 'Ein Buch finden', en: 'Find a book', es: 'Buscar un libro' },
    arrived: { de: 'Hier sind die Bücher.', en: 'Here are the books.', es: 'Aquí están los libros.' },
    steps: [TAB.lesen, press(['.read-hub [data-test="library-open"]'], 'Jetzt auf meine Bibliothek.', 'Now tap my library.', 'Ahora toca mi biblioteca.'), press(['.read-hub [data-test="library-discover"]'], 'Jetzt auf „Neue Bücher entdecken“.', 'Now tap “Discover new books”.', 'Ahora toca «Descubrir libros nuevos».')],
    pick: { cards: '.library-page li[data-book-id]', title: '.lb-title', ask: { de: 'Welches Buch suchst du?', en: 'Which book are you looking for?', es: '¿Qué libro buscas?' } }
  },
  gutenacht: {
    route: 'app-goodnight',
    label: { de: 'Gute-Nacht-Geschichte', en: 'Good-night story', es: 'Cuento de buenas noches' },
    arrived: { de: 'Mach es dir bequem. Gute Nacht!', en: 'Make yourself comfortable. Good night!', es: 'Ponte cómodo. ¡Buenas noches!' },
    steps: [TAB.lesen, press(['.read-hub .door.is-goodnight'], 'Jetzt hier zur Gute-Nacht-Geschichte.', 'Now tap here for the good-night story.', 'Ahora toca aquí para el cuento.')]
  },
  spiele: { route: 'app-gameroom', label: { de: 'Spielen', en: 'Play', es: 'Jugar' }, arrived: { de: 'Das ist die Seite „Spielen“. Hier warten deine Spiele.', en: 'This is the “Play” page. Your games are waiting here.', es: 'Esta es la página «Jugar». Aquí te esperan tus juegos.' }, steps: [MY_GAMES] },
  familie: {
    route: 'app-family',
    label: { de: 'Familienspiele', en: 'Family games', es: 'Juegos en familia' },
    arrived: { de: 'Hier könnt ihr zusammen spielen.', en: 'Here you can play together.', es: 'Aquí podéis jugar juntos.' },
    steps: [MY_GAMES, press(['[data-room="family"]'], 'Jetzt auf die Familienspiele.', 'Now tap the family games.', 'Ahora toca los juegos en familia.')]
  },
  sammlung: { route: 'app-collection', label: { de: 'Meine Belohnungen', en: 'My rewards', es: 'Mis premios' }, arrived: { de: 'Hier liegen deine Belohnungen.', en: 'Here are your rewards.', es: 'Aquí están tus premios.' }, steps: [TAB.ich, MY_REWARDS] },
  auszeichnungen: {
    route: 'app-collection',
    label: { de: 'Meine Auszeichnungen', en: 'My awards', es: 'Mis medallas' },
    arrived: { de: 'Hier sind deine Auszeichnungen.', en: 'Here are your awards.', es: 'Aquí están tus medallas.' },
    steps: [TAB.ich, MY_REWARDS],
    mark: [mark('[data-guide="co-awards"]', 'Tipp hier auf die Auszeichnungen.', 'Tap the awards here.', 'Toca aquí las medallas.')]
  },
  dankbuch: {
    route: 'app-journal',
    label: { de: 'Mein Dankbuch', en: 'My thank-you book', es: 'Mi libro de gratitud' },
    arrived: { de: 'Das ist dein Dankbuch.', en: 'This is your thank-you book.', es: 'Este es tu libro de gratitud.' },
    steps: [TAB.ich, press(['[data-guide="me-journal"]'], 'Jetzt auf dein Dankbuch.', 'Now tap your thank-you book.', 'Ahora toca tu libro de gratitud.')]
  },
  jesus: {
    route: 'app-jesus',
    label: { de: 'Wer ist Jesus?', en: 'Who is Jesus?', es: '¿Quién es Jesús?' },
    arrived: { de: 'Hier erfährst du, wer Jesus ist.', en: 'Here you find out who Jesus is.', es: 'Aquí descubres quién es Jesús.' },
    steps: [TAB.abenteuer, press(['.jesus-row'], 'Jetzt hier auf „Wer ist Jesus?“.', 'Now tap “Who is Jesus?” here.', 'Ahora toca «¿Quién es Jesús?».')]
  },
  sprache: {
    route: 'app-settings',
    label: { de: 'Sprache ändern', en: 'Change the language', es: 'Cambiar el idioma' },
    arrived: { de: 'Hier änderst du die Sprache.', en: 'You change the language here.', es: 'Aquí cambias el idioma.' },
    steps: [TAB.ich, GEAR],
    mark: [mark('[data-guide="me-language"]', 'Hier änderst du die Sprache.', 'You change the language here.', 'Aquí cambias el idioma.')]
  },
  einstellungen: {
    route: 'app-settings',
    label: { de: 'Einstellungen', en: 'Settings', es: 'Ajustes' },
    arrived: HERE,
    steps: [TAB.ich, GEAR],
    mark: [{ find: '.settings-card', say: { de: 'Das sind die Einstellungen.', en: 'These are the settings.', es: 'Estos son los ajustes.' } }]
  },
  stall: {
    route: 'app-gameroom',
    label: { de: 'Lambys Stall', en: 'Lamby’s stall', es: 'El establo de Lamby' },
    arrived: HERE,
    steps: [MY_GAMES],
    mark: [{ find: '[data-guide="games-stall"]', say: { de: 'Das ist mein Stall.', en: 'This is my stall.', es: 'Este es mi establo.' } }]
  },
  statistik: {
    route: 'app-gameroom',
    label: { de: 'Wer hat gewonnen?', en: 'Who has won?', es: '¿Quién ha ganado?' },
    arrived: HERE,
    steps: [MY_GAMES],
    mark: [{ find: '[data-guide="games-wins"]', say: { de: 'Hier steht, wer wie oft gewonnen hat.', en: 'Here you see who has won how often.', es: 'Aquí ves quién ha ganado cuántas veces.' } }]
  }
}

/** All the places he leads to (every one is offered by a question or by something to do together, see `lambiHelp.ts`). */
export const SHOW_LIST: TourId[] = [
  'freimalen', 'malbuch', 'foto', 'meinebilder', 'ausstellung', 'buch', 'gutenacht', 'jesus', 'spiele', 'familie', 'sammlung', 'auszeichnungen', 'dankbuch', 'sprache'
]

export interface Faq {
  id: string
  /** Pieces of words (in lower case, without accents): the topic is found when one of them stands in the question. */
  keys: L3<string[]>
  answer: L3<string>
  /** "Come with me" offers to go there. */
  tour?: TourId
}

export const FAQ: Faq[] = [
  {
    id: 'who',
    keys: { de: ['wer bist', 'dein name', 'wie heisst', 'lambi', 'lamby', 'lamm'], en: ['who are you', 'your name', 'lambi', 'lamby', 'lamb'], es: ['quien eres', 'tu nombre', 'como te llamas', 'lambi', 'cordero'] },
    answer: { de: 'Ich bin Lamby, das Lamm in dieser App. Ich wohne hier und laufe gern herum.', en: 'I am Lamby, the lamb in this app. I live here and I like to walk around.', es: 'Soy Lamby, el corderito de esta app. Vivo aquí en la app y me gusta pasear.' }
  },
  {
    id: 'paint',
    keys: { de: ['mal', 'farbe', 'stift', 'bunt', 'bild'], en: ['paint', 'color', 'colour', 'draw', 'pencil', 'picture'], es: ['pint', 'color', 'dibuj', 'lapiz'] },
    answer: { de: 'Beim Malen findest du Bilder zum Ausmalen. Du kannst auch ganze Malbücher anmalen.', en: 'In Painting you find pictures to color in. You can also paint whole coloring books.', es: 'En Pintar encuentras dibujos para colorear. También puedes pintar libros enteros.' },
    tour: 'malen'
  },
  {
    id: 'adventure',
    keys: { de: ['abenteuer', 'reise', 'etappe', 'wandern'], en: ['adventure', 'journey', 'stage', 'trip'], es: ['aventura', 'viaje', 'etapa'] },
    answer: { de: 'In den Abenteuern wanderst du durch Geschichten aus der Bibel: Du hörst oder liest ein Stück, spielst ein Spiel und beantwortest Fragen.', en: 'In the adventures you walk through stories from the Bible: you hear or read a part, play a game and answer questions.', es: 'En las aventuras recorres historias de la Biblia: escuchas o lees un trozo, juegas un juego y respondes preguntas.' },
    tour: 'abenteuer'
  },
  {
    id: 'stars',
    keys: { de: ['stern', 'belohn', 'pokal', 'medaille', 'sammel', 'preis'], en: ['star', 'reward', 'cup', 'medal', 'collect', 'prize'], es: ['estrella', 'premio', 'copa', 'medalla', 'colecc'] },
    answer: { de: 'Für Spiele und richtige Antworten bekommst du Sterne. Daraus werden Belohnungen: Medaillen, Pokale und Sammelkarten.', en: 'You get stars for games and right answers. They turn into rewards: medals, cups and collector cards.', es: 'Por los juegos y las respuestas correctas ganas estrellas. Con ellas ganas premios: medallas, copas y cartas de colección.' },
    tour: 'sammlung'
  },
  {
    id: 'read',
    keys: { de: ['les', 'geschicht', 'buch', 'buecher', 'hoer', 'vorles', 'anhoer'], en: ['read', 'stories', 'story', 'book', 'listen'], es: ['lee', 'leer', 'histori', 'libro', 'escuch', 'cuento'] },
    answer: { de: 'Unter Lesen findest du Geschichten und Bücher zum Lesen und Anhören.', en: 'Under Reading you find stories and books to read and to listen to.', es: 'En Leer encuentras historias y libros para leer y para escuchar.' },
    tour: 'lesen'
  },
  {
    id: 'games',
    keys: { de: ['spiel', 'zocken'], en: ['game', 'play'], es: ['juego', 'jugar'] },
    answer: { de: 'Deine Spiele sind unten auf „Spielen“. Dort sind auch die Spiele aus den Abenteuern, wenn du sie geschafft hast.', en: 'Your games are under “Play” below. The games from the adventures are there, too, once you have won them.', es: 'Tus juegos están abajo en «Jugar». Allí están también los juegos de las aventuras, cuando los has superado.' },
    tour: 'spiele'
  },
  {
    id: 'night',
    keys: { de: ['gute nacht', 'schlaf', 'einschlaf', 'muede', 'bett', 'nacht'], en: ['good night', 'sleep', 'tired', 'bed', 'night'], es: ['buenas noches', 'dormir', 'sueno', 'cansad', 'cama', 'noche'] },
    answer: { de: 'Zum Einschlafen gibt es die Gute-Nacht-Geschichte. Ich bin auch schon müde.', en: 'For falling asleep there is the good-night story. I am a little sleepy myself.', es: 'Para dormirte hay el cuento de buenas noches. Yo también tengo sueño.' },
    tour: 'gutenacht'
  },
  {
    id: 'family',
    keys: { de: ['famil', 'zusammen', 'team', 'quiz'], en: ['family', 'together', 'team', 'quiz'], es: ['famil', 'juntos', 'equipo', 'quiz'] },
    answer: { de: 'Mit der Familie könnt ihr zusammen spielen, zum Beispiel Quiz, Puzzle und Paare finden.', en: 'With your family you can play together, for example the quiz, the puzzle and Find the Pairs.', es: 'En familia podéis jugar juntos, por ejemplo el quiz, el puzle y las parejas.' },
    tour: 'familie'
  },
  {
    id: 'jesus',
    keys: { de: ['jesus'], en: ['jesus'], es: ['jesus'] },
    answer: { de: 'Wer Jesus ist, erzählt dir ein eigener Bereich in der App.', en: 'A part of the app of its own tells you who Jesus is.', es: 'Una parte de la app te cuenta quién es Jesús.' },
    tour: 'jesus'
  },
  {
    id: 'language',
    keys: { de: ['sprache', 'englisch', 'deutsch', 'spanisch'], en: ['language', 'english', 'german', 'spanish'], es: ['idioma', 'ingles', 'aleman', 'espanol', 'lengua'] },
    // (Spanish is not offered at the moment, see `SPANISH_ENABLED`: so he names German and English only; Anton, 2.12.2026)
    answer: { de: 'Tipp oben rechts auf dein Bild und dann auf das Zahnrad. Dort änderst du die Sprache: Deutsch oder Englisch.', en: 'Tap your picture at the top right and then the gear. There you change the language: German or English.', es: 'Toca tu imagen arriba a la derecha y luego la rueda. Allí cambias el idioma: alemán o inglés.' },
    tour: 'ich'
  },
  {
    id: 'parents',
    keys: { de: ['eltern', 'kauf', 'plus', 'bezahl', 'abo', 'geld', 'preis'], en: ['parent', 'buy', 'plus', 'pay', 'subscription', 'money', 'price'], es: ['padres', 'compr', 'plus', 'pag', 'suscrip', 'dinero', 'precio'] },
    answer: { de: 'Das ist etwas für Mama und Papa. Sie finden alles beim Knopf „Eltern“.', en: 'That is something for mum and dad. They find everything under the “Parents” button.', es: 'Eso es cosa de mamá y papá. Lo encuentran en el botón «Padres».' }
  },
  {
    id: 'thanks',
    keys: { de: ['danke', 'lieb', 'toll', 'super'], en: ['thank', 'love', 'great', 'nice'], es: ['gracias', 'quiero', 'genial', 'bien'] },
    answer: { de: 'Gern geschehen, {name}! Du bist auch toll.', en: 'You are welcome, {name}! You are great, too.', es: '¡De nada, {name}! Tú también eres genial.' }
  },
  {
    id: 'hello',
    keys: { de: ['hallo', 'hi ', 'guten tag', 'servus'], en: ['hello', 'hi ', 'hey'], es: ['hola', 'buenos dias'] },
    answer: { de: 'Hallo, {name}! Schön, dass du da bist.', en: 'Hello, {name}! Nice to see you.', es: '¡Hola, {name}! Qué bien que estés aquí.' }
  },
  {
    id: 'help',
    keys: { de: ['hilfe', 'was kann', 'wo ist', 'wo finde', 'wie geht'], en: ['help', 'what can', 'where is', 'where do', 'how do'], es: ['ayuda', 'que puedes', 'donde', 'como'] },
    answer: { de: 'Frag mich zum Beispiel: „Wo kann ich malen?“ oder „Wie bekomme ich Sterne?“. Oder tipp auf einen Knopf unten.', en: 'Ask me, for example: “Where can I paint?” or “How do I get stars?”. Or tap a button below.', es: 'Pregúntame, por ejemplo: «¿Dónde puedo pintar?» o «¿Cómo gano estrellas?». O toca un botón de abajo.' }
  }
]

export const FAQ_FALLBACK: L3<string> = {
  de: 'Das weiß ich leider nicht. Frag Mama oder Papa, oder probier eine der Fragen unten.',
  en: 'I do not know that, I am afraid. Ask mum or dad, or try one of the questions below.',
  es: 'Eso no lo sé, lo siento. Pregunta a mamá o papá, o prueba una de las preguntas de abajo.'
}

/** Questions a child can tap instead of typing (the text is also what is "typed"). */
export const SUGGESTIONS: L3<string[]> = {
  de: ['Wie bekomme ich Sterne?', 'Was ist ein Abenteuer?', 'Wer bist du?'],
  en: ['How do I get stars?', 'What is an adventure?', 'Who are you?'],
  es: ['¿Cómo gano estrellas?', '¿Qué es una aventura?', '¿Quién eres?']
}

/** His introduction on the first day (three bubbles one after the other). */
export const INTRO: L3<string[]> = {
  de: ['Hallo, {name}! Ich bin Lamby.', 'Ich wohne in dieser App. Ich laufe herum, und manchmal musst du mich suchen.', 'Tipp mich an: Ich erkläre dir die Seite, und wir können zusammen spielen.', 'Wenn du mich hören willst, tipp auf „Ton an“.'],
  en: ['Hello, {name}! I am Lamby.', 'I live in this app. I walk around, and sometimes you have to look for me.', 'Tap me: I explain the page to you, and we can play together.', 'If you want to hear me, tap “Sound on”.'],
  es: ['¡Hola, {name}! Soy Lamby.', 'Vivo en esta app. Paseo por ahí, y a veces tienes que buscarme.', 'Tócame: te explico la página y podemos jugar juntos.', 'Si quieres oírme, toca «Con sonido».']
}

/** Tips, by the screen he is on (the screen's name in the router, or `any`). Short; a tip is told again only after the others. */
/** What she says when she has noticed something (Anton 10.12.2026, see `use/useLambiNotice`). */
export const NOTICES: Record<LambiNotice, L3<string[]>> = {
  journey: { de: ['Du hast ein ganzes Abenteuer geschafft, {name}!', 'Ein Abenteuer ganz bis zum Ende. Das war was!'], en: ['You have finished a whole adventure, {name}!', 'A whole adventure, right to the end. Well done!'], es: ['¡Has terminado una aventura entera, {name}!', 'Una aventura hasta el final. ¡Qué bien!'] },
  stage: { de: ['Geschafft! Wieder ein Stück weiter.', 'Das war eine gute Etappe, {name}.', 'Schon wieder ein Schritt auf deinem Weg.'], en: ['Done! One more step on your way.', 'That was a good stop, {name}.', 'Another step along the road.'], es: ['¡Hecho! Un paso más.', 'Ha sido una buena etapa, {name}.', 'Otro paso en tu camino.'] },
  story: { de: ['Die Geschichte mochte ich. Und du?', 'Bis zum Ende gelesen. Welche Stelle war am schönsten?', 'Das war eine schöne Geschichte, {name}.'], en: ['I liked that story. Did you?', 'Right to the end. Which part did you like best?', 'That was a lovely story, {name}.'], es: ['Me ha gustado el cuento. ¿Y a ti?', 'Hasta el final. ¿Qué parte te gustó más?', 'Ha sido un cuento bonito, {name}.'] },
  puzzle: { de: ['Das Puzzle ist ganz. Schau mal, wie schön!', 'Alle Teile an ihrem Platz. Gut gemacht!'], en: ['The puzzle is whole. Look how lovely!', 'Every piece in its place. Well done!'], es: ['El puzle está entero. ¡Mira qué bonito!', 'Cada pieza en su sitio. ¡Muy bien!'] },
  painted: { de: ['Du hast gemalt. Die Farben mag ich.', 'Schön, was du da gemalt hast.', 'Dein Bild ist gespeichert. Du kannst später weitermalen.'], en: ['You have been painting. I like the colours.', 'What you painted is lovely.', 'Your picture is saved. You can go on later.'], es: ['Has estado pintando. Me gustan los colores.', 'Qué bonito lo que has pintado.', 'Tu dibujo está guardado. Puedes seguir luego.'] },
  back: { de: ['Schön, dass du wieder da bist, {name}.', 'Da bist du ja! Was machen wir heute?'], en: ['It is nice to have you back, {name}.', 'There you are! What shall we do today?'], es: ['Qué bien que hayas vuelto, {name}.', '¡Ya estás aquí! ¿Qué hacemos hoy?'] },
  game: { de: ['Gut gespielt!', 'Das hat Spaß gemacht, oder?', 'So eine Runde mag ich.'], en: ['Well played!', 'That was fun, wasn’t it?', 'I like a game like that.'], es: ['¡Bien jugado!', 'Ha sido divertido, ¿verdad?', 'Me gustan estas partidas.'] }
}

export const TIPS: Record<string, L3<string[]>> = {
  any: {
    de: ['Du kannst mich etwas fragen. Tipp mich einfach an.', 'Hast du schon einen Stern gesammelt, {name}?', 'Ich kann einen Purzelbaum. Tipp mich an!', 'Ich zeige dir gern, wo etwas ist.', 'Ich schaue mich gern um. Du auch?', 'Gott hat dich lieb, {name}.', 'Erzähl doch jemandem, was du heute entdeckt hast.', 'Draußen gibt es auch viel zu entdecken.', 'Eine kleine Pause tut auch gut.', 'Welche Geschichte aus der Bibel magst du am liebsten?'],
    en: ['You can ask me something. Just tap me.', 'Have you collected a star yet, {name}?', 'I can do a somersault. Tap me!', 'I am happy to show you where things are.', 'I like looking around. Do you?', 'God loves you, {name}.', 'Why not tell somebody what you found today?', 'There is a lot to discover outside, too.', 'A little break does you good.', 'Which Bible story do you like best?'],
    es: ['Puedes preguntarme algo. Solo tócame.', '¿Ya has ganado una estrella, {name}?', 'Sé dar volteretas. ¡Tócame!', 'Me encanta enseñarte dónde está cada cosa.', 'Me gusta mirar por aquí. ¿Y a ti?', 'Dios te ama, {name}.', 'Cuéntale a alguien lo que has descubierto hoy.', 'Fuera también hay mucho que descubrir.', 'Un pequeño descanso viene bien.', '¿Qué historia de la Biblia te gusta más?']
  },
  'app-main': {
    de: ['Tipp auf eine Kachel. Dort geht es los.', 'Unten findest du Start, Lesen, Abenteuer, Malen und Spielen.'],
    en: ['Tap a tile. That is where it starts.', 'Below you find Start, Reading, Adventures, Painting and Play.'],
    es: ['Toca un mosaico. Ahí empieza todo.', 'Abajo encuentras Inicio, Leer, Aventuras, Pintar y Jugar.']
  },
  'app-adventure': {
    de: ['Jedes Abenteuer erzählt eine Geschichte aus der Bibel.', 'Du kannst ein Abenteuer jederzeit unterbrechen und später weitermachen.'],
    en: ['Every adventure tells a story from the Bible.', 'You can stop an adventure at any time and go on later.'],
    es: ['Cada aventura cuenta una historia de la Biblia.', 'Puedes parar una aventura en cualquier momento y seguir más tarde.']
  },
  'app-coloring': {
    de: ['Such dir ein Bild aus und mal los.', 'Was du gemalt hast, bleibt gespeichert.'],
    en: ['Pick a picture and start painting.', 'What you have painted stays saved.'],
    es: ['Elige un dibujo y empieza a pintar.', 'Lo que pintas se queda guardado.']
  },
  'app-read': {
    de: ['Hier gibt es Geschichten zum Lesen und Anhören.'],
    en: ['Here are stories to read and to listen to.'],
    es: ['Aquí hay historias para leer y escuchar.']
  },
  'app-gameroom': {
    de: ['Quiz und Puzzle stehen ganz oben.', 'Tipp mich an, dann puzzeln wir zusammen.', 'Meine Möhre liegt unten in meinem Stall.'],
    en: ['The quiz and the puzzle are at the very top.', 'Tap me and we puzzle together.', 'My carrot is at the bottom, in my stall.'],
    es: ['El quiz y el puzle están arriba del todo.', 'Tócame y hacemos el puzle juntos.', 'Mi zanahoria está abajo, en mi establo.']
  },
  'app-profile': {
    de: ['Hier kannst du die Sprache ändern.', 'Hier findest du auch deine Sachen.'],
    en: ['You can change the language here.', 'You find your things here, too.'],
    es: ['Aquí puedes cambiar el idioma.', 'Aquí también encuentras tus cosas.']
  }
}

/** "How are you?" with four answers and what he says to each. A sad answer gets a warm word and an offer, never a lecture. */
export type MoodId = 'super' | 'good' | 'tired' | 'sad'
export const MOOD_ASK: L3<string> = { de: 'Wie geht es dir heute, {name}?', en: 'How are you today, {name}?', es: '¿Cómo estás hoy, {name}?' }
export const MOODS: { id: MoodId; icon: string; label: L3<string>; reply: L3<string>; tour?: TourId }[] = [
  { id: 'super', icon: '🤩', label: { de: 'Super', en: 'Great', es: 'Genial' }, reply: { de: 'Juhu! Das freut mich riesig.', en: 'Yippee! That makes me so happy.', es: '¡Yupi! Me alegro muchísimo.' } },
  { id: 'good', icon: '🙂', label: { de: 'Gut', en: 'Good', es: 'Bien' }, reply: { de: 'Schön! Mir geht es auch gut.', en: 'Lovely! I am fine, too.', es: '¡Qué bien! Yo también estoy bien.' } },
  { id: 'tired', icon: '😴', label: { de: 'Müde', en: 'Tired', es: 'Cansado' }, reply: { de: 'Dann ruh dich aus. Die Gute-Nacht-Geschichte wartet.', en: 'Then have a rest. The good-night story is waiting.', es: 'Entonces descansa. El cuento de buenas noches te espera.' }, tour: 'gutenacht' },
  { id: 'sad', icon: '😢', label: { de: 'Traurig', en: 'Sad', es: 'Triste' }, reply: { de: 'Das tut mir leid. Ich bleibe bei dir. Magst du eine Geschichte hören?', en: 'I am sorry. I will stay with you. Would you like to hear a story?', es: 'Lo siento. Me quedo contigo. ¿Quieres escuchar una historia?' }, tour: 'lesen' }
]

/** Reactions: when she is petted, does a trick, plays, wakes up or is found. */
export const REACT: Record<string, L3<string[]>> = {
  // her tricks (Anton 5.12.2026: play with her)
  trick_salto: { de: ['Pass auf: Purzelbaum!'], en: ['Watch this: a somersault!'], es: ['¡Mira: una voltereta!'] },
  trick_dreh: { de: ['Schau, ich drehe mich!'], en: ['Look, I am turning round and round!'], es: ['¡Mira cómo doy vueltas!'] },
  trick_sprung: { de: ['Jetzt springe ich ganz hoch!'], en: ['Now I will jump really high!'], es: ['¡Ahora salto muy alto!'] },
  trick_tanz: { de: ['Ich tanze für dich!'], en: ['I will dance for you!'], es: ['¡Bailo para ti!'] },
  trickDone: { de: ['Na, wie war das?', 'Geschafft! Hast du es gesehen?'], en: ['Well, how was that?', 'Done! Did you see it?'], es: ['¿Qué tal ha estado?', '¡Hecho! ¿Lo has visto?'] },
  back: { de: ['Da bin ich wieder!', 'Ich bin noch da, {name}.'], en: ['Here I am again!', 'I am still here, {name}.'], es: ['¡Aquí estoy otra vez!', 'Sigo aquí, {name}.'] },
  stay: { de: ['Gut, ich gehe in meinen Stall.'], en: ['All right, I will go to my stall.'], es: ['Vale, me voy a mi establo.'] },
  roam: { de: ['Juhu, ich darf wieder herumlaufen!'], en: ['Yippee, I can walk around again!'], es: ['¡Yupi, puedo pasear otra vez!'] },
  pet: { de: ['Hihi, das tut gut, {name}!', 'Mäh! Weiter so.', 'Das kitzelt ein bisschen.'], en: ['Hehe, that feels good, {name}!', 'Baa! Keep going.', 'That tickles a little.'], es: ['¡Jeje, qué gusto, {name}!', '¡Bee! Sigue así.', 'Me hace un poco de cosquillas.'] },
  found: { de: ['Du hast mich gefunden!', 'Hier bin ich!', 'Hallo, {name}!'], en: ['You found me!', 'Here I am!', 'Hello, {name}!'], es: ['¡Me has encontrado!', '¡Aquí estoy!', '¡Hola, {name}!'] },
  come: { de: ['Komm mit, ich zeige es dir!', 'Folge mir!'], en: ['Come with me, I will show you!', 'Follow me!'], es: ['¡Ven conmigo, te lo enseño!', '¡Sígueme!'] },
  // a bleat with a word, when she is tapped (Anton 5.12.2026: one recording of Leda, the cut-out bleat sounded like another voice)
  baa: { de: ['Mäh! Hallo!', 'Mäh! Da bin ich.'], en: ['Baa! Hello!', 'Baa! Here I am.'], es: ['¡Bee! ¡Hola!', '¡Bee! Aquí estoy.'] },
  arrive: { de: ['Da bin ich!', 'Hallo! Ich bin jetzt auch hier.'], en: ['Here I am!', 'Hello! I am here now, too.'], es: ['¡Aquí estoy!', '¡Hola! Ahora estoy aquí también.'] },
  tagStart: { de: ['Fang mich, wenn du kannst! Dreimal musst du mich fangen.'], en: ['Catch me if you can! You have to catch me three times.'], es: ['¡Atrápame si puedes! Tienes que atraparme tres veces.'] },
  tagLeft: { de: ['Noch {n}x!', 'Noch {n}x fangen!'], en: ['{n} more to go!', 'Catch me {n} more times!'], es: ['¡Faltan {n}!', '¡{n} veces más!'] },
  tagAgain: { de: ['Weiter geht’s! Noch {n}x fangen.'], en: ['Here we go again! {n} more catches.'], es: ['¡Seguimos! Faltan {n}.'] },
  grab: { de: ['Huch, wohin geht’s?', 'Hoppla!'], en: ['Whoa, where are we going?', 'Whoops!'], es: ['¡Huy, a dónde vamos!', '¡Hop!'] },
  drop: { de: ['Hier ist es auch schön.', 'Danke, hier bleibe ich ein bisschen.', 'So, da bin ich.'], en: ['It is nice here, too.', 'Thanks, I will stay here a little while.', 'There I am.'], es: ['Aquí también se está bien.', 'Gracias, me quedo un ratito.', 'Ya estoy aquí.'] },
  hideOnPage: { de: ['Ich bin auf der Seite „{page}“.', 'Schau mal bei „{page}“ nach.'], en: ['I am on the “{page}” page.', 'Take a look at “{page}”.'], es: ['Estoy en la página «{page}».', 'Mira en «{page}».'] },
  jumpAway: { de: ['Ich hüpf mal rüber zu „{page}“!', 'Hopp! Ich schau mal bei „{page}“ vorbei.'], en: ['I am hopping over to “{page}”!', 'Hop! I will have a look at “{page}”.'], es: ['¡Salto a «{page}»!', '¡Hop! Voy a ver «{page}».'] },
  tagFled: { de: ['Fang mich bei „{page}“!'], en: ['Catch me at “{page}”!'], es: ['¡Atrápame en «{page}»!'] },
  tagCatch: { de: ['Erwischt!', 'Huch!', 'Du bist schnell!'], en: ['Caught!', 'Oops!', 'You are quick!'], es: ['¡Pillado!', '¡Huy!', '¡Qué rápido eres!'] },
  tagDone: { de: ['Du hast mich gefangen, {name}! Das war toll.'], en: ['You caught me, {name}! That was great.'], es: ['¡Me has atrapado, {name}! Qué divertido.'] },
  tagStop: { de: ['Okay, genug gerannt.'], en: ['Okay, enough running.'], es: ['Vale, ya corrí bastante.'] },
  hideStart: { de: ['Ich verstecke mich. Zähl bis zehn und such mich!'], en: ['I am hiding. Count to ten and look for me!'], es: ['Me escondo. ¡Cuenta hasta diez y búscame!'] },
  hideAgain: { de: ['Gefunden! Jetzt verstecke ich mich noch zweimal.', 'Schon wieder gefunden! Ein letztes Mal verstecke ich mich.'], en: ['You found me! I will hide two more times.', 'Found again! I will hide one last time.'], es: ['¡Me has encontrado! Me escondo dos veces más.', '¡Otra vez me has encontrado! Me escondo una última vez.'] },
  hideFound: { de: ['Gefunden, {name}! Du bist richtig gut.'], en: ['Found me, {name}! You are really good.'], es: ['¡Me has encontrado, {name}! Eres muy bueno.'] },
  hideStop: { de: ['Hier bin ich!'], en: ['Here I am!'], es: ['¡Aquí estoy!'] },
  hintBelow: { de: ['Ich bin weiter unten.'], en: ['I am further down.'], es: ['Estoy más abajo.'] },
  hintAbove: { de: ['Ich bin weiter oben.'], en: ['I am further up.'], es: ['Estoy más arriba.'] },
  hintNear: { de: ['Ganz nah! Schau genau hin.'], en: ['Very near! Look closely.'], es: ['¡Muy cerca! Mira bien.'] },
  // on opening the app: where the child was last ({title} is the name of the adventure)
  recallAdventure: { de: ['Unser Abenteuer wartet noch: „{title}“. Wollen wir weitermachen?'], en: ['Our adventure is still waiting: “{title}”. Shall we go on?'], es: ['Nuestra aventura aún espera: «{title}». ¿Seguimos?'] },
  recallBook: { de: ['Du hast zuletzt in einem Buch gelesen. Wollen wir weiterlesen?'], en: ['Last time you were reading a book. Shall we read on?'], es: ['La última vez leías un libro. ¿Seguimos leyendo?'] },
  recallPicture: { de: ['Du hast zuletzt gemalt. Wollen wir weitermalen?'], en: ['Last time you were painting. Shall we paint some more?'], es: ['La última vez estabas pintando. ¿Seguimos?'] },
  // in the evening
  tired: { de: ['Uaah, ich werde müde. Wollen wir die Gute-Nacht-Geschichte hören?'], en: ['Yawn, I am getting sleepy. Shall we listen to the good-night story?'], es: ['Aaah, me está entrando sueño. ¿Escuchamos el cuento de buenas noches?'] },
  sleep: { de: ['Ich mache kurz die Augen zu. Gute Nacht, {name}.'], en: ['I will just close my eyes. Good night, {name}.'], es: ['Voy a cerrar los ojos. Buenas noches, {name}.'] },
  wake: { de: ['Mmh? Hast du mich gerufen?'], en: ['Mmm? Did you call me?'], es: ['¿Mmm? ¿Me has llamado?'] },
  // the treasure hunt
  lost_gloeckchen: { de: ['Oh nein, mein Glöckchen ist weg! Such mit mir!'], en: ['Oh no, my little bell is gone! Help me look!'], es: ['¡Ay, mi campanita ha desaparecido! ¡Búscala conmigo!'] },
  lost_ball: { de: ['Oh nein, mein Ball ist weg! Such mit mir!'], en: ['Oh no, my ball is gone! Help me look!'], es: ['¡Ay, mi pelota ha desaparecido! ¡Búscala conmigo!'] },
  lost_laterne: { de: ['Oh nein, meine Laterne ist weg! Such mit mir!'], en: ['Oh no, my lantern is gone! Help me look!'], es: ['¡Ay, mi farol ha desaparecido! ¡Búscalo conmigo!'] },
  lost_floete: { de: ['Oh nein, meine Flöte ist weg! Such mit mir!'], en: ['Oh no, my flute is gone! Help me look!'], es: ['¡Ay, mi flauta ha desaparecido! ¡Búscala conmigo!'] },
  lost_schluessel: { de: ['Oh nein, mein Schlüssel ist weg! Such mit mir!'], en: ['Oh no, my key is gone! Help me look!'], es: ['¡Ay, mi llave ha desaparecido! ¡Búscala conmigo!'] },
  lost_schleife: { de: ['Oh nein, meine Schleife ist weg! Such mit mir!'], en: ['Oh no, my ribbon is gone! Help me look!'], es: ['¡Ay, mi lazo ha desaparecido! ¡Búscalo conmigo!'] },
  found_gloeckchen: { de: ['Mein Glöckchen! Danke, {name}!'], en: ['My little bell! Thank you, {name}!'], es: ['¡Mi campanita! ¡Gracias, {name}!'] },
  found_ball: { de: ['Mein Ball! Danke, {name}!'], en: ['My ball! Thank you, {name}!'], es: ['¡Mi pelota! ¡Gracias, {name}!'] },
  found_laterne: { de: ['Meine Laterne! Danke, {name}!'], en: ['My lantern! Thank you, {name}!'], es: ['¡Mi farol! ¡Gracias, {name}!'] },
  found_floete: { de: ['Meine Flöte! Danke, {name}!'], en: ['My flute! Thank you, {name}!'], es: ['¡Mi flauta! ¡Gracias, {name}!'] },
  found_schluessel: { de: ['Mein Schlüssel! Danke, {name}!'], en: ['My key! Thank you, {name}!'], es: ['¡Mi llave! ¡Gracias, {name}!'] },
  found_schleife: { de: ['Meine Schleife! Danke, {name}!'], en: ['My ribbon! Thank you, {name}!'], es: ['¡Mi lazo! ¡Gracias, {name}!'] },
  warm_cold: { de: ['Kalt! Auf dieser Seite ist es nicht.'], en: ['Cold! It is not on this page.'], es: ['¡Frío! No está en esta página.'] },
  warm_up: { de: ['Warm! Schau weiter oben.'], en: ['Warm! Look further up.'], es: ['¡Templado! Mira más arriba.'] },
  warm_down: { de: ['Warm! Schau weiter unten.'], en: ['Warm! Look further down.'], es: ['¡Templado! Mira más abajo.'] },
  warm_hot: { de: ['Heiß! Ganz nah!'], en: ['Hot! Very near!'], es: ['¡Caliente! ¡Muy cerca!'] },
  treasurePage: { de: ['Es liegt auf der Seite „{page}“.'], en: ['It is on the “{page}” page.'], es: ['Está en la página «{page}».'] },
  treasureDone: { de: ['Alles wiedergefunden! Du suchst richtig gut, {name}.'], en: ['We found everything! You are really good at looking, {name}.'], es: ['¡Lo hemos encontrado todo! Buscas muy bien, {name}.'] },
  // the memory verse
  verseOffer: { de: ['Ich habe einen Merkvers für dich. Wollen wir ihn zusammen üben?'], en: ['I have a memory verse for you. Shall we practise it together?'], es: ['Tengo un versículo para ti. ¿Lo practicamos juntos?'] },
  verseDone: { de: ['Super, {name}! Du hast den ganzen Vers geschafft.'], en: ['Great, {name}! You did the whole verse.'], es: ['¡Genial, {name}! Has completado el versículo.'] }
}

/** The words on his buttons and in his windows. */
/** The names of the screens where he may hide (hide and seek goes through the whole app). */
export const PAGE_NAMES: Record<string, L3<string>> = {
  'app-main': { de: 'Start', en: 'Start', es: 'Inicio' },
  'app-read': { de: 'Lesen', en: 'Read', es: 'Leer' },
  'app-adventure': { de: 'Abenteuer', en: 'Adventures', es: 'Aventuras' },
  'app-coloring': { de: 'Malen', en: 'Paint', es: 'Pintar' },
  'app-profile': { de: 'Ich', en: 'Me', es: 'Yo' }
}

export const UI: L3<Record<string, string>> = {
  de: { menuAsk: 'Fragen', trick: 'Kunststück', trickAgain: 'Noch eins', about: 'Über dich', ask: 'Frag mich', explainPage: 'Erklär mir diese Seite', toTopics: 'Zurück', stay: 'Geh zum Stall', close: 'Schließen', title: 'Was möchtest du wissen?', paintTitle: 'Was möchtest du malen?', paintFree: 'Frei malen', paintBook: 'Ein Buch ausmalen', guiding: 'Lamby zeigt dir den Weg', here: 'Hier ist es!', go: 'Zeig mir den Weg', play: 'Spielen', playTitle: 'Was machen wir?', tag: 'Fangen', hide: 'Verstecken', paint: 'Ein Bild malen', adventure: 'Ein Abenteuer', stories: 'Geschichten', stop: 'Stopp', tagAway: 'Lamby ist bei „{page}“!', hint: 'Tipp', giveUp: 'Zeig dich', yes: 'Ja, gern!', later: 'Nicht jetzt', another: 'Noch eine Frage', caught: 'Gefangen: {n} von {total}', treasure: 'Schatzsuche', pill_cold: 'Kalt!', pill_up: 'Warm ↑', pill_down: 'Warm ↓', pill_hot: 'Heiß!', verse: 'Merkvers', verseFrom: 'Aus dem Abenteuer', verseRead: 'Lies den Vers. Dann üben wir ihn.', verseStart: 'Jetzt üben', verseTap: 'Tipp die Wörter der Reihe nach an.', verseDone: 'Geschafft!', verseHear: 'Anhören', verseAgain: 'Noch einmal', seek: 'Such Lamby!', seekAway: 'Lamby hat sich in der App versteckt. Such sie!', name: 'Lamby' },
  en: { menuAsk: 'Questions', trick: 'Trick', trickAgain: 'One more', about: 'About you', ask: 'Ask me', explainPage: 'Explain this page', toTopics: 'Back', stay: 'Go to your stall', close: 'Close', title: 'What would you like to know?', paintTitle: 'What would you like to paint?', paintFree: 'Paint freely', paintBook: 'Color in a book', guiding: 'Lamby shows you the way', here: 'Here it is!', go: 'Show me the way', play: 'Play', playTitle: 'What shall we do?', tag: 'Tag', hide: 'Hide and seek', paint: 'Paint a picture', adventure: 'An adventure', stories: 'Stories', stop: 'Stop', tagAway: 'Lamby is at “{page}”!', hint: 'Hint', giveUp: 'Show yourself', yes: 'Yes, please!', later: 'Not now', another: 'Another question', caught: 'Caught: {n} of {total}', treasure: 'Treasure hunt', pill_cold: 'Cold!', pill_up: 'Warm ↑', pill_down: 'Warm ↓', pill_hot: 'Hot!', verse: 'Memory verse', verseFrom: 'From the adventure', verseRead: 'Read the verse. Then we practise it.', verseStart: 'Practise now', verseTap: 'Tap the words in the right order.', verseDone: 'You did it!', verseHear: 'Listen', verseAgain: 'Once more', seek: 'Find Lamby!', seekAway: 'Lamby is hiding somewhere in the app. Find her!', name: 'Lamby' },
  es: { menuAsk: 'Preguntas', trick: 'Truco', trickAgain: 'Otro', about: 'Sobre ti', ask: 'Pregúntame', explainPage: 'Explícame esta página', toTopics: 'Atrás', stay: 'Vete al establo', close: 'Cerrar', title: '¿Qué quieres saber?', paintTitle: '¿Qué quieres pintar?', paintFree: 'Pintar libre', paintBook: 'Colorear un libro', guiding: 'Lamby te enseña el camino', here: '¡Aquí está!', go: 'Enséñame el camino', play: 'Jugar', playTitle: '¿Qué hacemos?', tag: 'Pillar', hide: 'Escondite', paint: 'Pintar un dibujo', adventure: 'Una aventura', stories: 'Historias', stop: 'Parar', tagAway: '¡Lamby está en «{page}»!', hint: 'Pista', giveUp: 'Sal ya', yes: '¡Sí, vale!', later: 'Ahora no', another: 'Otra pregunta', caught: 'Pillado: {n} de {total}', treasure: 'Búsqueda del tesoro', pill_cold: '¡Frío!', pill_up: 'Templado ↑', pill_down: 'Templado ↓', pill_hot: '¡Caliente!', verse: 'Versículo', verseFrom: 'De la aventura', verseRead: 'Lee el versículo. Luego lo practicamos.', verseStart: 'Practicar', verseTap: 'Toca las palabras en orden.', verseDone: '¡Conseguido!', verseHear: 'Escuchar', verseAgain: 'Otra vez', seek: '¡Busca a Lamby!', seekAway: 'Lamby se esconde en la app. ¡Búscalo!', name: 'Lamby' }
}

/** What he suggests now and then (rarely, and a child can say "not now"): the id says what happens when the child says yes. */
export type InviteAct = { tour: TourId } | { game: 'tag' | 'hide' | 'treasure' } | { paint: true }
export interface Invite {
  id: string
  text: L3<string>
  act: InviteAct
}
export const INVITES: Invite[] = [
  { id: 'paint', text: { de: 'Wollen wir zusammen malen, {name}?', en: 'Shall we paint together, {name}?', es: '¿Pintamos juntos, {name}?' }, act: { paint: true } },
  { id: 'adventure', text: { de: 'Lass uns in ein Abenteuer einsteigen!', en: 'Let us start an adventure!', es: '¡Vamos a empezar una aventura!' }, act: { tour: 'abenteuer' } },
  { id: 'exhibition', text: { de: 'Soll eins deiner Bilder in die Ausstellung?', en: 'Shall one of your pictures go into the exhibition?', es: '¿Ponemos un dibujo tuyo en la exposición?' }, act: { tour: 'ausstellung' } },
  { id: 'book', text: { de: 'Wollen wir ein Buch suchen?', en: 'Shall we look for a book?', es: '¿Buscamos un libro?' }, act: { tour: 'buch' } },
  { id: 'games', text: { de: 'Soll ich dir deine Spiele zeigen?', en: 'Shall I show you your games?', es: '¿Te enseño tus juegos?' }, act: { tour: 'spiele' } },
  { id: 'family', text: { de: 'Spielt jemand mit dir? Ich zeige euch die Familienspiele.', en: 'Is somebody playing with you? I can show you the family games.', es: '¿Alguien juega contigo? Os enseño los juegos en familia.' }, act: { tour: 'familie' } },
  { id: 'journal', text: { de: 'Wofür bist du heute dankbar? Im Dankbuch ist Platz dafür.', en: 'What are you thankful for today? There is room for it in the thank-you book.', es: '¿De qué das gracias hoy? En el libro de gratitud hay sitio.' }, act: { tour: 'dankbuch' } },
  { id: 'jesus', text: { de: 'Weißt du, wo du etwas über Jesus erfährst?', en: 'Do you know where to find out about Jesus?', es: '¿Sabes dónde conocer a Jesús?' }, act: { tour: 'jesus' } },
  { id: 'tag', text: { de: 'Hast du Lust auf Fangen, {name}?', en: 'Do you feel like a game of tag, {name}?', es: '¿Te apetece jugar a pillar, {name}?' }, act: { game: 'tag' } },
  { id: 'hide', text: { de: 'Spielen wir Verstecken?', en: 'Shall we play hide and seek?', es: '¿Jugamos al escondite?' }, act: { game: 'hide' } },
  { id: 'treasure', text: { de: 'Hilfst du mir, einen Schatz zu suchen?', en: 'Will you help me look for a treasure?', es: '¿Me ayudas a buscar un tesoro?' }, act: { game: 'treasure' } }
]
