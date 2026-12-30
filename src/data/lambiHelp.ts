/**
 * What can be asked of Lamby about the app, and what a child can do together with him (Anton 4.12.2026: "Lamby can explain the whole app, you can ask about every
 * function; the menu has to be easy to understand, and asking and doing something together have to be clearly apart. When something is chosen, Lamby first says
 * 'okay, let us paint together' and only then goes"). Questions are buttons only, the answers are fixed lines with recordings: nothing is typed, nothing is sent.
 * Every answer says only what the app really does (see the page "What can LambKing do?"): change them together.
 */
import { FAQ, type LambiLang, type TourId } from './lambiTalk'
import { heard } from '@/utils/lambiFresh'
import { isFreeTime } from '@/use/usePremium'

type L3<T> = Record<LambiLang, T>
const l = (de: string, en: string, es: string): L3<string> => ({ de, en, es })

export interface Question {
  id: string
  q: L3<string>
  a: L3<string>
  /** "Show me the way" is offered. */
  tour?: TourId
  /** "A trick, please" is offered. */
  trick?: boolean
  /** Written or corrected after the last recording run: asked only once its answer is recorded (see `utils/lambiFresh`). */
  fresh?: boolean
  /** Asked only while the free time runs (see `utils/freePeriod`). */
  during?: boolean
}
export type AreaId = 'start' | 'lesen' | 'abenteuer' | 'malen' | 'spiele' | 'ich' | 'plus' | 'lambi'
export interface Area {
  id: AreaId
  label: L3<string>
  /** The painted picture of the button (in `public/images/`, without `.webp`). */
  icon: string
  questions: Question[]
}

const q = (id: string, ask: L3<string>, a: L3<string>, more: Pick<Question, 'tour' | 'trick' | 'fresh' | 'during'> = {}): Question => ({ id, q: ask, a, ...more })

/** An answer he knew before (and has already recorded). */
const known = (id: string) => FAQ.find((f) => f.id === id)!.answer

export const HELP: Area[] = [
  {
    id: 'start',
    label: l('Startseite', 'Start page', 'Inicio'),
    icon: 'icons/navi/start',
    questions: [
      q('home', l('Was ist auf der Startseite?', 'What is on the start page?', '¿Qué hay en el inicio?'),
        l('Oben siehst du Bilder zum Wischen, darunter deine Kacheln. Ein Tipp auf eine Kachel, und es geht los.', 'At the top are pictures to swipe, below them your tiles. Tap a tile and off you go.', 'Arriba hay imágenes para deslizar y debajo tus mosaicos. Toca uno y empieza.'), { tour: 'start' }),
      q('tiles', l('Kann ich die Kacheln ändern?', 'Can I change the tiles?', '¿Puedo cambiar los mosaicos?'),
        l('Ja! Halte eine Kachel lange gedrückt. Dann kannst du sie sortieren und neue dazuholen.', 'Yes! Press and hold a tile. Then you can sort them and add new ones.', '¡Sí! Mantén pulsado un mosaico. Así puedes ordenarlos y añadir otros.'), { tour: 'start' }),
      q('switch', l('Wie komme ich auf andere Seiten?', 'How do I get to other pages?', '¿Cómo voy a otras páginas?'),
        l('Unten sind fünf Knöpfe: Start, Lesen, Abenteuer, Malen und Spielen. Zu „Ich“ kommst du oben rechts mit deinem Bild. Du kannst auch mit dem Finger zur Seite wischen.', 'Below are five buttons: Start, Read, Adventure, Color and Play. You get to “Me” with your picture at the top right. You can also swipe sideways with your finger.', 'Abajo hay cinco botones: Inicio, Leer, Aventuras, Pintar y Jugar. A «Yo» llegas con tu imagen, arriba a la derecha. También puedes deslizar el dedo a un lado.')),
      q('goon', l('Wo habe ich aufgehört?', 'Where did I stop?', '¿Dónde lo dejé?'),
        l('Auf der Startseite merkt sich die App, wo du warst. Tipp dort auf die Kachel, und du machst weiter.', 'The start page remembers where you were. Tap the tile there and go on.', 'La página de inicio recuerda dónde estabas. Toca el mosaico y sigue.'), { tour: 'start' }),
      q('topright', l('Wo finde ich „Ich“?', 'Where do I find “Me”?', '¿Dónde está «Yo»?'),
        l('Oben rechts ist dein Bild. Tipp darauf, dann bist du bei „Ich“: bei deinen Belohnungen, deinem Dankbuch und den Einstellungen.', 'Your picture is at the top right. Tap it and you are at “Me”: with your rewards, your thank-you book and the settings.', 'Tu imagen está arriba a la derecha. Tócala y llegas a «Yo»: tus premios, tu libro de gratitud y los ajustes.'), { tour: 'ich' })
    ]
  },
  {
    id: 'lesen',
    label: l('Lesen und Hören', 'Reading and listening', 'Leer y escuchar'),
    icon: 'icons/navi/lesen',
    questions: [
      q('stories', l('Wo finde ich Geschichten?', 'Where are the stories?', '¿Dónde están las historias?'),
        l('Unten auf „Lesen“. Dort gibt es Geschichten, Bücher, Malbücher und die Gute-Nacht-Geschichte.', 'Tap “Read” below. There are stories, books, coloring books and the good-night story.', 'Toca «Leer» abajo. Allí hay historias, libros, libros para colorear y el cuento de buenas noches.'), { tour: 'lesen' }),
      q('book', l('Wie finde ich ein Buch?', 'How do I find a book?', '¿Cómo encuentro un libro?'),
        l('Geh auf „Lesen“. Ganz oben ist meine Bibliothek. Ich zeige sie dir gern.', 'Go to “Read”. My library is at the very top. I am happy to show you.', 'Ve a «Leer». Mi biblioteca está arriba del todo. Te la enseño con gusto.'), { tour: 'buch' }),
      q('aloud', l('Kann die App mir vorlesen?', 'Can the app read to me?', '¿La app puede leerme?'),
        l('Ja. In den Abenteuern tippst du auf „Vorlesen“, bei vielen Geschichten auf „Anhören“.', 'Yes. In the adventures tap “Read aloud”, and in many stories tap “Listen”.', 'Sí. En las aventuras toca «Leer en voz alta», y en muchas historias «Escuchar».')),
      q('letters', l('Kann ich die Buchstaben größer machen?', 'Can I make the letters bigger?', '¿Puedo agrandar las letras?'),
        l('Ja. Beim Lesen einer Geschichte gibt es Knöpfe für die Schriftgröße. In einem Bilderbuch machst du mit zwei Fingern ein Bild größer.', 'Yes. When you read a story there are buttons for the size of the letters. In a picture book you make a picture bigger with two fingers.', 'Sí. Al leer una historia hay botones para el tamaño de la letra. En un libro ilustrado agrandas un dibujo con dos dedos.')),
      q('night', l('Was ist die Gute-Nacht-Geschichte?', 'What is the good-night story?', '¿Qué es el cuento de buenas noches?'),
        l('Du suchst eine Geschichte aus und stellst ein, wie lange sie läuft. Die App liest vor, es wird dunkel, und sie hört von selbst auf.', 'You pick a story and choose how long it runs. The app reads it, the screen gets dark, and it stops by itself.', 'Eliges un cuento y cuánto dura. La app lo lee, la pantalla se oscurece y se para sola.'), { tour: 'gutenacht' }),
      q('jesus', l('Wo erfahre ich etwas über Jesus?', 'Where can I find out about Jesus?', '¿Dónde conozco a Jesús?'),
        l('Bei den Abenteuern gibt es „Wer ist Jesus?“. Dort erfährst du Schritt für Schritt, wer er ist.', 'With the adventures you find “Who is Jesus?”. There you find out step by step who he is.', 'En las aventuras está «¿Quién es Jesús?». Allí lo descubres paso a paso.'), { tour: 'jesus' }),
      q('readbook', l('Wie lese ich ein Bilderbuch?', 'How do I read a picture book?', '¿Cómo leo un libro ilustrado?'),
        l('Wisch zur Seite oder tipp an den linken oder rechten Rand, dann blättert die Seite um. Hältst du das Gerät quer, siehst du zwei Seiten.', 'Swipe sideways or tap the left or right edge and the page turns. If you hold the device on its side, you see two pages.', 'Desliza a un lado o toca el borde izquierdo o derecho y la página pasa. Si giras el aparato, ves dos páginas.'), { tour: 'buch' }),
      q('bookend', l('Was kommt am Ende eines Buchs?', 'What comes at the end of a book?', '¿Qué hay al final de un libro?'),
        l('Bei einem ganzen Buch kommt nach der letzten Seite eine weiße Seite. Blätterst du sie um, siehst du die Rückseite des Buchs.', 'In a whole book a white page comes after the last page. Turn it and you see the back of the book.', 'En un libro entero, tras la última página viene una página blanca. Si la pasas, ves la contraportada.')),
      q('preview', l('Kann ich ein Buch erst ansehen?', 'Can I look inside a book first?', '¿Puedo ojear un libro antes?'),
        l('Ja. Bei jedem Buch kannst du erst ein paar Seiten ansehen. Ganz lesen kannst du es, wenn Mama oder Papa es gekauft haben.', 'Yes. In every book you can look at a few pages first. You can read all of it when mum or dad have bought it.', 'Sí. En cada libro puedes ver primero unas páginas. Lo lees entero cuando mamá o papá lo han comprado.'), { tour: 'buch' })
    ]
  },
  {
    id: 'abenteuer',
    label: l('Abenteuer', 'Adventures', 'Aventuras'),
    icon: 'icons/navi/abenteuer',
    questions: [
      q('adventure', l('Was ist ein Abenteuer?', 'What is an adventure?', '¿Qué es una aventura?'), known('adventure'), { tour: 'abenteuer' }),
      q('stars', l('Wie bekomme ich Sterne?', 'How do I get stars?', '¿Cómo gano estrellas?'), known('stars'), { tour: 'sammlung' }),
      q('cups', l('Wie bekomme ich einen Pokal?', 'How do I win a cup?', '¿Cómo gano una copa?'),
        l('Spiel ein Abenteuer bis zum Ende. Je mehr Sterne du dabei holst, desto schöner ist der Pokal: Bronze, Silber oder Gold.', 'Play an adventure to the end. The more stars you win, the finer the cup: bronze, silver or gold.', 'Juega una aventura hasta el final. Cuantas más estrellas, más bonita la copa: bronce, plata u oro.'), { tour: 'sammlung' }),
      q('cards', l('Was sind Sammelkarten?', 'What are collector cards?', '¿Qué son las cartas de colección?'),
        l('Zu jedem Abenteuer gibt es eine goldene Karte. Du bekommst sie, wenn du das Abenteuer schaffst, egal mit wie vielen Sternen.', 'Every adventure has a golden card. You get it when you finish the adventure, no matter how many stars you have.', 'Cada aventura tiene una carta dorada. La ganas al terminarla, con las estrellas que sean.'), { tour: 'sammlung' }),
      q('hard', l('Und wenn ein Spiel zu schwer ist?', 'What if a game is too hard?', '¿Y si un juego es difícil?'),
        l('Dann tipp auf „Überspringen“ und mach ohne das Spiel weiter. Dafür gibt es dann keine Sterne. Du kannst es später noch einmal probieren.', 'Then tap “Skip” and go on without the game. You do not get stars for it then. You can try it again later.', 'Toca «Saltar» y sigue sin el juego. Entonces no hay estrellas. Puedes probar otra vez más tarde.')),
      q('offline', l('Geht das auch ohne Internet?', 'Does it work without internet?', '¿Funciona sin internet?'),
        l('Ja. Wenn du ein Abenteuer einmal geöffnet hast, läuft es auch ohne Internet.', 'Yes. Once you have opened an adventure, it works without internet, too.', 'Sí. Cuando has abierto una aventura una vez, funciona también sin internet.')),
      q('free', l('Kann ich jedes Abenteuer spielen?', 'Can I play every adventure?', '¿Puedo jugar a todas las aventuras?'),
        l('Ja, alle sind gratis. Am Anfang sind zwei offen, eins im Alten und eins im Neuen Testament. Jedes Abenteuer, das du zu Ende spielst, öffnet drei neue. So kannst du dir immer eins aussuchen.', 'Yes, they are all free. At the start two are open, one in the Old and one in the New Testament. Every adventure you finish opens three new ones. So you can always choose.', 'Sí, todas son gratis. Al principio hay dos abiertas, una del Antiguo y otra del Nuevo Testamento. Cada aventura que terminas abre tres nuevas. Así siempre puedes elegir.'), { tour: 'abenteuer' }),
      q('stage', l('Wie läuft eine Etappe ab?', 'How does a stage work?', '¿Cómo es una etapa?'),
        l('Erst hörst oder liest du die Geschichte. Dann kommt ein Spiel, danach ein paar Fragen. Oben siehst du, wie weit du bist. Dann gibt es Sterne, und es geht weiter.', 'First you hear or read the story. Then comes a game, then a few questions. At the top you see how far you are. Then you get stars and go on.', 'Primero escuchas o lees la historia. Luego viene un juego y después unas preguntas. Arriba ves cuánto has avanzado. Luego hay estrellas y sigues.'), { tour: 'abenteuer' }),
      q('exam', l('Was ist die Prüfung?', 'What is the big quiz?', '¿Qué es la prueba?'),
        l('Hast du alle Etappen geschafft, kommt eine große Prüfung mit Fragen aus dem ganzen Abenteuer. Aus deinen Sternen und der Prüfung wird dein Pokal.', 'When you have finished all the stages, a big quiz comes with questions from the whole adventure. Your stars and the quiz make your cup.', 'Cuando has superado todas las etapas, viene una gran prueba con preguntas de toda la aventura. Con tus estrellas y la prueba ganas tu copa.'), { tour: 'sammlung' }),
      q('pause', l('Kann ich aufhören und später weitermachen?', 'Can I stop and go on later?', '¿Puedo parar y seguir más tarde?'),
        l('Ja, jederzeit. Auf der Startseite wartet dein Abenteuer dann wieder auf dich.', 'Yes, any time. On the start page your adventure is waiting for you again.', 'Sí, cuando quieras. En la página de inicio tu aventura te espera otra vez.'), { tour: 'start' }),
      q('withlamby', l('Kommst du mit ins Abenteuer?', 'Will you come along on an adventure?', '¿Vienes conmigo a la aventura?'),
        l('Ja! Tipp mich an, dann auf „Zusammen etwas machen“ und „Abenteuer“. Dann gehe ich mit dir durch das Abenteuer und helfe dir, wenn ein Spiel schwer ist.', 'Yes! Tap me, then “Do something together” and “Adventure”. Then I go through the adventure with you and help when a game is hard.', '¡Sí! Tócame, luego «Hacer algo juntos» y «Aventura». Entonces recorro contigo la aventura y te ayudo si un juego es difícil.'))
    ]
  },
  {
    id: 'malen',
    label: l('Malen', 'Painting', 'Pintar'),
    icon: 'icons/navi/malen',
    questions: [
      q('paint', l('Wo kann ich malen?', 'Where can I paint?', '¿Dónde puedo pintar?'), known('paint'), { tour: 'malen' }),
      q('pens', l('Welche Stifte gibt es?', 'Which pens are there?', '¿Qué lápices hay?'),
        l('Buntstifte, Filzstifte, Wasserfarben, Kreide, Öl und Bleistift. Dazu die Gießkanne und Stempel.', 'Colored pencils, markers, watercolors, chalk, oil and pencil. Plus the watering can and stamps.', 'Lápices de colores, rotuladores, acuarelas, tiza, óleo y lápiz. Además la regadera y los sellos.'), { tour: 'freimalen' }),
      q('erase', l('Wie mache ich etwas wieder weg?', 'How do I take something away?', '¿Cómo borro algo?'),
        l('Mit dem Radiergummi. Oder tipp oben auf „Rückgängig“, dann verschwindet der letzte Strich.', 'With the eraser. Or tap “Undo” at the top and the last stroke is gone.', 'Con la goma. O toca «Deshacer» arriba y desaparece el último trazo.')),
      q('fill', l('Was macht die Gießkanne?', 'What does the watering can do?', '¿Para qué es la regadera?'),
        l('Sie füllt ein ganzes Feld mit Farbe. Ein Tipp genügt.', 'It fills a whole area with color. One tap is enough.', 'Llena de color una zona entera. Basta un toque.')),
      q('inside', l('Wie male ich nicht über den Rand?', 'How do I stay inside the lines?', '¿Cómo no me salgo de la raya?'),
        l('Mach „In Linien“ an. Dann bleibt die Farbe in dem Feld, in dem du anfängst.', 'Switch on “Inside lines”. Then the color stays in the area you start in.', 'Activa «Dentro de las líneas». Así el color se queda donde empiezas.')),
      q('straight', l('Wie wird ein Strich gerade?', 'How do I make a straight line?', '¿Cómo hago una línea recta?'),
        l('Halte den Stift am Ende kurz still. Dann wird der Strich gerade, und aus Rundem wird ein Kreis.', 'Hold still for a moment at the end. The stroke becomes straight, and a round one becomes a circle.', 'Quédate quieto un momento al final. El trazo se endereza y lo redondo se vuelve círculo.')),
      q('saved', l('Wird mein Bild gespeichert?', 'Is my picture saved?', '¿Se guarda mi dibujo?'),
        l('Ja, von selbst. Unter „Malen“ findest du es bei „Zuletzt gemalt“ und kannst weitermalen.', 'Yes, by itself. Under “Color” you find it with your latest pictures and can go on.', 'Sí, solo. En «Pintar» está entre tus últimos dibujos y puedes seguir.'), { tour: 'meinebilder' }),
      q('hang', l('Was ist die Ausstellung?', 'What is the exhibition?', '¿Qué es la exposición?'),
        l('Dort hängst du drei deiner Bilder auf, die dir am besten gefallen.', 'There you hang up the three pictures you like best.', 'Allí cuelgas los tres dibujos que más te gustan.'), { tour: 'ausstellung' }),
      q('photo', l('Kann ich ein eigenes Bild ausmalen?', 'Can I color my own picture?', '¿Puedo colorear mi propia imagen?'),
        l('Ja. Unter „Malen“ gibt es „Eigenes Bild öffnen“. Damit holst du ein Bild von deinem Gerät.', 'Yes. Under “Color” there is “Open my own picture”. With it you open a picture from your device.', 'Sí. En «Pintar» está «Imagen propia». Con eso abres una imagen de tu aparato.'), { tour: 'foto' }),
      q('books', l('Was sind Malbücher?', 'What are coloring books?', '¿Qué son los libros para colorear?'),
        l('Ganze Bücher mit Bibelgeschichten zum Ausmalen. Ein paar Bilder darfst du gleich ausmalen.', 'Whole books with Bible stories to color in. You can color a few pictures right away.', 'Libros enteros con historias de la Biblia para colorear. Algunos dibujos los puedes colorear ya.'), { tour: 'malbuch' }),
      q('send', l('Kann ich mein Bild verschicken?', 'Can I send my picture?', '¿Puedo enviar mi dibujo?'),
        l('Tipp im Bild oben auf die drei Punkte. Beim Verschicken muss dir ein Erwachsener helfen.', 'Tap the three dots at the top of your picture. For sending, a grown-up has to help you.', 'Toca los tres puntos arriba en tu dibujo. Para enviarlo te tiene que ayudar un adulto.')),
      q('doodle', l('Malst du etwas für mich?', 'Will you draw something for me?', '¿Dibujas algo por mí?'),
        l('Ja! Auf einem leeren Blatt tippst du mich an und dann auf „Mal etwas vor“. Dann male ich ein kleines Bild, und du machst weiter.', 'Yes! On an empty sheet, tap me and then “Draw something”. Then I draw a little picture, and you go on.', '¡Sí! En una hoja en blanco, tócame y luego «Dibuja algo». Entonces dibujo una imagen pequeña y tú sigues.')),
      q('lapse', l('Kann ich sehen, wie ich gemalt habe?', 'Can I see how I painted?', '¿Puedo ver cómo he pintado?'),
        l('Ja. Wenn dein Bild fertig ist, zeigt dir ein kurzer Film, wie es Strich für Strich entstanden ist.', 'Yes. When your picture is finished, a short film shows how it grew stroke by stroke.', 'Sí. Cuando el dibujo está terminado, una película corta muestra cómo creció trazo a trazo.'))
    ]
  },
  {
    id: 'spiele',
    label: l('Spiele und Belohnungen', 'Games and rewards', 'Juegos y premios'),
    icon: 'icons/navi/pokal',
    questions: [
      q('mine', l('Wo sind meine Spiele?', 'Where are my games?', '¿Dónde están mis juegos?'),
        l('Unten auf „Spielen“. Holst du in einer Etappe drei Sterne, wird ihr Spiel bei den Minispielen frei.', 'Tap “Play” below. With three stars in a stage, its game opens in the mini games.', 'Abajo, en «Jugar». Con tres estrellas en una etapa, su juego se abre en los minijuegos.'), { tour: 'spiele' }),
      q('playtab', l('Was ist auf der Seite „Spielen“?', 'What is on the “Play” page?', '¿Qué hay en la página «Jugar»?'),
        l('Ganz oben stehen Quiz und Puzzle. Darunter sind die Familien-Spiele, die Abenteuer-Spiele und die Minispiele. Ganz unten ist mein Stall.', 'At the very top are the quiz and the puzzle. Below them are the family games, the adventure games and the mini games. At the very bottom is my stall.', 'Arriba del todo están el quiz y el puzle. Debajo están los juegos en familia, los juegos de aventura y los minijuegos. Abajo del todo está mi establo.'), { tour: 'spiele' }),
      q('freegames', l('Was ist bei den Spielen gratis?', 'What is free among the games?', '¿Qué es gratis entre los juegos?'),
        l('Alle Spiele sind gratis. Such dir eins aus!', 'All the games are free. Pick one!', 'Todos los juegos son gratis. ¡Elige uno!'), { tour: 'spiele' }),
      q('puzzle', l('Wie geht das Puzzle?', 'How does the puzzle work?', '¿Cómo funciona el puzle?'),
        l('Such dir ein Bild aus und wähl die Größe: klein, mittel, groß oder sehr groß. Die Teile liegen oben in einer Reihe. Zieh ein Teil nach unten auf seinen Platz.', 'Pick a picture and choose the size: small, medium, large or very large. The pieces lie in a row at the top. Drag a piece down to its place.', 'Elige una imagen y el tamaño: pequeño, mediano, grande o muy grande. Las piezas están arriba en una fila. Arrastra una pieza hacia abajo a su sitio.'), { tour: 'spiele' }),
      q('puzzlemove', l('Was kann ich mit den Puzzleteilen machen?', 'What can I do with the puzzle pieces?', '¿Qué puedo hacer con las piezas?'),
        l('Bei größeren Puzzles tippst du ein Teil an, dann dreht es sich. Teile, die zusammenpassen, halten wie kleine Magnete zusammen. Hältst du ein Teil lange fest, löst es sich wieder.', 'From “medium” on, tap a piece and it turns. Pieces that fit hold together like little magnets. Hold a piece for a long time and it comes off again.', 'Desde «mediano», toca una pieza y gira. Las piezas que encajan se quedan juntas como pequeños imanes. Si mantienes una pieza, se suelta.')),
      q('puzzlebuttons', l('Was sind die runden Knöpfe beim Puzzle?', 'What are the round buttons in the puzzle?', '¿Qué son los botones redondos del puzle?'),
        l('Unten rechts: Das Gitter zeigt alle Teile auf einmal. Das Auge zeigt das Bild blass im Rahmen. Die Lupe macht die Teile oben größer.', 'At the bottom right: the grid shows all the pieces at once. The eye shows the picture faintly in the frame. The magnifier makes the pieces at the top bigger.', 'Abajo a la derecha: la cuadrícula muestra todas las piezas a la vez. El ojo muestra la imagen pálida en el marco. La lupa agranda las piezas de arriba.')),
      q('puzzlelamby', l('Hilfst du mir beim Puzzle?', 'Will you help me with the puzzle?', '¿Me ayudas con el puzle?'),
        l('Ja. Tipp mich an, dann suche ich ein Teil und lege es. Das letzte Teil gehört immer dir.', 'Yes. Tap me and I look for a piece and place it. The last piece is always yours.', 'Sí. Tócame y busco una pieza y la coloco. La última pieza siempre es tuya.')),
      q('quizhow', l('Wie geht das Quiz?', 'How does the quiz work?', '¿Cómo funciona el quiz?'),
        l('Ihr beantwortet reihum Fragen. Du suchst aus: leicht, mittel, schwer, gemischt oder Fragen aus einem Abenteuer.', 'You answer questions in turns. You choose: easy, medium, hard, mixed or questions from an adventure.', 'Respondéis preguntas por turnos. Eliges: fácil, medio, difícil, mezclado o preguntas de una aventura.'), { tour: 'familie' }),
      q('rules', l('Wo steht, wie ein Spiel geht?', 'Where does it say how a game works?', '¿Dónde pone cómo se juega?'),
        l('Vor jedem Familien-Spiel steht „So geht das Spiel“. Tipp darauf, dann könnt ihr es zusammen lesen.', 'Before every family game there is “How the game works”. Tap it and you can read it together.', 'Antes de cada juego en familia está «Así se juega». Tócalo y lo leéis juntos.')),
      q('big', l('Was sind die großen Spiele?', 'What are the big games?', '¿Qué son los juegos grandes?'),
        l('Für gesammelte Sterne darfst du dir ein großes Spiel aussuchen. Du findest sie unter „Spielen“ bei den Abenteuer-Spielen.', 'For the stars you collect you may pick a big game. You find them under “Play” in the adventure games.', 'Por las estrellas que juntas puedes elegir un juego grande. Están en «Jugar», en los juegos de aventura.'), { tour: 'spiele' }),
      q('family', l('Was sind die Familienspiele?', 'What are the family games?', '¿Qué son los juegos en familia?'),
        l('Spiele für alle zusammen: Quiz, Puzzle, Schafe im Stall, Die Kundschafter, Wer bin ich, Bibel-Bingo, Paare finden, Reihenfolge-Rennen, Wortreise und Bibel-Begriffe.', 'Games for everybody together: the quiz, the puzzle, All Sheep Home, The Good Land, Who am I, Bible bingo, Find the Pairs, the order race, Word Journey and Bible Words.', 'Juegos para todos juntos: el quiz, el puzle, las ovejas a casa, la buena tierra, quién soy, el bingo bíblico, las parejas, la carrera del orden, el viaje de palabras y las palabras de la Biblia.'), { tour: 'familie' }),
      q('wins', l('Wer hat wie oft gewonnen?', 'Who has won how often?', '¿Quién ha ganado cuántas veces?'),
        l('Das steht unter „Spielen“ ganz unten, unter meinem Stall: wer in welchem Spiel wie oft gewonnen hat.', 'You find that under “Play” at the very bottom, below my stall: who has won how often in which game.', 'Está en «Jugar», abajo del todo, debajo de mi establo: quién ha ganado cuántas veces en cada juego.'), { tour: 'statistik' }),
      q('rewards', l('Wo sind meine Belohnungen?', 'Where are my rewards?', '¿Dónde están mis premios?'),
        l('Tipp oben rechts auf dein Bild. Bei „Meine Errungenschaften“ liegen Karten, Pokale, Auszeichnungen und Ausmalbilder.', 'Tap your picture at the top right. In “My achievements” are cards, cups, awards and coloring pictures.', 'Toca tu imagen arriba a la derecha. En «Mis premios» están cartas, copas, medallas y dibujos.'), { tour: 'sammlung' }),
      q('awards', l('Was sind Auszeichnungen?', 'What are awards?', '¿Qué son las medallas?'),
        l('Medaillen für das, was du geschafft hast. Sie liegen bei deinen Belohnungen.', 'Medals for what you have achieved. They are with your rewards.', 'Medallas por lo que has conseguido. Están con tus premios.'), { tour: 'auszeichnungen' }),
      q('gift', l('Bekomme ich auch Geschenke?', 'Do I get presents, too?', '¿También hay regalos?'),
        l('Ja. Für einen goldenen Pokal bekommst du ein Ausmalbild aus diesem Abenteuer geschenkt.', 'Yes. For a golden cup you get a coloring picture from that adventure as a present.', 'Sí. Por una copa de oro te regalan un dibujo de esa aventura para colorear.'), { tour: 'sammlung' })
    ]
  },
  {
    id: 'ich',
    label: l('Ich und Eltern', 'Me and parents', 'Yo y los padres'),
    icon: 'icons/navi/ich',
    questions: [
      q('name', l('Wie ändere ich meinen Namen?', 'How do I change my name?', '¿Cómo cambio mi nombre?'),
        l('Tipp oben rechts auf dein Bild. Dort tippst du auf den Stift neben deinem Namen oder neben deinem Bild.', 'Tap your picture at the top right. There tap the pencil next to your name or your picture.', 'Toca tu imagen arriba a la derecha. Allí toca el lápiz junto a tu nombre o tu imagen.'), { tour: 'ich' }),
      q('language', l('Wie ändere ich die Sprache?', 'How do I change the language?', '¿Cómo cambio el idioma?'), known('language'), { tour: 'sprache' }),
      q('theme', l('Kann ich die Farben ändern?', 'Can I change the colors?', '¿Puedo cambiar los colores?'),
        l('Ja. Tipp oben rechts auf dein Bild und dann auf das Zahnrad. Dort gibt es Tag, Nacht und verschiedene Farben.', 'Yes. Tap your picture at the top right and then the gear. There are day, night and different colors.', 'Sí. Toca tu imagen arriba a la derecha y luego la rueda. Allí hay día, noche y varios colores.'), { tour: 'einstellungen' }),
      q('gear', l('Wo sind die Einstellungen?', 'Where are the settings?', '¿Dónde están los ajustes?'),
        l('Tipp oben rechts auf dein Bild und dann auf das Zahnrad. Dort sind die Sprache, die Farben und der Knopf für die Eltern.', 'Tap your picture at the top right and then the gear. There you find the language, the colors and the button for parents.', 'Toca tu imagen arriba a la derecha y luego la rueda. Allí están el idioma, los colores y el botón para los padres.'), { tour: 'einstellungen' }),
      q('quieter', l('Wie mache ich den Ton leiser?', 'How do I make the sound softer?', '¿Cómo bajo el sonido?'),
        l('Im Abenteuer gibt es oben den Ton-Knopf. Wie laut ich bin, stellst du in meinem Stall ein: Tipp dort auf den runden Knopf.', 'In an adventure there is the sound button at the top. How loud I am you set in my stall: tap the round button there.', 'En una aventura está arriba el botón del sonido. Mi volumen lo ajustas en mi establo: toca allí el botón redondo.'), { tour: 'stall' }),
      q('journal', l('Was ist das Dankbuch?', 'What is the thank-you book?', '¿Qué es el libro de gratitud?'),
        l('Darin schreibst oder malst du, wofür du dankbar bist. Es bleibt auf deinem Gerät.', 'In it you write or draw what you are thankful for. It stays on your device.', 'En él escribes o dibujas de qué das gracias. Se queda en tu aparato.'), { tour: 'dankbuch' }),
      q('voices', l('Kann Oma mir vorlesen?', 'Can grandma read to me?', '¿Puede leerme la abuela?'),
        l('Ja. Deine Familie kann eine Geschichte einsprechen, und du hörst sie bei der Gute-Nacht-Geschichte. Das richten die Eltern ein.', 'Yes. Your family can record a story, and you hear it with the good-night story. Your parents set it up.', 'Sí. Tu familia puede grabar un cuento y lo escuchas por la noche. Lo preparan los padres.')),
      q('parents', l('Was ist der Knopf „Eltern“?', 'What is the “Parents” button?', '¿Qué es el botón «Padres»?'),
        l('Der ist für Mama und Papa. Vor den wichtigen Sachen kommt eine kleine Aufgabe, die nur Erwachsene lösen.', 'That one is for mum and dad. Before the important things comes a little task that only grown-ups solve.', 'Es para mamá y papá. Antes de las cosas importantes hay una pequeña tarea que solo resuelven los adultos.')),
      q('whatinme', l('Was ist bei „Ich“?', 'What is in “Me”?', '¿Qué hay en «Yo»?'),
        l('Dein Bild und dein Name, deine Belohnungen, dein Dankbuch und das Zahnrad für die Einstellungen.', 'Your picture and your name, your rewards, your thank-you book and the gear for the settings.', 'Tu imagen y tu nombre, tus premios, tu libro de gratitud y la rueda de los ajustes.'), { tour: 'ich' })
    ]
  },
  {
    id: 'plus',
    label: l('Lamby Plus', 'Lamby Plus', 'Lamby Plus'),
    icon: 'icons/navi/plus',
    questions: [
      q('plus', l('Was ist Lamby Plus?', 'What is Lamby Plus?', '¿Qué es Lamby Plus?'),
        l('Mit Plus ist die ganze App offen: alle Abenteuer, alle Familien-Spiele, alle Malbücher, die Bücher zum Anhören und Gute Nacht. Plus kaufen Erwachsene.', 'With Plus the whole app is open: all adventures, all family games, all coloring books, the books to listen to and good night. Grown-ups buy Plus.', 'Con Plus toda la app está abierta: todas las aventuras, todos los juegos en familia, todos los libros para colorear, los libros para escuchar y buenas noches. Plus lo compran los adultos.')),
      q('plusgets', l('Was bekomme ich mit Plus?', 'What do I get with Plus?', '¿Qué hay con Plus?'),
        l('Alle Abenteuer mit ihren Karten, alle Bilder der Malbücher, 36 Farben, eigene Farben und Glitzerstifte, die Bücher zum Anhören, Gute Nacht mit allen Geschichten und alle Familien-Spiele.', 'All adventures with their cards, every picture of the coloring books, 36 colors, your own colors and glitter pens, the books to listen to, good night with all stories and all family games.', 'Todas las aventuras con sus cartas, todos los dibujos, 36 colores, colores propios y lápices con brillo, los libros para escuchar, buenas noches con todas las historias y todos los juegos en familia.')),
      q('plusfree', l('Was ist ohne Plus gratis?', 'What is free without Plus?', '¿Qué es gratis sin Plus?'),
        l('Alle Geschichten zum Selberlesen, vier Abenteuer, die Mal-App mit zwölf Farben, das Puzzle, das erste Quiz und deine Sterne.', 'All stories to read yourself, four adventures, the painting app with twelve colors, the puzzle, the first quiz and your stars.', 'Todas las historias para leer, cuatro aventuras, la app de pintar con doce colores, el puzle, el primer quiz y tus estrellas.')),
      q('plushow', l('Wie bekommt man Plus?', 'How do you get Plus?', '¿Cómo se consigue Plus?'),
        l('Das machen Mama oder Papa: oben rechts auf das Bild, dann auf Lamby Plus. Es kostet Geld, vorher kommt eine Aufgabe für Erwachsene, und man kann es wieder beenden.', 'Mum or dad do that: your picture at the top right, then Lamby Plus. It costs money, first there is a task for grown-ups, and it can be ended again.', 'Lo hacen mamá o papá: la imagen de arriba a la derecha y luego Lamby Plus. Cuesta dinero, antes hay una tarea para adultos y se puede terminar.')),
      // the free time (9.12.2026): offered only while it runs (`during`), and only once the answer is recorded
      q('freetime', l('Warum ist gerade alles gratis?', 'Why is everything free right now?', '¿Por qué todo es gratis ahora?'),
        l('Zum Start ist alles offen, bis zum 28. Februar. Danach gehört vieles wieder zu Plus. Was du gemalt hast, siehst du immer.', 'At the start everything is open until the 28th of February. After that, a lot belongs to Plus again. What you have painted, you can always look at.', 'Al empezar todo está abierto hasta el 28 de febrero. Después, mucho vuelve a ser de Plus. Lo que has pintado, siempre lo puedes ver.'), { fresh: true, during: true }),
      q('plusprice', l('Was kostet Plus?', 'What does Plus cost?', '¿Cuánto cuesta Plus?'),
        l('Das hängt vom Land ab. Mama oder Papa sehen den Preis auf der Seite von Lamby Plus: Dort tippen sie auf „Preise ansehen“. Manchmal gibt es eine Sonderaktion.', 'That depends on the country. Mum or dad see the price on the Lamby Plus page: there they tap “Show prices”. Sometimes there is a special offer.', 'Depende del país. Mamá o papá ven el precio en la página de Lamby Plus: allí tocan «Ver precios». A veces hay una oferta especial.')),
      q('plusfamily', l('Gibt es Plus für die ganze Familie?', 'Is there Plus for the whole family?', '¿Hay Plus para toda la familia?'),
        l('Ja, auf iPhone und iPad. Ein Kauf gilt für bis zu fünf Personen, über die Familienfreigabe. Das richten die Eltern ein.', 'Yes, on iPhone and iPad. One purchase counts for up to five people, through Family Sharing. Your parents set it up.', 'Sí, en iPhone y iPad. Una compra vale para hasta cinco personas, con «En familia». Lo preparan los padres.')),
      q('pluscancel', l('Kann man Plus wieder beenden?', 'Can Plus be ended again?', '¿Se puede terminar Plus?'),
        l('Ja, jederzeit. Das machen die Eltern im Store bei „Abo verwalten“. Einzeln gekaufte Bücher bleiben.', 'Yes, any time. Your parents do that in the store under “Manage subscription”. Books bought one by one stay.', 'Sí, cuando quieran. Los padres lo hacen en la tienda, en «Gestionar suscripción». Los libros comprados sueltos se quedan.')),
      q('single', l('Kann man Bücher einzeln kaufen?', 'Can you buy single books?', '¿Se pueden comprar libros sueltos?'),
        l('Ja, manche Bücher können Erwachsene einzeln kaufen. Das geht in meiner Bibliothek bei „Für Eltern“.', 'Yes, grown-ups can buy some books one by one. That works in my library under “For parents”.', 'Sí, algunos libros los pueden comprar los adultos sueltos. Se hace en mi biblioteca, en «Para los padres».'), { tour: 'buch' })
    ]
  },
  {
    id: 'lambi',
    label: l('Über Lamby', 'About Lamby', 'Sobre Lamby'),
    icon: 'maskottchen/neu/sitzen',
    questions: [
      q('who', l('Wer bist du?', 'Who are you?', '¿Quién eres?'), known('who')),
      // Anton 5.12.2026: she is somebody, with things she likes
      q('hobby', l('Was machst du gern?', 'What do you like doing?', '¿Qué te gusta hacer?'),
        l('Malen, Geschichten hören, Verstecken spielen und Purzelbäume. Und manchmal ein Nickerchen.', 'Painting, listening to stories, hide and seek and somersaults. And now and then a little nap.', 'Pintar, escuchar historias, jugar al escondite y dar volteretas. Y a veces una siesta.')),
      q('paintself', l('Malst du gern?', 'Do you like painting?', '¿Te gusta pintar?'),
        l('Oh ja! Nur den Stift mit den Hufen zu halten, ist gar nicht so leicht.', 'Oh yes! Only holding the pencil with my hooves is not so easy.', '¡Sí! Pero sujetar el lápiz con las pezuñas no es nada fácil.'), { tour: 'malen' }),
      q('readself', l('Magst du Geschichten?', 'Do you like stories?', '¿Te gustan las historias?'),
        l('Sehr! Wenn jemand vorliest, lege ich mich hin und stelle die Ohren auf.', 'Very much! When somebody reads aloud, I lie down and prick up my ears.', '¡Mucho! Cuando alguien lee en voz alta, me tumbo y levanto las orejas.')),
      q('favstory', l('Was ist deine Lieblingsgeschichte?', 'What is your favorite story?', '¿Cuál es tu historia favorita?'),
        l('Die vom verlorenen Schaf. Der Hirte sucht, bis er es findet, und dann freut er sich. Sie steht in der Bibel, bei Lukas 15.', 'The one about the lost sheep. The shepherd looks until he finds it, and then he is glad. It is in the Bible, in Luke 15.', 'La de la oveja perdida. El pastor la busca hasta que la encuentra y se alegra. Está en la Biblia, en Lucas 15.')),
      q('food', l('Was isst du gern?', 'What do you like to eat?', '¿Qué te gusta comer?'),
        l('Äpfel mag ich sehr. Und ganz frisches Gras.', 'I like apples very much. And very fresh grass.', 'Me gustan mucho las manzanas. Y la hierba muy fresca.')),
      q('favcolor', l('Was ist deine Lieblingsfarbe?', 'What is your favorite color?', '¿Cuál es tu color favorito?'),
        l('Gelb. So wie meine Krone.', 'Yellow. Just like my crown.', 'El amarillo. Como mi corona.')),
      q('bed', l('Wo schläfst du?', 'Where do you sleep?', '¿Dónde duermes?'),
        l('In meinem Stall. Da ist es warm und still.', 'In my stall. It is warm and quiet there.', 'En mi establo. Allí se está calentito y tranquilo.')),
      q('tricks', l('Kannst du Kunststücke?', 'Can you do tricks?', '¿Sabes hacer trucos?'),
        l('Ja! Purzelbaum, Drehen, hoch springen und tanzen. Willst du eins sehen?', 'Yes! Somersault, turning, jumping high and dancing. Would you like to see one?', '¡Sí! Voltereta, vueltas, saltos altos y bailes. ¿Quieres ver uno?'), { trick: true }),
      q('hold', l('Kann ich dich streicheln?', 'Can I stroke you?', '¿Puedo acariciarte?'),
        l('Oh ja! Fahr mit dem Finger über mich, hin und her. Oder tipp mich dreimal schnell an.', 'Oh yes! Move your finger over me, back and forth. Or tap me three times quickly.', '¡Sí! Pasa el dedo por encima de mí, de un lado a otro. O tócame tres veces seguidas.')),
      q('can', l('Was kannst du alles?', 'What can you do?', '¿Qué sabes hacer?'),
        l('Ich erkläre dir die App und zeige dir die Wege. Und wir können zusammen malen, spielen und Abenteuer erleben.', 'I explain the app and show you the ways. And we can paint, play and have adventures together.', 'Te explico la app y te enseño los caminos. Y podemos pintar, jugar y vivir aventuras juntos.')),
      q('wait', l('Kommst du mit mir?', 'Will you come with me?', '¿Vienes conmigo?'),
        l('Ja! Tipp mich an und dann auf „Komm mit“. Dann laufe ich mit dir durch die App. Mit „Bleib hier“ warte ich wieder auf der Startseite.', 'Yes! Tap me and then “Come along”. Then I walk through the app with you. With “Stay here” I wait on the start page again.', '¡Sí! Tócame y luego «Ven conmigo». Entonces paseo contigo por la app. Con «Quédate aquí» vuelvo a esperar en el inicio.')),
      q('stall', l('Wie schicke ich dich weg?', 'How do I send you away?', '¿Cómo te mando a descansar?'),
        l('Tipp mich an und dann auf „Geh zum Stall“. Zurückholen kannst du mich unter „Spielen“, ganz unten in meinem Stall.', 'Tap me and then “Go to your stall”. You can call me back under “Play”, at the very bottom in my stall.', 'Tócame y luego «Vete al establo». Puedes volver a llamarme en «Jugar», abajo del todo, en mi establo.'), { tour: 'stall' }),
      // what is new since 6.12.2026: she plays along, gives tips, eats her carrot, paints a field, sleeps at the good-night story
      q('playalong', l('Spielst du mit mir?', 'Will you play with me?', '¿Juegas conmigo?'),
        l('Ja! Bei Paare finden, Quiz, Schafe im Stall, den Kundschaftern, Reihenfolge-Rennen und Wortreise tippst du bei den Figuren auf mich. Dann spiele ich gegen dich.', 'Yes! In Find the Pairs, the quiz, All Sheep Home, The Good Land, the order race and Word Journey, tap me where the figures are. Then I play against you.', '¡Sí! En las parejas, el quiz, las ovejas a casa, la buena tierra, la carrera del orden y el viaje de palabras, tócame donde están las figuras. Entonces juego contra ti.'), { tour: 'familie' }),
      q('level', l('Wie gut spielst du?', 'How well do you play?', '¿Qué tal juegas?'),
        l('Das suchst du aus: leicht, mittel oder stark. Bei „Wie ich“ spiele ich ungefähr so gut wie du.', 'You choose that: easy, medium or strong. With “Like me” I play about as well as you.', 'Eso lo eliges tú: fácil, medio o fuerte. Con «Como yo» juego más o menos como tú.')),
      q('tip', l('Hilfst du mir im Spiel?', 'Will you help me in a game?', '¿Me ayudas en un juego?'),
        l('Ja. Bei Paare finden, beim Reihenfolge-Rennen und beim Bibel-Bingo tippst du auf mein Bild neben den Spielern. Dreimal in jeder Runde gebe ich dir einen Tipp.', 'Yes. In Find the Pairs, in the order race and in Bible bingo, tap my picture next to the players. Three times in every round I give you a tip.', 'Sí. En las parejas, en la carrera del orden y en el bingo bíblico, toca mi imagen junto a los jugadores. Tres veces por ronda te doy una pista.')),
      q('feed', l('Kann ich dich füttern?', 'Can I feed you?', '¿Puedo darte de comer?'),
        l('Ja! Tipp in meinem Stall auf die kleine Möhre. Dann komme ich, fresse und gehe wieder hinaus. Eine Möhre gibt es pro Stunde.', 'Yes! In my stall, tap the small carrot. Then I come, eat and go out again. There is one carrot an hour.', '¡Sí! En mi establo toca la zanahoria pequeña. Entonces vengo, como y vuelvo a salir. Hay una zanahoria por hora.'), { tour: 'stall' }),
      q('paintfield', l('Malst du ein Feld für mich?', 'Will you paint a field for me?', '¿Pintas un campo por mí?'),
        l('Ja. Im Malbuch tippst du mich an und dann auf „Mal ein Feld für mich“. Dann male ich ein kleines Feld in deiner Farbe aus.', 'Yes. In a coloring book, tap me and then “Paint a field for me”. Then I paint a small field in your color.', 'Sí. En un libro para colorear, tócame y luego «Pinta un campo por mí». Entonces pinto un campo pequeño con tu color.')),
      q('sleep', l('Was machst du bei der Gute-Nacht-Geschichte?', 'What do you do during the good-night story?', '¿Qué haces en el cuento de buenas noches?'),
        l('Ich lege mich dazu und höre zu. Dann gähne ich und schlafe ein.', 'I lie down and listen. Then I yawn and fall asleep.', 'Me tumbo y escucho. Luego bostezo y me duermo.'), { tour: 'gutenacht' }),
      q('parentlambi', l('Was können Eltern bei dir einstellen?', 'What can parents set about you?', '¿Qué pueden ajustar los padres sobre ti?'),
        l('Im Eltern-Bereich bestimmen Mama und Papa, ob ich mitspielen darf und wie stark ich höchstens spiele.', 'In the parents’ area mum and dad decide whether I may play along and how strong I may play at most.', 'En la zona de padres, mamá y papá deciden si puedo jugar y con qué fuerza como máximo.')),
      q('real', l('Bist du echt?', 'Are you real?', '¿Eres de verdad?'),
        l('Ich bin ein Lamm aus der App, keine echte Person. Ich höre dich nicht und schicke nichts ins Internet. Ich sage nur Sätze, die für mich aufgenommen wurden.', 'I am a lamb from the app, not a real person. I cannot hear you and I send nothing to the internet. I only say sentences that were recorded for me.', 'Soy un corderito de la app, no una persona de verdad. No te oigo y no envío nada a internet. Solo digo frases que se grabaron para mí.')),
      q('hear', l('Warum höre ich dich nicht?', 'Why can I not hear you?', '¿Por qué no te oigo?'),
        l('Beim Start bin ich still. Tipp mich an und dann auf „Ton an“. Prüf auch, ob dein Gerät leise gestellt ist.', 'I am quiet when the app starts. Tap me and then “Sound on”. Also check whether your device is turned down.', 'Al abrir la app estoy callada. Tócame y luego «Con sonido». Mira también si tu aparato está en silencio.')),
      q('off', l('Kann ich dich ausschalten?', 'Can I switch you off?', '¿Puedo apagarte?'),
        l('Ja. In meinem Stall tippst du auf den runden Knopf. Dort stellst du ein, wie aktiv ich bin. Bei „Inaktiv“ bin ich nicht da.', 'Yes. In my stall tap the round button. There you set how active I am. With “Inactive” I am not there.', 'Sí. En mi establo toca el botón redondo. Allí ajustas lo activa que estoy. Con «Inactiva» no estoy.'), { tour: 'stall' }),
      q('explainall', l('Kannst du jede Seite erklären?', 'Can you explain every page?', '¿Puedes explicar cada página?'),
        l('Ja. Tipp mich an und dann auf „Erklär mir diese Seite“. Dann zeige ich dir jeden Knopf und sage, was er macht.', 'Yes. Tap me and then “Explain this page”. Then I show you every button and say what it does.', 'Sí. Tócame y luego «Explícame esta página». Entonces te enseño cada botón y digo qué hace.')),
      q('tutorialq', l('Zeigst du mir die ganze App?', 'Will you show me the whole app?', '¿Me enseñas toda la app?'),
        l('Ja, mit einem Rundgang. Tipp mich an, dann auf „Ich habe eine Frage“. Ganz unten steht das Tutorial. Dann gehe ich mit dir durch jede Seite.', 'Yes, with a tour. Tap me, then “I have a question”. At the very bottom is the tutorial. Then I go through every page with you.', 'Sí, con un recorrido. Tócame y luego «Tengo una pregunta». Abajo del todo está el tutorial. Entonces recorro contigo cada página.'))
    ]
  }
]

export const areaOf = (id: AreaId): Area => HELP.find((a) => a.id === id)!

/** The questions of a part that can be asked in this language: a fresh one only once its answer is recorded. */
export const helpQuestions = (area: Area, lang: LambiLang): Question[] =>
  area.questions.filter((item) => (!item.fresh || heard(item.a[lang], lang)) && (!item.during || isFreeTime()))

/** The part of the app a screen belongs to: its questions are shown first. */
export function areaForPage(route: string): AreaId | null {
  if (route === 'app-main') return 'start'
  if (route === 'app-coloring') return 'malen'
  if (route === 'app-profile' || route === 'app-settings') return 'ich'
  if (route === 'app-plus') return 'plus'
  if (route.startsWith('app-adventure')) return 'abenteuer'
  if (route.startsWith('app-family') || route.startsWith('app-game') || route === 'app-big-game' || route === 'app-collection') return 'spiele'
  if (['app-read', 'app-library', 'app-my-books', 'app-library-book', 'app-coloring-books', 'app-all-books', 'app-series', 'app-book', 'app-reader', 'app-book-read', 'app-book-preview', 'app-goodnight'].includes(route)) return 'lesen'
  return null
}

/** What can be done together. Before it begins he says that he is glad to (`say`), and only then he goes. */
export type TogetherId = 'paint' | 'adventure' | 'story' | 'night' | 'memory' | 'quiz' | 'order' | 'wortreise' | 'puzzle' | 'tag' | 'hide' | 'treasure' | 'trick' | 'verse'
export interface Together {
  id: TogetherId
  label: L3<string>
  icon: string
  /** With Lamby himself (a game with him), a family game in which she sits at the table, or something in the app. */
  group: 'lambi' | 'games' | 'app'
  say: L3<string>
}
const t = (id: TogetherId, group: Together['group'], icon: string, label: L3<string>, say: L3<string>): Together => ({ id, group, icon, label, say })

export const TOGETHER: Together[] = [
  t('paint', 'app', 'icons/navi/malen', l('Malen', 'Paint', 'Pintar'),
    l('Oh ja, lass uns zusammen malen! Nehmen wir ein leeres Blatt oder ein Buch?', 'Oh yes, let us paint together! Shall we take an empty sheet or a book?', '¡Sí, vamos a pintar juntos! ¿Una hoja en blanco o un libro?')),
  t('adventure', 'app', 'icons/navi/abenteuer', l('Abenteuer', 'Adventure', 'Aventura'),
    l('Okay, lass uns zusammen ein Abenteuer erleben! Ich komme mit.', 'Okay, let us have an adventure together! I am coming with you.', '¡Vale, vamos a vivir una aventura juntos! Voy contigo.')),
  t('story', 'app', 'icons/navi/lesen', l('Geschichte', 'Story', 'Historia'),
    l('Gern! Lass uns zusammen eine Geschichte aussuchen. Komm mit.', 'I would love to! Let us choose a story together. Come with me.', '¡Con gusto! Vamos a elegir una historia juntos. Ven.')),
  t('night', 'app', 'maskottchen/neu/schlafen', l('Gute Nacht', 'Good night', 'Buenas noches'),
    l('Okay, machen wir es uns gemütlich. Ich zeige dir die Gute-Nacht-Geschichte.', 'Okay, let us get cosy. I will show you the good-night story.', 'Vale, pongámonos cómodos. Te enseño el cuento de buenas noches.')),
  // the family games in which she plays against the child (Anton 6.12.2026: they belong in this window); she is the second player there
  t('memory', 'games', 'familie/symbole/memory', l('Paare finden', 'Find the Pairs', 'Parejas'),
    l('Au ja, wir spielen Paare finden!', 'Hooray, let us play Find the Pairs!', '¡Bien, vamos a jugar a las parejas!')),
  t('quiz', 'games', 'familie/symbole/quiz', l('Quiz', 'Quiz', 'Quiz'),
    l('Au ja, wir spielen das Quiz!', 'Hooray, let us play the quiz!', '¡Bien, vamos a jugar al quiz!')),
  t('order', 'games', 'familie/symbole/order', l('Reihenfolge', 'Order race', 'Orden'),
    l('Au ja, wir spielen das Reihenfolge-Rennen!', 'Hooray, let us play the order race!', '¡Bien, vamos a jugar a la carrera del orden!')),
  t('wortreise', 'games', 'familie/symbole/wortreise', l('Wortreise', 'Word Journey', 'Palabras'),
    l('Au ja, wir spielen Wortreise!', 'Hooray, let us play Word Journey!', '¡Bien, vamos a jugar al viaje de palabras!')),
  t('puzzle', 'games', 'familie/symbole/puzzle-3', l('Puzzle', 'Puzzle', 'Puzle'),
    l('Los geht’s! Ich komme mit.', 'Here we go! I am coming with you.', '¡Vamos! Yo voy contigo.')),
  t('tag', 'lambi', 'maskottchen/neu/huepf-2', l('Fangen', 'Tag', 'Pillar'),
    l('Au ja, lass uns Fangen spielen!', 'Hooray, let us play tag!', '¡Bien, vamos a jugar a pillar!')),
  t('hide', 'lambi', 'maskottchen/neu/blick', l('Verstecken', 'Hide and seek', 'Escondite'),
    l('Au ja, lass uns Verstecken spielen!', 'Hooray, let us play hide and seek!', '¡Bien, vamos a jugar al escondite!')),
  t('treasure', 'lambi', 'maskottchen/schatz/gloeckchen', l('Schatzsuche', 'Treasure hunt', 'Tesoro'),
    l('Super, wir suchen zusammen einen Schatz!', 'Great, we will look for a treasure together!', '¡Genial, buscaremos un tesoro juntos!')),
  t('trick', 'lambi', 'maskottchen/neu/freuen', l('Kunststück', 'Trick', 'Truco'),
    l('Pass auf: Purzelbaum!', 'Watch this: a somersault!', '¡Mira: una voltereta!')),
  t('verse', 'lambi', 'maskottchen/neu/denken', l('Merkvers', 'Memory verse', 'Versículo'),
    l('Gern, lass uns zusammen den Merkvers üben.', 'Gladly, let us practise the memory verse together.', 'Con gusto, vamos a practicar el versículo juntos.'))
]

/** After "free sheet or book" was chosen: he says so and then goes. */
export const PAINT_GO: Record<'free' | 'book', L3<string>> = {
  free: l('Super, ein leeres Blatt! Komm, ich zeige dir, wo es ist.', 'Super, an empty sheet! Come, I will show you where it is.', '¡Genial, una hoja en blanco! Ven, te enseño dónde está.'),
  book: l('Super, ein Buch! Komm, wir gehen zusammen hin.', 'Super, a book! Come, we will go there together.', '¡Genial, un libro! Ven, vamos juntos.')
}

export const HELP_UI: L3<{ greet: string; ask: string; together: string; askTitle: string; togetherTitle: string; withLambi: string; withGames: string; inApp: string; more: string; other: string; tutorial: string; menuMore: string; roundAsk: string; roundExplain: string; roundTour: string; waitHere: string; goOn: string; waiting: string; coming: string }> = {
  de: { greet: 'Was möchtest du?', ask: 'Ich habe eine Frage', together: 'Zusammen etwas machen', askTitle: 'Was möchtest du wissen?', togetherTitle: 'Was machen wir zusammen?', withLambi: 'Mit Lamby spielen', withGames: 'Familien-Spiele mit Lamby', inApp: 'Zusammen in der App', more: 'Mehr Fragen', other: 'Andere Themen', tutorial: 'Tutorial: Lamby zeigt dir alles', menuMore: 'Mehr …', roundAsk: 'Fragen', roundExplain: 'Erklären', roundTour: 'Rundgang', waitHere: 'Bleib hier', goOn: 'Komm mit', waiting: 'Okay, ich warte auf der Startseite.', coming: 'Juhu, ich komme mit!' },
  en: { greet: 'What would you like?', ask: 'I have a question', together: 'Do something together', askTitle: 'What would you like to know?', togetherTitle: 'What shall we do together?', withLambi: 'Play with Lamby', withGames: 'Family games with Lamby', inApp: 'Together in the app', more: 'More questions', other: 'Other topics', tutorial: 'Tutorial: Lamby shows you everything', menuMore: 'More …', roundAsk: 'Questions', roundExplain: 'Explain', roundTour: 'Tour', waitHere: 'Stay here', goOn: 'Come along', waiting: 'Okay, I will wait on the start page.', coming: 'Yay, I am coming with you!' },
  es: { greet: '¿Qué te gustaría?', ask: 'Tengo una pregunta', together: 'Hacer algo juntos', askTitle: '¿Qué quieres saber?', togetherTitle: '¿Qué hacemos juntos?', withLambi: 'Jugar con Lamby', withGames: 'Juegos en familia con Lamby', inApp: 'Juntos en la app', more: 'Más preguntas', other: 'Otros temas', tutorial: 'Tutorial: Lamby te lo enseña todo', menuMore: 'Más …', roundAsk: 'Preguntas', roundExplain: 'Explicar', roundTour: 'Recorrido', waitHere: 'Quédate aquí', goOn: 'Ven conmigo', waiting: 'Vale, te espero en el inicio.', coming: '¡Bien, voy contigo!' }
}
