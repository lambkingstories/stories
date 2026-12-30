/**
 * What Lamby can explain (Anton 3.12.2026): the buttons of the screen the child is on. Each entry names the thing on the screen (a selector, or `tab:<name>`
 * for a button of the tab bar) and what it does, in one or two short sentences. Lamby frames it and says the words. Only what the button really does.
 */
import type { LambiLang } from './lambiTalk'

type L3<T> = Record<LambiLang, T>

export interface Control {
  /** In the tutorial: the screen (its name in the router) she walks to before this step; she says the words there. */
  go?: string
  find: string
  /** `{text}` is replaced by the words that stand in the thing itself (the task of an adventure, the task of a big game). */
  say: L3<string>
  /** A button that has to be pressed first so that the thing can be seen (the folded tool bar, the rules of a family game). */
  open?: string
  /** Written after the last recording run: explained only once its words are recorded (see `utils/lambiFresh`). */
  fresh?: boolean
}

const c = (find: string, de: string, en: string, es: string, open?: string): Control => ({ find, say: { de, en, es }, ...(open ? { open } : {}) })
/** A step of the tutorial on another screen. */
const at = (go: string, find: string, de: string, en: string, es: string): Control => ({ ...c(find, de, en, es), go })

const tool = (find: string, de: string, en: string, es: string) => c(find, de, en, es, '.tb.collapsed .tb-tab')

/** The painting sheet. The order is the order of "show me everything": the tools first, then the buttons at the top, then the paper. */
const SHEET: Control[] = [
  c('.tb.collapsed .tb-tab', 'Deine Stifte: Tipp hier, dann klappt die Leiste auf.', 'Your pens: tap here and the bar opens.', 'Tus lápices: toca aquí y se abre la barra.'),
  tool('.tb-list', 'Hier suchst du dir einen Stift aus. Auch der Radiergummi ist dabei. Tippst du deinen Stift noch einmal an, stellst du ein, wie dick er malt.', 'Here you choose a pen. The eraser is there, too. Tap your pen again to set how thick it paints.', 'Aquí eliges un lápiz. La goma también está. Toca tu lápiz otra vez para elegir el grosor.'),
  tool('[data-guide="tb-fill"]', 'Die Gießkanne: Sie füllt ein ganzes Feld mit Farbe, ein Tipp genügt.', 'The watering can: it fills a whole area with color, one tap is enough.', 'La regadera: llena de color una zona entera con un toque.'),
  tool('[data-guide="tb-pipette"]', 'Die Pipette: Tipp auf eine Farbe in deinem Bild, dann malst du mit genau dieser Farbe weiter.', 'The dropper: tap a color in your picture and you paint on with exactly that color.', 'El cuentagotas: toca un color de tu dibujo y sigues pintando con ese mismo color.'),
  c('.sh:not(.collapsed)', 'Der Farbkasten: Tipp eine Farbe an. Wisch zur Seite, dann siehst du noch mehr.', 'The color box: tap a color. Swipe sideways to see more.', 'La caja de colores: toca un color. Desliza a un lado para ver más.'),
  tool('[data-guide="tb-colors"]', '„Farben“: Damit holst du den Farbkasten her oder schiebst ihn weg.', '“Colors”: this brings the color box here or puts it away.', '«Colores»: trae la caja de colores o la guarda.'),
  tool('[data-guide="tb-stay"]', '„In Linien“: Ist der Knopf an, bleibt die Farbe in dem Feld, in dem du anfängst. So malst du nicht über den Rand.', '“Inside lines”: when it is on, the color stays in the area where you start. So you do not paint over the edge.', '«Dentro»: si está encendido, el color se queda en la zona donde empiezas. Así no te sales.'),
  tool('[data-guide="tb-stamp"]', '„Stempel“: Sterne, Herzen, Tiere und mehr. Hältst du einen gesetzten Stempel fest, kannst du ihn noch schieben.', '“Stamps”: stars, hearts, animals and more. Hold a stamp you have set and you can still move it.', '«Sellos»: estrellas, corazones, animales y más. Si mantienes un sello puesto, aún puedes moverlo.'),
  tool('[data-guide="tb-rotate"]', '„Drehen“: Du drehst dein Blatt, wie ein echtes Blatt auf dem Tisch.', '“Turn”: you turn your sheet like real paper on a table.', '«Girar»: giras tu hoja como un papel sobre la mesa.'),
  tool('.tb-collapse', 'Damit klappst du die Leiste zu. Dann hast du mehr Platz zum Malen.', 'This folds the bar away. Then you have more room to paint.', 'Con esto se cierra la barra. Así tienes más sitio.'),
  tool('.tb-grip', 'Hier hältst du fest und ziehst die Leiste auf die andere Seite.', 'Hold here and drag the bar to the other side.', 'Mantén aquí y arrastra la barra al otro lado.'),
  c('.ac-quick button:nth-child(1)', 'Der Radiergummi: Damit machst du Farbe wieder weg. Die Linien bleiben.', 'The eraser: it takes color away again. The lines stay.', 'La goma: quita el color. Las líneas se quedan.'),
  c('.ac-quick button:nth-child(2)', 'Rückgängig: Der letzte Strich verschwindet wieder.', 'Undo: your last stroke goes away.', 'Deshacer: tu último trazo desaparece.'),
  c('.ac-quick button:nth-child(3)', 'Wiederholen: Der Strich kommt zurück.', 'Redo: the stroke comes back.', 'Rehacer: el trazo vuelve.'),
  c('[data-test="finish-top"]', 'Fertig! Ist dein Bild fertig, tipp hier. Dann gibt es Sterne.', 'Done! When your picture is finished, tap here. Then you get stars.', '¡Listo! Cuando tu dibujo esté terminado, toca aquí y ganas estrellas.'),
  c('.ac-adv-done', 'Ist dein Bild fertig, tipp hier. Dann geht es weiter.', 'When your picture is finished, tap here to go on.', 'Cuando termines tu dibujo, toca aquí para seguir.'),
  c('.ac-textbtn', 'Hier liest du, was auf diesem Bild passiert.', 'Here you read what happens in this picture.', 'Aquí lees lo que pasa en este dibujo.'),
  c('.ac-pages', 'Hier blätterst du zum nächsten oder zum vorigen Bild.', 'Here you turn to the next or the previous picture.', 'Aquí pasas al dibujo siguiente o al anterior.'),
  c('.zb', 'Mit zwei Fingern machst du das Bild groß. Tipp auf die Zahl, dann siehst du wieder das ganze Blatt.', 'Use two fingers to make the picture bigger. Tap the number to see the whole sheet again.', 'Con dos dedos agrandas el dibujo. Toca el número para ver otra vez toda la hoja.'),
  c('[data-guide="paint-more"]', 'Die drei Punkte: Hier stellst du den Radiergummi ein, suchst einen anderen Hintergrund aus, speicherst dein Bild oder machst das Blatt leer.', 'The three dots: set the eraser, choose another background, save your picture or clear the sheet.', 'Los tres puntos: ajusta la goma, elige otro fondo, guarda tu dibujo o vacía la hoja.'),
  c('[data-test="paint-back"]', '„Zurück“: Hier gehst du raus. Dein Bild wird gespeichert.', '“Back”: this is the way out. Your picture is saved.', '«Atrás»: por aquí sales. Tu dibujo se guarda.'),
  c('.ac-canvas-wrap', 'Das ist dein Blatt. Hier malst du mit dem Finger.', 'This is your sheet. You paint here with your finger.', 'Esta es tu hoja. Aquí pintas con el dedo.')
]

const STAGE: Control[] = [
  c('.stage-steps', 'Hier siehst du, wie weit du bist.', 'Here you see how far you are.', 'Aquí ves cuánto has avanzado.'),
  c('.ra button', '„Vorlesen“: Tipp hier, dann wird dir die Geschichte vorgelesen.', '“Read aloud”: tap here and the story is read to you.', '«Leer en voz alta»: toca y te leen la historia.'),
  c('.stage-play-big', 'Tipp hier, dann beginnt das Spiel.', 'Tap here and the game begins.', 'Toca aquí y empieza el juego.'),
  c('.quiz-options', 'Such die richtige Antwort aus. Du kennst sie aus der Geschichte.', 'Choose the right answer. You know it from the story.', 'Elige la respuesta correcta. La conoces de la historia.'),
  c('[data-test="pinned-next"] button', 'Hier geht es weiter.', 'This takes you on.', 'Por aquí sigues.'),
  c('.stage-restart', 'Damit beginnt das Spiel noch einmal von vorn.', 'This starts the game again from the beginning.', 'Con esto el juego empieza de nuevo.'),
  c('.stage-skip', 'Damit gehst du ohne das Spiel weiter.', 'This takes you on without the game.', 'Con esto sigues sin el juego.'),
  c('.sp-btn', 'Der Ton: Hier stellst du Musik, Geräusche und Stimme lauter oder leiser.', 'Sound: set music, effects and voice louder or softer.', 'El sonido: sube o baja la música, los efectos y la voz.'),
  c('.stage-back', 'Hier gehst du zurück.', 'This takes you back.', 'Por aquí vuelves.')
]

const READER: Control[] = [
  c('.ra button', '„Vorlesen“: Tipp hier, dann wird dir vorgelesen.', '“Read aloud”: tap here and it is read to you.', '«Leer en voz alta»: toca y te lo leen.'),
  c('.size-bar', 'Hier machst du die Buchstaben größer oder kleiner.', 'Make the letters bigger or smaller here.', 'Aquí agrandas o achicas las letras.'),
  c('.pager', 'Die Punkte zeigen, wo du bist. Zum Blättern wischst du zur Seite.', 'The dots show where you are. Swipe sideways to turn the page.', 'Los puntos muestran dónde estás. Desliza para pasar la página.'),
  c('.back-btn', 'Hier gehst du zurück.', 'This takes you back.', 'Por aquí vuelves.')
]

const PLAY: Control[] = [
  c('[data-test="lambi-seat"]', 'Tipp hier, dann spiele ich mit.', 'Tap here and I play along.', 'Toca aquí y juego contigo.'),
  c('.fam-start-play', 'Tipp hier, dann geht das Spiel los.', 'Tap here and the game starts.', 'Toca aquí y empieza el juego.'),
  c('.fam-start-resume', 'Hier spielt ihr euer Spiel weiter.', 'Here you go on with your game.', 'Aquí seguís vuestra partida.'),
  c('.fam-start-how', 'Hier steht, wie das Spiel geht.', 'Here you find how the game works.', 'Aquí pone cómo se juega.'),
  c('.dg-levels, .eg-worlds, .nm-levels', 'Such dir ein Level aus.', 'Choose a level.', 'Elige un nivel.')
]

const MAIN: Control[] = [
  // the big pictures at the top: what is on the one that is shown now
  c('.hero-slide[data-slide="welcome"]', 'Die großen Bilder oben: Hier wirst du begrüßt. Wisch zur Seite, dann geht es in meine Bibliothek.', 'The big pictures at the top: here you are welcomed. Swipe sideways and you get to my library.', 'Las imágenes grandes de arriba: aquí te damos la bienvenida. Desliza y llegas a mi biblioteca.'),
  c('.hero-slide[data-slide="shop"]', 'Hier geht es in meine Bibliothek. Dort stehen Bilderbücher und Malbücher.', 'This takes you to my library. It has picture books and coloring books.', 'Esto lleva a mi biblioteca. Allí hay libros ilustrados y para colorear.'),
  c('.hero-slide[data-slide="plus"]', 'Hier geht es um Lamby Plus. Das ist ein Bereich für Erwachsene.', 'This is about Lamby Plus. It is a part for grown-ups.', 'Aquí se trata de Lamby Plus. Es una parte para adultos.'),
  c('.hero-slide[data-slide="sponsors"]', 'Hier siehst du, wer Lamby unterstützt.', 'Here you see who supports Lamby.', 'Aquí ves quién apoya a Lamby.'),
  c('[data-tile-id="adventure"]', 'Dein Abenteuer: Tipp hier und geh los.', 'Your adventure: tap here and go.', 'Tu aventura: toca aquí y empieza.'),
  c('[data-tile-id="book"]', 'Lesen: Hier geht es zu deinem Buch.', 'Reading: this takes you to your book.', 'Leer: por aquí se va a tu libro.'),
  c('[data-tile-id="picture"]', 'Malen: Hier malst du ein Bild.', 'Painting: paint a picture here.', 'Pintar: aquí pintas un dibujo.'),
  c('[data-tile-id="games"]', 'Deine Spiele aus den Abenteuern.', 'Your games from the adventures.', 'Tus juegos de las aventuras.'),
  c('[data-tile-id="family"]', 'Spiele für die ganze Familie.', 'Games for the whole family.', 'Juegos para toda la familia.'),
  c('.app-head .brand', 'Das Zeichen von Lamby. Ein Tipp darauf bringt dich zum Start.', 'The sign of Lamby. Tap it to get to the start.', 'El signo de Lamby. Tócalo para ir al inicio.'),
  c('.app-head .head-right', 'Das bist du! Tipp auf dein Bild, dann kommst du zu „Ich“.', 'That is you! Tap your picture to get to “Me”.', '¡Ese eres tú! Toca tu imagen para ir a «Yo».'),
  c('.hg-grid', 'Hier suchst du aus, was du tun möchtest. Hältst du eine Kachel lange fest, kannst du sie verschieben.', 'Choose what you want to do here. Hold a tile and you can move it.', 'Aquí eliges qué hacer. Mantén una ficha y podrás moverla.'),
  c('.journey-row', 'Deine Abenteuer: Tipp eins an und geh los.', 'Your adventures: tap one and go.', 'Tus aventuras: toca una y empieza.'),
  c('.new-row', 'Hier sind neue Bücher.', 'Here are new books.', 'Aquí hay libros nuevos.')
]
const READ: Control[] = [
  c('.lib-shelf', 'Die Bücher zum Lesen und Anhören.', 'The books to read and to listen to.', 'Los libros para leer y escuchar.'),
  c('.my-books .lib-row-wrap', 'Hier stehen deine eigenen Bücher. Tipp eins an, dann geht es auf.', 'Your own books are here. Tap one and it opens.', 'Aquí están tus propios libros. Toca uno y se abre.'),
  c('.door.is-goodnight', 'Die Gute-Nacht-Geschichte zum Einschlafen.', 'The good-night story for falling asleep.', 'El cuento de buenas noches.'),
  c('.doors', 'Jede große Kachel ist eine Tür. Tipp eine an.', 'Every big tile is a door. Tap one.', 'Cada ficha grande es una puerta. Toca una.')
]
const ADVENTURE: Control[] = [
  c('.go-on', 'Hier machst du in deinem Abenteuer weiter.', 'Go on with your adventure here.', 'Aquí sigues tu aventura.'),
  c('.vs-btn', 'Hier wählst du, wie die Abenteuer gezeigt werden.', 'Choose how the adventures are shown.', 'Elige cómo se ven las aventuras.'),
  c('.jesus-row', 'Hier erfährst du, wer Jesus ist.', 'Here you find out who Jesus is.', 'Aquí descubres quién es Jesús.'),
  c('.tile-grid', 'Jede Kachel ist ein Abenteuer. Tipp eine an.', 'Every tile is an adventure. Tap one.', 'Cada ficha es una aventura. Toca una.')
]
const COLORING: Control[] = [
  c('[data-test="shelf-paint"]', 'Hier malst du in deinem Malbuch weiter.', 'Paint on in your coloring book here.', 'Aquí sigues pintando tu libro.'),
  c('.ac-allbooks, .ac-door, .ac-onebook-go', 'Hier findest du die Malbücher.', 'You find the coloring books here.', 'Aquí están los libros para colorear.'),
  c('[data-test="continue-go"]', 'Hier malst du dein letztes Bild weiter.', 'Go on with your last picture here.', 'Aquí sigues tu último dibujo.'),
  c('[data-test="new-sheet"]', 'Ein neues leeres Blatt.', 'A new empty sheet.', 'Una hoja nueva en blanco.'),
  c('[data-test="first-go"]', 'Hier beginnt dein erstes Bild.', 'Your first picture starts here.', 'Aquí empieza tu primer dibujo.'),
  c('[data-test="own-image"]', 'Hier öffnest du ein Foto oder ein eigenes Bild.', 'Open a photo or a picture of your own here.', 'Aquí abres una foto o una imagen tuya.'),
  c('[data-test="exhibition"]', 'Deine Ausstellung: Hier hängen deine drei schönsten Bilder.', 'Your exhibition: your three best pictures hang here.', 'Tu exposición: aquí cuelgan tus tres mejores dibujos.'),
  c('[data-test="recent-gallery"]', 'Was du zuletzt gemalt hast. Wisch zur Seite, dann siehst du mehr.', 'What you painted lately. Swipe sideways to see more.', 'Lo último que pintaste. Desliza para ver más.')
]
const PROFILE: Control[] = [
  c('.profile-card', 'Dein Bild und dein Name. Beides kannst du ändern.', 'Your picture and your name. You can change both.', 'Tu imagen y tu nombre. Puedes cambiar las dos cosas.'),
  c('[data-guide="me-rewards"]', 'Deine Belohnungen: Sammelkarten, Pokale und Auszeichnungen.', 'Your rewards: collector cards, cups and awards.', 'Tus premios: cartas, copas y medallas.'),
  c('[data-guide="me-journal"]', 'Dein Dankbuch.', 'Your thank-you book.', 'Tu libro de gratitud.'),
  c('[data-test="open-settings"]', 'Das Zahnrad: Dahinter sind die Einstellungen.', 'The gear: the settings are behind it.', 'La rueda: detrás están los ajustes.')
]
// the settings (behind the gear of "Me")
const SETTINGS: Control[] = [
  c('.parent-open', 'Das ist für Mama und Papa.', 'That is for mum and dad.', 'Eso es para mamá y papá.'),
  c('[data-guide="me-language"]', 'Hier änderst du die Sprache.', 'Change the language here.', 'Aquí cambias el idioma.'),
  c('.theme-row', 'Hier machst du die App hell oder dunkel.', 'Here you make the app light or dark.', 'Aquí pones la app clara u oscura.'),
  c('.palette-row', 'Hier suchst du die Farbe der App aus.', 'Here you choose the color of the app.', 'Aquí eliges el color de la app.'),
  c('[data-test="settings-back"]', 'Hier geht es zurück zu „Ich“.', 'This takes you back to “Me”.', 'Por aquí vuelves a «Yo».')
]
// the page "Spielen": the three kinds of games, her stall with the carrot, and who has won how often
const GAMES: Control[] = [
  c('[data-free]', 'Ganz oben stehen Quiz und Puzzle. Tipp eins an.', 'At the very top are the quiz and the puzzle. Tap one.', 'Arriba del todo están el quiz y el puzle. Toca uno.'),
  c('[data-room="adventure"]', 'Die Abenteuer-Spiele: große Spiele, die du dir mit Sternen aussuchst.', 'The adventure games: big games you pick with your stars.', 'Los juegos de aventura: juegos grandes que eliges con tus estrellas.'),
  c('[data-room="stage"]', 'Die Minispiele: die kleinen Spiele aus den Abenteuern.', 'The mini games: the small games from the adventures.', 'Los minijuegos: los juegos pequeños de las aventuras.'),
  c('[data-room="family"]', 'Die Familien-Spiele: für alle zusammen. Bei manchen spiele ich mit.', 'The family games: for everybody together. In some of them I play along.', 'Los juegos en familia: para todos juntos. En algunos juego yo también.'),
  c('[data-guide="games-stall"]', 'Das ist mein Stall.', 'This is my stall.', 'Este es mi establo.'),
  c('[data-test="stall-carrot"]', 'Meine Möhre: Ist sie bunt, habe ich Hunger. Dann tipp sie an.', 'My carrot: when it is bright, I am hungry. Then tap it.', 'Mi zanahoria: si tiene color, tengo hambre. Entonces tócala.'),
  c('[data-test="stall-settings"]', 'Dieser runde Knopf öffnet meine Einstellungen. Dort stellst du ein, wie laut und wie aktiv ich bin, und dort steht, wie du mich bedienst.', 'This round button opens my settings. There you set how loud and how active I am, and it says how to use me.', 'Este botón redondo abre mis ajustes. Allí ajustas mi volumen y lo activa que estoy, y pone cómo se me usa.'),
  c('[data-guide="games-wins"]', 'Hier steht, wer wie oft gewonnen hat.', 'Here you see who has won how often.', 'Aquí ves quién ha ganado cuántas veces.')
]
// pages without the tab bar (found in the audit of 6.12.2026: "explain this page" had nothing to show there)
const BACK = c('.gn-back, .profile-back, [data-test="back"], .app-back, .lk-back', 'Hier gehst du zurück.', 'This takes you back.', 'Por aquí vuelves.')
const FAMILY: Control[] = [c('[data-game]', 'Jede Kachel ist ein Spiel für die ganze Familie. Tipp eins an.', 'Every tile is a game for the whole family. Tap one.', 'Cada mosaico es un juego para toda la familia. Toca uno.')]
const GAMELIST: Control[] = [c('.rw-tile, .gp-wrap', 'Jede Kachel ist ein Spiel. Ist sie offen, tipp sie an.', 'Every tile is a game. When it is open, tap it.', 'Cada mosaico es un juego. Si está abierto, tócalo.')]
const GOODNIGHT: Control[] = [
  c('.gn-timer', 'Hier stellst du ein, wie lange vorgelesen wird.', 'Here you set how long the story is read.', 'Aquí eliges cuánto tiempo se lee.'),
  c('.gn-tiles, .gn-story', 'Such dir hier eine Geschichte aus.', 'Choose a story here.', 'Elige aquí una historia.'),
  BACK
]
const JESUS: Control[] = [c('.jp-nav', 'Hier blätterst du weiter oder zurück.', 'Here you turn the page forward or back.', 'Aquí pasas la página adelante o atrás.')]
const COLLECTION: Control[] = [
  c('.co-album, .co-cards', 'Hier sind deine Sammelkarten.', 'Here are your collector cards.', 'Aquí están tus cartas de colección.'),
  c('.co-cabinet', 'Hier stehen deine Pokale.', 'Here are your cups.', 'Aquí están tus copas.')
]
const TABS: Control[] = [
  c('tab:start', '„Start“: die erste Seite der App.', '“Start”: the first page of the app.', '«Inicio»: la primera página.'),
  c('tab:lesen', '„Lesen“: Geschichten und Bücher.', '“Read”: stories and books.', '«Leer»: historias y libros.'),
  c('tab:abenteuer', '„Abenteuer“: Reisen durch die Geschichten der Bibel.', '“Adventures”: journeys through the stories of the Bible.', '«Aventuras»: viajes por las historias de la Biblia.'),
  c('tab:malen', '„Malen“: Bilder und Malbücher.', '“Color”: pictures and coloring books.', '«Pintar»: dibujos y libros para colorear.'),
  c('tab:spielen', '„Spielen“: alle deine Spiele und mein Stall.', '“Play”: all your games and my stall.', '«Jugar»: todos tus juegos y mi establo.')
]

/**
 * Her tutorial (Anton 6.12.2026: a button under the questions; she goes through everything and says in a few words what can be done): the six buttons of the
 * tab bar one after the other, then herself. A step with an empty `find` frames nothing: only her words.
 */
export const TUTORIAL: Control[] = [
  c('', 'Ich zeige dir, was du hier alles machen kannst. Tipp immer auf „Weiter“.', 'I will show you everything you can do here. Just keep tapping “Next”.', 'Te enseño todo lo que puedes hacer aquí. Toca siempre «Siguiente».'),
  c('', 'Wir gehen zusammen durch die ganze App, Seite für Seite. Du kannst jederzeit aufhören.', 'We go through the whole app together, page by page. You can stop at any time.', 'Recorremos juntos toda la app, página por página. Puedes parar cuando quieras.'),
  // the start page
  at('app-main', '.app-head .head-right', 'Oben rechts bist du. Tipp auf dein Bild, dann kommst du zu „Ich“: zu deinen Belohnungen, deinem Dankbuch und den Einstellungen.', 'You are at the top right. Tap your picture and you get to “Me”: to your rewards, your thank-you book and the settings.', 'Arriba a la derecha estás tú. Toca tu imagen y llegas a «Yo»: tus premios, tu libro de gratitud y los ajustes.'),
  at('app-main', '.hero-slide', 'Die großen Bilder oben wischst du zur Seite. Dort geht es auch in meine Bibliothek.', 'You swipe the big pictures at the top sideways. From there you also get to my library.', 'Las imágenes grandes de arriba se deslizan a un lado. Desde allí también se llega a mi biblioteca.'),
  at('app-main', '.hg-grid', 'Das sind deine Kacheln. Mit einem Tipp geht es los. Hältst du eine Kachel lange fest, kannst du sie verschieben.', 'These are your tiles. One tap and off you go. Hold a tile and you can move it.', 'Estos son tus mosaicos. Un toque y empieza. Si mantienes uno, puedes moverlo.'),
  c('tab:start', 'Auf „Start“ siehst du, was neu ist. Dort machst du weiter, wo du aufgehört hast.', 'On “Start” you see what is new. There you go on where you stopped.', 'En «Inicio» ves lo nuevo. Allí sigues donde lo dejaste.'),
  // reading
  at('app-read', 'tab:lesen', 'Bei „Lesen“ gibt es Geschichten, Bücher, Malbücher und die Gute-Nacht-Geschichte.', 'In “Read” there are stories, books, coloring books and the good-night story.', 'En «Leer» hay historias, libros, libros para colorear y el cuento de buenas noches.'),
  at('app-read', '.lib-shelf', 'Ganz oben ist meine Bibliothek. Dort findest du Bücher zum Lesen und zum Ausmalen, und in neue darfst du hineinschauen. Kaufen dürfen nur Erwachsene.', 'At the very top is my library. It has books to read and to color, and you may look inside the new ones. Only grown-ups may buy.', 'Arriba del todo está mi biblioteca. Allí hay libros para leer y colorear, y puedes mirar dentro de los nuevos. Comprar solo pueden los adultos.'),
  at('app-read', '.door.is-goodnight', 'Bei „Gute Nacht“ stellst du ein, wie lange vorgelesen wird. Dann wird es dunkel, und die Geschichte hört von selbst auf.', 'In “Good night” you set how long the story is read. Then it gets dark, and the story stops by itself.', 'En «Buenas noches» eliges cuánto tiempo se lee. Luego se oscurece y el cuento se para solo.'),
  at('app-read', '', 'Geschichten kannst du selber lesen, und viele kannst du dir vorlesen lassen.', 'You can read the stories yourself, and many of them can be read to you.', 'Las historias las puedes leer tú mismo, y muchas también te las pueden leer.'),
  // adventures
  at('app-adventure', 'tab:abenteuer', 'Bei „Abenteuer“ wanderst du durch die Bibel: zuhören, spielen und Fragen beantworten. Dafür gibt es Sterne.', 'In “Adventures” you travel through the Bible: listen, play and answer questions. You win stars for it.', 'En «Aventuras» viajas por la Biblia: escuchas, juegas y respondes preguntas. Ganas estrellas.'),
  at('app-adventure', '.tile-grid', 'Jede Kachel ist ein Abenteuer aus der Bibel. Schaffst du eins, geht das nächste auf.', 'Every tile is an adventure from the Bible. Finish one and the next one opens.', 'Cada ficha es una aventura de la Biblia. Al terminar una, se abre la siguiente.'),
  at('app-adventure', '', 'In einem Abenteuer gehst du Etappe für Etappe. Jede Etappe hat drei Teile: die Geschichte, ein Spiel und Fragen.', 'In an adventure you go stage by stage. Every stage has three parts: the story, a game and questions.', 'En una aventura vas etapa por etapa. Cada etapa tiene tres partes: la historia, un juego y preguntas.'),
  at('app-adventure', '', 'Für Spiele und richtige Antworten bekommst du Sterne. Am Ende wartet eine Prüfung, ein Pokal und eine goldene Sammelkarte.', 'You get stars for games and right answers. At the end wait a big quiz, a cup and a golden collector card.', 'Por los juegos y las respuestas correctas ganas estrellas. Al final esperan una prueba, una copa y una carta dorada.'),
  at('app-adventure', '.jesus-row', 'Bei „Wer ist Jesus?“ erfährst du Schritt für Schritt, wer er ist.', 'In “Who is Jesus?” you find out step by step who he is.', 'En «¿Quién es Jesús?» descubres paso a paso quién es.'),
  at('app-adventure', '', 'Du kannst ein Abenteuer jederzeit unterbrechen. Auf der Startseite machst du dann dort weiter, wo du aufgehört hast.', 'You can stop an adventure at any time. On the start page you then go on where you stopped.', 'Puedes parar una aventura cuando quieras. En la página de inicio sigues donde lo dejaste.'),
  // painting
  at('app-coloring', 'tab:malen', 'Bei „Malen“ malst du Bilder aus: auf einem leeren Blatt oder in einem Malbuch.', 'In “Color” you color pictures: on an empty sheet or in a coloring book.', 'En «Pintar» coloreas dibujos: en una hoja en blanco o en un libro para colorear.'),
  at('app-coloring', '[data-test="new-sheet"]', 'Hier gibt es ein leeres Blatt. Dort malst du, was du willst.', 'Here is an empty sheet. You paint whatever you like there.', 'Aquí hay una hoja en blanco. Allí pintas lo que quieras.'),
  at('app-coloring', '.ac-allbooks, .ac-door, .ac-onebook-go', 'Hier findest du die Malbücher. Ein paar Bilder darfst du gleich ausmalen.', 'Here are the coloring books. You can color a few pictures right away.', 'Aquí están los libros para colorear. Algunos dibujos los puedes colorear ya.'),
  at('app-coloring', '[data-test="own-image"]', 'Hier öffnest du ein Foto oder ein eigenes Bild von deinem Gerät.', 'Here you open a photo or a picture of your own from your device.', 'Aquí abres una foto o una imagen tuya de tu aparato.'),
  at('app-coloring', '[data-test="exhibition"]', 'Deine Ausstellung: Hier hängen deine drei schönsten Bilder.', 'Your exhibition: your three best pictures hang here.', 'Tu exposición: aquí cuelgan tus tres mejores dibujos.'),
  at('app-coloring', '', 'Beim Malen gibt es viele Stifte, Farben, Stempel und die Gießkanne. Was du malst, wird von selbst gespeichert.', 'When you paint there are many pens, colors, stamps and the watering can. What you paint is saved by itself.', 'Al pintar hay muchos lápices, colores, sellos y la regadera. Lo que pintas se guarda solo.'),
  // playing
  at('app-gameroom', 'tab:spielen', 'Bei „Spielen“ sind alle deine Spiele. Ganz unten ist mein Stall.', 'In “Play” are all your games. At the very bottom is my stall.', 'En «Jugar» están todos tus juegos. Abajo del todo está mi establo.'),
  at('app-gameroom', '[data-free]', 'Ganz oben stehen Quiz und Puzzle. Tipp eins an.', 'At the very top are the quiz and the puzzle. Tap one.', 'Arriba del todo están el quiz y el puzle. Toca uno.'),
  at('app-gameroom', '[data-room="family"]', 'Die Familien-Spiele sind für alle zusammen. Bei manchen spiele ich mit. Vor jedem Spiel steht, wie es geht.', 'The family games are for everybody together. In some of them I play along. Before every game it says how it works.', 'Los juegos en familia son para todos juntos. En algunos juego yo también. Antes de cada juego pone cómo se juega.'),
  at('app-gameroom', '[data-room="adventure"]', 'Die Abenteuer-Spiele sind große Spiele. Für gesammelte Sterne suchst du dir eins aus.', 'The adventure games are big games. You pick one for the stars you have collected.', 'Los juegos de aventura son juegos grandes. Eliges uno con las estrellas que has juntado.'),
  at('app-gameroom', '[data-room="stage"]', 'Die Minispiele sind die kleinen Spiele aus den Abenteuern. Hast du in einer Etappe drei Sterne geholt, kannst du ihr Spiel hier noch einmal spielen.', 'The mini games are the small games from the adventures. With three stars in a stage, you can play its game again here.', 'Los minijuegos son los juegos pequeños de las aventuras. Con tres estrellas en una etapa, puedes volver a jugar su juego aquí.'),
  at('app-gameroom', '[data-guide="games-stall"]', 'Das ist mein Stall. Mit der kleinen Möhre kannst du mich füttern. Eine Möhre gibt es pro Stunde.', 'This is my stall. With the small carrot you can feed me. There is one carrot an hour.', 'Este es mi establo. Con la zanahoria pequeña puedes darme de comer. Hay una zanahoria por hora.'),
  at('app-gameroom', '[data-test="stall-settings"]', 'Dieser runde Knopf öffnet meine Einstellungen. Dort stellst du ein, wie laut und wie aktiv ich bin.', 'This round button opens my settings. There you set how loud and how active I am.', 'Este botón redondo abre mis ajustes. Allí ajustas mi volumen y lo activa que estoy.'),
  at('app-gameroom', '[data-guide="games-wins"]', 'Hier steht, wer in welchem Spiel wie oft gewonnen hat.', 'Here you see who has won how often in which game.', 'Aquí ves quién ha ganado cuántas veces en cada juego.'),
  // me
  at('app-profile', '.profile-card', 'Das ist „Ich“. Hier siehst du dein Bild und deinen Namen. Beides kannst du ändern.', 'This is “Me”. Here you see your picture and your name. You can change both.', 'Esto es «Yo». Aquí ves tu imagen y tu nombre. Puedes cambiar las dos cosas.'),
  at('app-profile', '[data-guide="me-rewards"]', 'Hier sind deine Belohnungen: Sammelkarten, Pokale, Auszeichnungen und Ausmalbilder.', 'Here are your rewards: collector cards, cups, awards and coloring pictures.', 'Aquí están tus premios: cartas, copas, medallas y dibujos para colorear.'),
  at('app-profile', '[data-guide="me-journal"]', 'Im Dankbuch schreibst oder malst du, wofür du dankbar bist. Es bleibt auf deinem Gerät.', 'In the thank-you book you write or draw what you are thankful for. It stays on your device.', 'En el libro de gratitud escribes o dibujas de qué das gracias. Se queda en tu aparato.'),
  at('app-profile', '[data-test="plus-go"]', 'Das ist Lamby Plus, für Mama und Papa. Dort steht, was Plus alles öffnet: die ganze App. Den Preis sehen sie erst nach einem Tipp.', 'This is Lamby Plus, for mum and dad. It says what Plus opens: the whole app. They see the price only after a tap.', 'Esto es Lamby Plus, para mamá y papá. Allí pone lo que abre Plus: toda la app. Solo ven el precio después de un toque.'),
  at('app-profile', '[data-test="open-settings"]', 'Hinter dem Zahnrad sind die Einstellungen: die Sprache, die Farben und der Knopf für Mama und Papa.', 'Behind the gear are the settings: the language, the colors and the button for mum and dad.', 'Detrás de la rueda están los ajustes: el idioma, los colores y el botón para mamá y papá.'),
  // Lamby herself
  at('app-main', '', 'Und jetzt zu mir. Tipp mich an, dann siehst du drei Knöpfe: Seite erklären, eine Frage stellen oder zusammen etwas machen.', 'And now about me. Tap me and you see three buttons: explain the page, ask a question or do something together.', 'Y ahora yo. Tócame y verás tres botones: explicar la página, hacer una pregunta o hacer algo juntos.'),
  c('', 'Mit „Erklär mir diese Seite“ zeige ich dir jeden Knopf der Seite, auf der du gerade bist, und sage, was er macht.', 'With “Explain this page” I show you every button of the page you are on and say what it does.', 'Con «Explícame esta página» te enseño cada botón de la página en la que estás y digo qué hace.'),
  c('', 'Fragen kannst du mir zu allem in der App. Ich antworte und zeige dir auf Wunsch den Weg.', 'You can ask me about everything in the app. I answer and, if you like, show you the way.', 'Puedes preguntarme por todo en la app. Respondo y, si quieres, te enseño el camino.'),
  c('', 'Mit „Zusammen etwas machen“ malen wir, spielen Quiz, Puzzle oder Paare finden, suchen einen Schatz oder spielen Fangen und Verstecken.', 'With “Do something together” we paint, play the quiz, the puzzle or Find the Pairs, look for a treasure or play tag and hide and seek.', 'Con «Hacer algo juntos» pintamos, jugamos al quiz, al puzle o a las parejas, buscamos un tesoro o jugamos a pillar y al escondite.'),
  c('', 'Mit „Komm mit“ laufe ich mit dir durch die App. Beim Start bin ich still. Wenn du mich hören willst, tipp auf „Ton an“.', 'With “Come along” I walk through the app with you. I am quiet when the app starts. If you want to hear me, tap “Sound on”.', 'Con «Ven conmigo» paseo contigo por la app. Al abrir la app estoy callada. Si quieres oírme, toca «Con sonido».'),
  c('', 'Meine Möhre findest du in meinem Stall. Tippst du sie an, komme ich und fresse sie.', 'You find my carrot in my stall. If you tap it, I come and eat it.', 'Mi zanahoria está en mi establo. Si la tocas, vengo y me la como.'),
  c('', 'Wir können auch zusammen malen, spielen und Abenteuer erleben. Viel Spaß!', 'We can also paint, play and have adventures together. Have fun!', 'También podemos pintar, jugar y vivir aventuras juntos. ¡Que te diviertas!')
]

/** The kind of screen: where Lamby sits in a corner (`sheet`, `stage`, `reader`, `play`) or walks about (the others). */
export type LambiScene = 'sheet' | 'stage' | 'reader' | 'play' | 'main' | 'read' | 'adventure' | 'coloring' | 'profile' | 'settings' | 'games' | 'family' | 'gamelist' | 'goodnight' | 'jesus' | 'collection' | 'other'

export const CONTROLS: Record<LambiScene, Control[]> = {
  sheet: SHEET,
  stage: STAGE,
  reader: READER,
  play: PLAY,
  main: [...MAIN, ...TABS],
  read: [...READ, ...TABS],
  adventure: [...ADVENTURE, ...TABS],
  coloring: [...COLORING, ...TABS],
  profile: [...PROFILE, ...TABS],
  settings: [...SETTINGS, ...TABS],
  games: [...GAMES, ...TABS],
  family: FAMILY,
  gamelist: GAMELIST,
  goodnight: GOODNIGHT,
  jesus: JESUS,
  collection: [...COLLECTION, ...TABS],
  other: TABS
}

/** "What do I have to do?": the first of these that is on the screen is framed and said. */
export const TASKS: Partial<Record<LambiScene, Control[]>> = {
  stage: [
    c('.stage-hint', 'Das ist deine Aufgabe: {text}', 'This is your task: {text}', 'Esta es tu tarea: {text}'),
    c('.quiz-q', 'Jetzt kommt eine Frage. Lies sie und tipp auf eine Antwort.', 'Now there is a question. Read it and tap an answer.', 'Ahora hay una pregunta. Léela y toca una respuesta.'),
    c('.stage-text', 'Hör zu oder lies die Geschichte. Danach tippst du unten weiter.', 'Listen to the story or read it. Then go on below.', 'Escucha o lee la historia. Después sigue abajo.'),
    c('[data-test="pinned-next"] button', 'Tipp hier, dann geht es weiter.', 'Tap here to go on.', 'Toca aquí para seguir.')
  ],
  play: [
    // (the box of the big games begins with "your task" itself)
    c('.gib-task', '{text}', '{text}', '{text}'),
    c('.fam-start-rules', 'So geht das Spiel. Lest es euch zusammen durch.', 'This is how the game works. Read it together.', 'Así se juega. Leedlo juntos.', '.fam-start-how[aria-expanded="false"]'),
    c('.fam-start-play', 'Tipp hier, dann geht das Spiel los.', 'Tap here and the game starts.', 'Toca aquí y empieza el juego.')
  ]
}

export const CORNER_UI: L3<Record<'name' | 'explain' | 'task' | 'idea' | 'more' | 'close' | 'point' | 'all' | 'next' | 'done' | 'offer' | 'yes' | 'later' | 'along' | 'right' | 'wrong' | 'finished' | 'bye' | 'paintField' | 'draw' | 'tip', string>> = {
  de: {
    name: 'Lamby fragen', explain: 'Erklär mir die Knöpfe', task: 'Was muss ich tun?', idea: 'Was soll ich malen?', more: 'Noch eine Idee', close: 'Schließen',
    point: 'Tipp auf etwas, dann erkläre ich es dir.', all: 'Zeig mir alles', next: 'Weiter', done: 'Fertig',
    offer: 'Soll ich dir die Knöpfe erklären?', yes: 'Ja, gern!', later: 'Später', along: 'Ich bin dabei. Tipp mich an, wenn du Hilfe brauchst.',
    right: 'Ja! Richtig!', wrong: 'Nicht schlimm. Weiter geht’s!', finished: 'Geschafft! Toll gemacht!', bye: 'Bis später', paintField: 'Mal ein Feld für mich', draw: 'Mal etwas vor', tip: 'Gib mir einen Tipp'
  },
  en: {
    name: 'Ask Lamby', explain: 'Explain the buttons', task: 'What do I have to do?', idea: 'What shall I paint?', more: 'Another idea', close: 'Close',
    point: 'Tap something and I will explain it.', all: 'Show me everything', next: 'Next', done: 'Done',
    offer: 'Shall I explain the buttons to you?', yes: 'Yes, please!', later: 'Later', along: 'I am with you. Tap me when you need help.',
    right: 'Yes! Correct!', wrong: 'Never mind. On we go!', finished: 'You did it! Well done!', bye: 'See you later', paintField: 'Paint a field for me', draw: 'Draw something', tip: 'Give me a tip'
  },
  es: {
    name: 'Preguntar a Lamby', explain: 'Explícame los botones', task: '¿Qué tengo que hacer?', idea: '¿Qué pinto?', more: 'Otra idea', close: 'Cerrar',
    point: 'Toca algo y te lo explico.', all: 'Enséñamelo todo', next: 'Siguiente', done: 'Listo',
    offer: '¿Te explico los botones?', yes: '¡Sí, vale!', later: 'Luego', along: 'Estoy contigo. Tócame si necesitas ayuda.',
    right: '¡Sí! ¡Correcto!', wrong: 'No pasa nada. ¡Seguimos!', finished: '¡Lo lograste! ¡Muy bien!', bye: 'Hasta luego', paintField: 'Pinta un campo por mí', draw: 'Dibuja algo', tip: 'Dame una pista'
  }
}

/** Something that has no sentence of its own is still named by the words that stand on it (Anton 3.12.2026: "he knew nothing about it, that must not be"). */
export const FALLBACK: L3<{ tap: string; read: string; empty: string }> = {
  de: { tap: 'Das ist „{text}“. Wenn ich fertig bin, kannst du es antippen.', read: 'Hier steht: „{text}“.', empty: 'Hier ist nichts zum Antippen. Probier einen Knopf oder ein Bild.' },
  en: { tap: 'This is “{text}”. You can tap it when I am done.', read: 'It says here: “{text}”.', empty: 'There is nothing to tap here. Try a button or a picture.' },
  es: { tap: 'Esto es «{text}». Puedes tocarlo cuando termine.', read: 'Aquí pone: «{text}».', empty: 'Aquí no hay nada que tocar. Prueba un botón o una imagen.' }
}

/** What is heard where the words of the screen stand in the sentence (`{text}`): they cannot be recorded, so he says this instead. */
export const SAID: L3<{ task: string; tap: string; read: string }> = {
  de: { task: 'Das ist deine Aufgabe. Hier steht sie.', tap: 'Wenn ich fertig bin, kannst du das antippen.', read: 'Schau mal, was hier steht.' },
  en: { task: 'This is your task. Here it is.', tap: 'You can tap this when I am done.', read: 'Look what it says here.' },
  es: { task: 'Esta es tu tarea. Aquí está.', tap: 'Puedes tocarlo cuando termine.', read: 'Mira lo que pone aquí.' }
}
