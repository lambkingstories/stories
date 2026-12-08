/**
 * What can be asked of Lamby about the app, and what a child can do together with him (Anton 4.12.2026: "Lamby can explain the whole app, you can ask about every
 * function; the menu has to be easy to understand, and asking and doing something together have to be clearly apart. When something is chosen, Lamby first says
 * 'okay, let us paint together' and only then goes"). Questions are buttons only, the answers are fixed lines with recordings: nothing is typed, nothing is sent.
 * Every answer says only what the app really does (see the page "What can LambKing do?"): change them together.
 */
import { FAQ, type LambiLang, type TourId } from './lambiTalk'
import { heard } from '@/utils/lambiFresh'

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
}
export type AreaId = 'start' | 'lesen' | 'abenteuer' | 'malen' | 'spiele' | 'ich' | 'plus' | 'lambi'
export interface Area {
  id: AreaId
  label: L3<string>
  /** The painted picture of the button (in `public/images/`, without `.webp`). */
  icon: string
  questions: Question[]
}

const q = (id: string, ask: L3<string>, a: L3<string>, more: Pick<Question, 'tour' | 'trick' | 'fresh'> = {}): Question => ({ id, q: ask, a, ...more })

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
        l('Unten sind sechs Knöpfe: Start, Lesen, Abenteuer, Malen, Spielen und Ich. Du kannst auch mit dem Finger zur Seite wischen.', 'Below are six buttons: Start, Read, Adventures, Paint, Play and Me. You can also swipe sideways with your finger.', 'Abajo hay seis botones: Inicio, Leer, Aventuras, Pintar, Jugar y Yo. También puedes deslizar el dedo a un lado.')),
      q('goon', l('Wo habe ich aufgehört?', 'Where did I stop?', '¿Dónde lo dejé?'),
        l('Auf der Startseite merkt sich die App, wo du warst. Tipp dort auf die Kachel, und du machst weiter.', 'The start page remembers where you were. Tap the tile there and go on.', 'La página de inicio recuerda dónde estabas. Toca el mosaico y sigue.'), { tour: 'start' })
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
        l('Geh auf „Lesen“ und dann auf „Bücher“. Ich zeige es dir gern.', 'Go to “Read” and then to “Books”. I am happy to show you.', 'Ve a «Leer» y luego a «Libros». Te lo enseño con gusto.'), { tour: 'buch' }),
      q('aloud', l('Kann die App mir vorlesen?', 'Can the app read to me?', '¿La app puede leerme?'),
        l('Ja. In den Abenteuern tippst du auf „Vorlesen“. In Büchern gibt es „Anhören“ mit Lamby Plus. Selber lesen ist immer gratis.', 'Yes. In the adventures tap “Read aloud”. In books there is “Listen” with Lamby Plus. Reading yourself is always free.', 'Sí. En las aventuras toca «Leer en voz alta». En los libros hay «Escuchar» con Lamby Plus. Leer tú mismo siempre es gratis.')),
      q('letters', l('Kann ich die Buchstaben größer machen?', 'Can I make the letters bigger?', '¿Puedo agrandar las letras?'),
        l('Ja. Beim Lesen eines Buchs gibt es Knöpfe für die Schriftgröße.', 'Yes. While reading a book there are buttons for the size of the letters.', 'Sí. Al leer un libro hay botones para el tamaño de la letra.')),
      q('night', l('Was ist die Gute-Nacht-Geschichte?', 'What is the good-night story?', '¿Qué es el cuento de buenas noches?'),
        l('Du suchst eine Geschichte aus und stellst ein, wie lange sie läuft. Die App liest vor, es wird dunkel, und sie hört von selbst auf.', 'You pick a story and choose how long it runs. The app reads it, the screen gets dark, and it stops by itself.', 'Eliges un cuento y cuánto dura. La app lo lee, la pantalla se oscurece y se para sola.'), { tour: 'gutenacht' }),
      q('jesus', l('Wo erfahre ich etwas über Jesus?', 'Where can I find out about Jesus?', '¿Dónde conozco a Jesús?'),
        l('Bei den Abenteuern gibt es „Wer ist Jesus?“. Dort erfährst du Schritt für Schritt, wer er ist.', 'With the adventures you find “Who is Jesus?”. There you find out step by step who he is.', 'En las aventuras está «¿Quién es Jesús?». Allí lo descubres paso a paso.'), { tour: 'jesus' })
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
        l('Dann tipp auf „Hilfe“ oder mach ohne das Spiel weiter. Du kannst es später noch einmal probieren.', 'Then tap “Help” or go on without the game. You can try it again later.', 'Toca «Ayuda» o sigue sin el juego. Puedes probar otra vez más tarde.')),
      q('offline', l('Geht das auch ohne Internet?', 'Does it work without internet?', '¿Funciona sin internet?'),
        l('Ja. Wenn du ein Abenteuer einmal geöffnet hast, läuft es auch ohne Internet.', 'Yes. Once you have opened an adventure, it works without internet, too.', 'Sí. Cuando has abierto una aventura una vez, funciona también sin internet.')),
      q('free', l('Welche Abenteuer sind gratis?', 'Which adventures are free?', '¿Qué aventuras son gratis?'),
        l('Adam und Eva, Noah, Weihnachten und Ostern sind ganz gratis. Die anderen gehören zu Lamby Plus.', 'Adam and Eve, Noah, Christmas and Easter are completely free. The others belong to Lamby Plus.', 'Adán y Eva, Noé, Navidad y Pascua son gratis del todo. Las demás son de Lamby Plus.'), { tour: 'abenteuer' })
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
        l('Ja, von selbst. Unter „Malen“ findest du es bei „Zuletzt gemalt“ und kannst weitermalen.', 'Yes, by itself. Under “Paint” you find it with your latest pictures and can go on.', 'Sí, solo. En «Pintar» está entre tus últimos dibujos y puedes seguir.'), { tour: 'meinebilder' }),
      q('hang', l('Was ist die Ausstellung?', 'What is the exhibition?', '¿Qué es la exposición?'),
        l('Dort hängst du drei deiner Bilder auf, die dir am besten gefallen.', 'There you hang up the three pictures you like best.', 'Allí cuelgas los tres dibujos que más te gustan.'), { tour: 'ausstellung' }),
      q('photo', l('Kann ich ein eigenes Bild ausmalen?', 'Can I color my own picture?', '¿Puedo colorear mi propia imagen?'),
        l('Ja. Unter „Malen“ gibt es „Eigenes Bild“. Damit holst du ein Bild von deinem Gerät.', 'Yes. Under “Paint” there is “Own picture”. With it you open a picture from your device.', 'Sí. En «Pintar» está «Imagen propia». Con eso abres una imagen de tu aparato.'), { tour: 'foto' }),
      q('books', l('Was sind Malbücher?', 'What are coloring books?', '¿Qué son los libros para colorear?'),
        l('Ganze Bücher mit Bibelgeschichten zum Ausmalen. Der erste Band ist gratis.', 'Whole books with Bible stories to color in. The first one is free.', 'Libros enteros con historias de la Biblia para colorear. El primero es gratis.'), { tour: 'malbuch' }),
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
        l('Dort sind alle deine Spiele: Familien-Spiele, Abenteuer-Spiele und Minispiele. Ganz unten ist mein Stall.', 'All your games are there: family games, adventure games and mini games. At the very bottom is my stall.', 'Allí están todos tus juegos: juegos de aventura, minijuegos y juegos en familia. Abajo del todo está mi establo.'), { tour: 'spiele' }),
      q('big', l('Was sind die großen Spiele?', 'What are the big games?', '¿Qué son los juegos grandes?'),
        l('Für gesammelte Sterne darfst du dir ein großes Spiel aussuchen. Du findest sie unter „Spielen“ bei den Abenteuer-Spielen.', 'For the stars you collect you may pick a big game. You find them under “Play” in the adventure games.', 'Por las estrellas que juntas puedes elegir un juego grande. Están en «Jugar», en los juegos de aventura.'), { tour: 'spiele' }),
      q('family', l('Was sind die Familienspiele?', 'What are the family games?', '¿Qué son los juegos en familia?'),
        l('Spiele für alle zusammen, zum Beispiel Quiz, Wer bin ich, Bibel-Bingo und Paare finden.', 'Games for everybody together, like the quiz, Who am I, Bible bingo and Find the Pairs.', 'Juegos para todos juntos, como el quiz, quién soy, el bingo bíblico y las parejas.'), { tour: 'familie' }),
      q('wins', l('Wer hat wie oft gewonnen?', 'Who has won how often?', '¿Quién ha ganado cuántas veces?'),
        l('Das steht unter „Spielen“ ganz unten, unter meinem Stall: wer in welchem Spiel wie oft gewonnen hat.', 'You find that under “Play” at the very bottom, below my stall: who has won how often in which game.', 'Está en «Jugar», abajo del todo, debajo de mi establo: quién ha ganado cuántas veces en cada juego.'), { tour: 'statistik' }),
      q('rewards', l('Wo sind meine Belohnungen?', 'Where are my rewards?', '¿Dónde están mis premios?'),
        l('Unter „Ich“ bei „Meine Errungenschaften“: Karten, Pokale, Auszeichnungen und Ausmalbilder.', 'Under “Me” in “My achievements”: cards, cups, awards and coloring pictures.', 'En «Yo», en «Mis premios»: cartas, copas, medallas y dibujos.'), { tour: 'sammlung' }),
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
        l('Geh auf „Ich“. Dort tippst du auf den Stift neben deinem Namen oder neben deinem Bild.', 'Go to “Me”. There tap the pencil next to your name or your picture.', 'Ve a «Yo». Toca el lápiz junto a tu nombre o tu imagen.'), { tour: 'ich' }),
      q('language', l('Wie ändere ich die Sprache?', 'How do I change the language?', '¿Cómo cambio el idioma?'), known('language'), { tour: 'sprache' }),
      q('theme', l('Kann ich die Farben ändern?', 'Can I change the colors?', '¿Puedo cambiar los colores?'),
        l('Ja. Unter „Ich“ gibt es bei den Einstellungen Tag, Nacht und verschiedene Farben.', 'Yes. Under “Me”, in the settings, there are day, night and different colors.', 'Sí. En «Yo», en los ajustes, hay día, noche y varios colores.'), { tour: 'einstellungen' }),
      q('gear', l('Wo sind die Einstellungen?', 'Where are the settings?', '¿Dónde están los ajustes?'),
        l('Geh auf „Ich“ und tipp oben auf das Zahnrad. Dort sind die Sprache, die Farben und der Knopf für die Eltern.', 'Go to “Me” and tap the gear at the top. There you find the language, the colors and the button for parents.', 'Ve a «Yo» y toca la rueda de arriba. Allí están el idioma, los colores y el botón para los padres.'), { tour: 'einstellungen' }),
      // (the question "Wie mache ich den Ton leiser?" is out for now, Anton 8.12.2026: her settings moved to her stall, the old answer named "Ich", and the new
      // answer has no recording yet: "Im Abenteuer gibt es oben den Ton-Knopf. Wie laut ich bin, stellst du in meinem Stall ein: Tipp dort auf den runden Knopf.")
      q('journal', l('Was ist das Dankbuch?', 'What is the thank-you book?', '¿Qué es el libro de gratitud?'),
        l('Darin schreibst oder malst du, wofür du dankbar bist. Es bleibt auf deinem Gerät.', 'In it you write or draw what you are thankful for. It stays on your device.', 'En él escribes o dibujas de qué das gracias. Se queda en tu aparato.'), { tour: 'dankbuch' }),
      q('voices', l('Kann Oma mir vorlesen?', 'Can grandma read to me?', '¿Puede leerme la abuela?'),
        l('Ja. Deine Familie kann eine Geschichte einsprechen, und du hörst sie bei der Gute-Nacht-Geschichte. Das richten die Eltern ein.', 'Yes. Your family can record a story, and you hear it with the good-night story. Your parents set it up.', 'Sí. Tu familia puede grabar un cuento y lo escuchas por la noche. Lo preparan los padres.')),
      q('parents', l('Was ist der Knopf „Eltern“?', 'What is the “Parents” button?', '¿Qué es el botón «Padres»?'),
        l('Der ist für Mama und Papa. Davor gibt es eine kleine Aufgabe, die nur Erwachsene lösen.', 'That one is for mum and dad. Before it comes a little task that only grown-ups solve.', 'Es para mamá y papá. Antes hay una pequeña tarea que solo resuelven los adultos.'))
    ]
  },
  {
    id: 'plus',
    label: l('Lamby Plus', 'Lamby Plus', 'Lamby Plus'),
    icon: 'icons/navi/plus',
    questions: [
      q('plus', l('Was ist Lamby Plus?', 'What is Lamby Plus?', '¿Qué es Lamby Plus?'),
        l('Mit Plus gibt es noch mehr in der App: alle Abenteuer, Bücher zum Anhören und alle Malbücher. Plus kaufen Erwachsene.', 'Plus adds more to the app: all adventures, books to listen to and all coloring books. Grown-ups buy Plus.', 'Con Plus hay más en la app: todas las aventuras, libros para escuchar y todos los libros para colorear. Lo compran los adultos.')),
      q('plusgets', l('Was bekomme ich mit Plus?', 'What do I get with Plus?', '¿Qué hay con Plus?'),
        l('Alle Abenteuer mit ihren Karten, die Bücher zum Anhören, alle Bilder der Malbücher, mehr Farben, Glitzerstifte und die Familienspiele.', 'All adventures with their cards, the books to listen to, every picture of the coloring books, more colors, glitter pens and the family games.', 'Todas las aventuras con sus cartas, los libros para escuchar, todos los dibujos, más colores, lápices con brillo y los juegos en familia.')),
      q('plusfree', l('Was ist ohne Plus gratis?', 'What is free without Plus?', '¿Qué es gratis sin Plus?'),
        l('Alle Geschichten zum Selberlesen, vier Abenteuer, die Mal-App mit zwölf Farben, das Familien-Quiz mit deinem Stand und deine Sterne.', 'All stories to read yourself, four adventures, the painting app with twelve colors, the family quiz with your progress, and your stars.', 'Todas las historias para leer, cuatro aventuras, la app de pintar con doce colores, el quiz con tu avance y tus estrellas.')),
      q('plushow', l('Wie bekommt man Plus?', 'How do you get Plus?', '¿Cómo se consigue Plus?'),
        l('Das machen Mama oder Papa unter „Ich“ bei Lamby Plus. Es kostet Geld, vorher kommt eine Aufgabe für Erwachsene, und man kann es wieder beenden.', 'Mum or dad do that under “Me”, at Lamby Plus. It costs money, first there is a task for grown-ups, and it can be ended again.', 'Lo hacen mamá o papá en «Yo», en Lamby Plus. Cuesta dinero, antes hay una tarea para adultos y se puede terminar.')),
      q('single', l('Kann man Bücher einzeln kaufen?', 'Can you buy single books?', '¿Se pueden comprar libros sueltos?'),
        l('Ja, manche Bücher können Erwachsene einzeln kaufen. Du findest sie unter „Lesen“ bei „Bücher“.', 'Yes, grown-ups can buy some books one by one. You find them under “Read” in “Books”.', 'Sí, algunos libros los pueden comprar los adultos sueltos. Están en «Leer», en «Libros».'), { tour: 'buch' })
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
        l('Ja! Bei Paare finden, Quiz, Reihenfolge-Rennen und Wortreise tippst du bei den Figuren auf mich. Dann spiele ich gegen dich.', 'Yes! In Find the Pairs, the quiz, the order race and Word Journey, tap me where the figures are. Then I play against you.', '¡Sí! En las parejas, el quiz, la carrera del orden y el viaje de palabras, tócame donde están las figuras. Entonces juego contra ti.'), { tour: 'familie' }),
      q('level', l('Wie gut spielst du?', 'How well do you play?', '¿Qué tal juegas?'),
        l('Das suchst du aus: leicht, mittel oder stark. Bei „Wie ich“ spiele ich ungefähr so gut wie du.', 'You choose that: easy, medium or strong. With “Like me” I play about as well as you.', 'Eso lo eliges tú: fácil, medio o fuerte. Con «Como yo» juego más o menos como tú.')),
      q('tip', l('Hilfst du mir im Spiel?', 'Will you help me in a game?', '¿Me ayudas en un juego?'),
        l('Ja. Bei Paare finden und beim Reihenfolge-Rennen tippst du auf mein Bild neben den Spielern. Dreimal in jeder Runde gebe ich dir einen Tipp.', 'Yes. In Find the Pairs and in the order race, tap my picture next to the players. Three times in every round I give you a tip.', 'Sí. En las parejas y en la carrera del orden, toca mi imagen junto a los jugadores. Tres veces por ronda te doy una pista.')),
      q('feed', l('Kann ich dich füttern?', 'Can I feed you?', '¿Puedo darte de comer?'),
        l('Ja! Wenn ich Hunger habe, ist die Möhre in meinem Stall bunt. Tipp sie an, dann komme ich und fresse.', 'Yes! When I am hungry, the carrot in my stall is bright. Tap it, then I come and eat.', '¡Sí! Cuando tengo hambre, la zanahoria de mi establo tiene color. Tócala y voy a comer.'), { tour: 'stall' }),
      q('paintfield', l('Malst du ein Feld für mich?', 'Will you paint a field for me?', '¿Pintas un campo por mí?'),
        l('Ja. Im Malbuch tippst du mich an und dann auf „Mal ein Feld für mich“. Dann male ich ein kleines Feld in deiner Farbe aus.', 'Yes. In a coloring book, tap me and then “Paint a field for me”. Then I paint a small field in your color.', 'Sí. En un libro para colorear, tócame y luego «Pinta un campo por mí». Entonces pinto un campo pequeño con tu color.')),
      q('sleep', l('Was machst du bei der Gute-Nacht-Geschichte?', 'What do you do during the good-night story?', '¿Qué haces en el cuento de buenas noches?'),
        l('Ich lege mich dazu und höre zu. Dann gähne ich und schlafe ein.', 'I lie down and listen. Then I yawn and fall asleep.', 'Me tumbo y escucho. Luego bostezo y me duermo.'), { tour: 'gutenacht' }),
      q('parentlambi', l('Was können Eltern bei dir einstellen?', 'What can parents set about you?', '¿Qué pueden ajustar los padres sobre ti?'),
        l('Im Eltern-Bereich bestimmen Mama und Papa, ob ich mitspielen darf und wie stark ich höchstens spiele.', 'In the parents’ area mum and dad decide whether I may play along and how strong I may play at most.', 'En la zona de padres, mamá y papá deciden si puedo jugar y con qué fuerza como máximo.'))
    ]
  }
]

export const areaOf = (id: AreaId): Area => HELP.find((a) => a.id === id)!

/** The questions of a part that can be asked in this language: a fresh one only once its answer is recorded. */
export const helpQuestions = (area: Area, lang: LambiLang): Question[] => area.questions.filter((item) => !item.fresh || heard(item.a[lang], lang))

/** The part of the app a screen belongs to: its questions are shown first. */
export function areaForPage(route: string): AreaId | null {
  if (route === 'app-main') return 'start'
  if (route === 'app-coloring') return 'malen'
  if (route === 'app-profile' || route === 'app-settings') return 'ich'
  if (route === 'app-plus') return 'plus'
  if (route.startsWith('app-adventure')) return 'abenteuer'
  if (route.startsWith('app-family') || route.startsWith('app-game') || route === 'app-big-game' || route === 'app-collection') return 'spiele'
  if (['app-read', 'app-books', 'app-coloring-books', 'app-all-books', 'app-series', 'app-book', 'app-reader', 'app-book-read', 'app-book-preview', 'app-goodnight'].includes(route)) return 'lesen'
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
  t('night', 'app', 'icons/navi/lesen', l('Gute Nacht', 'Good night', 'Buenas noches'),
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
  t('puzzle', 'games', 'familie/symbole/puzzle', l('Puzzle', 'Puzzle', 'Puzle'),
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

export const HELP_UI: L3<{ greet: string; ask: string; together: string; askTitle: string; togetherTitle: string; withLambi: string; withGames: string; inApp: string; more: string; other: string; tutorial: string; waitHere: string; goOn: string; waiting: string; coming: string }> = {
  de: { greet: 'Was möchtest du?', ask: 'Ich habe eine Frage', together: 'Zusammen etwas machen', askTitle: 'Was möchtest du wissen?', togetherTitle: 'Was machen wir zusammen?', withLambi: 'Mit Lamby spielen', withGames: 'Familien-Spiele mit Lamby', inApp: 'Zusammen in der App', more: 'Mehr Fragen', other: 'Andere Themen', tutorial: 'Tutorial: Lamby zeigt dir alles', waitHere: 'Bleib hier', goOn: 'Komm mit', waiting: 'Okay, ich warte auf der Startseite.', coming: 'Juhu, ich komme mit!' },
  en: { greet: 'What would you like?', ask: 'I have a question', together: 'Do something together', askTitle: 'What would you like to know?', togetherTitle: 'What shall we do together?', withLambi: 'Play with Lamby', withGames: 'Family games with Lamby', inApp: 'Together in the app', more: 'More questions', other: 'Other topics', tutorial: 'Tutorial: Lamby shows you everything', waitHere: 'Stay here', goOn: 'Come along', waiting: 'Okay, I will wait on the start page.', coming: 'Yay, I am coming with you!' },
  es: { greet: '¿Qué te gustaría?', ask: 'Tengo una pregunta', together: 'Hacer algo juntos', askTitle: '¿Qué quieres saber?', togetherTitle: '¿Qué hacemos juntos?', withLambi: 'Jugar con Lamby', withGames: 'Juegos en familia con Lamby', inApp: 'Juntos en la app', more: 'Más preguntas', other: 'Otros temas', tutorial: 'Tutorial: Lamby te lo enseña todo', waitHere: 'Quédate aquí', goOn: 'Ven conmigo', waiting: 'Vale, te espero en el inicio.', coming: '¡Bien, voy contigo!' }
}
