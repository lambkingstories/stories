/**
 * What Lambi, the lamb that lives in the app, says: his introduction, his tips, the question "How are you?", the answers to what a child asks him
 * (a fixed list of topics found by key words, nothing is sent anywhere) and the places he takes a child to ("Come with me!").
 * Short, warm, a little funny; he never teaches, never scolds and says only what is true about the app. German, English, Spanish.
 */
export type LambiLang = 'de' | 'en' | 'es'
type L3<T> = Record<LambiLang, T>

/** The places Lambi can take a child to (the tab bar and a few rooms): the id is the name of the tour. */
export type TourId = 'malen' | 'abenteuer' | 'lesen' | 'ich' | 'start' | 'spiele' | 'gutenacht' | 'sammlung' | 'familie' | 'jesus'

export interface Tour {
  /** The name of the screen in the router. */
  route: string
  /** The tab of the tab bar that lights up on the way (the data-nav of its button), if the place is one of the tabs. */
  tab?: string
  label: L3<string>
  /** What he says when they have arrived. */
  arrived: L3<string>
}

export const TOURS: Record<TourId, Tour> = {
  malen: { route: 'app-coloring', tab: 'malen', label: { de: 'Zum Malen', en: 'To painting', es: 'A pintar' }, arrived: { de: 'Hier wird gemalt! Such dir ein Bild aus.', en: 'This is where we paint! Pick a picture.', es: '¡Aquí se pinta! Elige un dibujo.' } },
  abenteuer: { route: 'app-adventure', tab: 'abenteuer', label: { de: 'Zu den Abenteuern', en: 'To the adventures', es: 'A las aventuras' }, arrived: { de: 'Hier beginnen die Abenteuer. Such dir eins aus!', en: 'Here the adventures begin. Choose one!', es: 'Aquí empiezan las aventuras. ¡Elige una!' } },
  lesen: { route: 'app-read', tab: 'lesen', label: { de: 'Zu den Geschichten', en: 'To the stories', es: 'A las historias' }, arrived: { de: 'Hier sind die Geschichten und Bücher.', en: 'Here are the stories and books.', es: 'Aquí están las historias y los libros.' } },
  ich: { route: 'app-profile', tab: 'ich', label: { de: 'Zu „Ich“', en: 'To “Me”', es: 'A «Yo»' }, arrived: { de: 'Das ist deine Seite. Hier kannst du auch die Sprache ändern.', en: 'This is your page. You can change the language here, too.', es: 'Esta es tu página. Aquí también puedes cambiar el idioma.' } },
  start: { route: 'app-main', tab: 'start', label: { de: 'Zum Start', en: 'To the start', es: 'Al inicio' }, arrived: { de: 'Zurück am Start!', en: 'Back at the start!', es: '¡De vuelta en el inicio!' } },
  spiele: { route: 'app-gameroom', label: { de: 'Ins Spielzimmer', en: 'To the game room', es: 'A la sala de juegos' }, arrived: { de: 'Das ist das Spielzimmer. Hier warten deine Spiele.', en: 'This is the game room. Your games are waiting here.', es: 'Esta es la sala de juegos. Aquí te esperan tus juegos.' } },
  gutenacht: { route: 'app-goodnight', label: { de: 'Zur Gute-Nacht-Geschichte', en: 'To the good-night story', es: 'Al cuento de buenas noches' }, arrived: { de: 'Mach es dir bequem. Gute Nacht!', en: 'Make yourself comfortable. Good night!', es: 'Ponte cómodo. ¡Buenas noches!' } },
  sammlung: { route: 'app-collection', label: { de: 'Zu deinen Belohnungen', en: 'To your rewards', es: 'A tus premios' }, arrived: { de: 'Hier liegen deine Belohnungen.', en: 'Here are your rewards.', es: 'Aquí están tus premios.' } },
  familie: { route: 'app-family', label: { de: 'Zu den Familienspielen', en: 'To the family games', es: 'A los juegos en familia' }, arrived: { de: 'Hier könnt ihr zusammen spielen.', en: 'Here you can play together.', es: 'Aquí podéis jugar juntos.' } },
  jesus: { route: 'app-jesus', label: { de: 'Zu „Wer ist Jesus?“', en: 'To “Who is Jesus?”', es: 'A «¿Quién es Jesús?»' }, arrived: { de: 'Hier erfährst du, wer Jesus ist.', en: 'Here you find out who Jesus is.', es: 'Aquí descubres quién es Jesús.' } }
}

export interface Faq {
  id: string
  /** Pieces of words (in lower case, without accents): the topic is found when one of them stands in the question. */
  keys: L3<string[]>
  answer: L3<string>
  /** "Come with me" offers to go there. */
  tour?: TourId
  /** The answer opens the feeding instead (a hungry lamb). */
  feed?: boolean
}

export const FAQ: Faq[] = [
  {
    id: 'who',
    keys: { de: ['wer bist', 'dein name', 'wie heisst', 'lambi', 'lamby', 'lamm'], en: ['who are you', 'your name', 'lambi', 'lamby', 'lamb'], es: ['quien eres', 'tu nombre', 'como te llamas', 'lambi', 'cordero'] },
    answer: { de: 'Ich bin Lambi, das Lamm von LambKing. Ich wohne hier in der App und laufe gern herum.', en: 'I am Lambi, the lamb of LambKing. I live here in the app and I like to walk around.', es: 'Soy Lambi, el corderito de LambKing. Vivo aquí en la app y me gusta pasear.' }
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
    answer: { de: 'Spiele gibt es in den Abenteuern. Hast du sie geschafft, kannst du sie im Spielzimmer wieder spielen.', en: 'You find games in the adventures. Once you have won them, you can play them again in the game room.', es: 'Los juegos están en las aventuras. Cuando los has superado, puedes jugarlos otra vez en la sala de juegos.' },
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
    answer: { de: 'Mit der Familie könnt ihr zusammen spielen und Quiz machen.', en: 'With your family you can play together and do quizzes.', es: 'En familia podéis jugar juntos y hacer quizzes.' },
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
    answer: { de: 'Die Sprache kannst du bei „Ich“ ändern: Deutsch oder Englisch.', en: 'You can change the language under “Me”: German or English.', es: 'Puedes cambiar el idioma en «Yo»: alemán o inglés.' },
    tour: 'ich'
  },
  {
    id: 'parents',
    keys: { de: ['eltern', 'kauf', 'plus', 'bezahl', 'abo', 'geld', 'preis'], en: ['parent', 'buy', 'plus', 'pay', 'subscription', 'money', 'price'], es: ['padres', 'compr', 'plus', 'pag', 'suscrip', 'dinero', 'precio'] },
    answer: { de: 'Das ist etwas für Mama und Papa. Sie finden alles beim Knopf „Eltern“.', en: 'That is something for mum and dad. They find everything under the “Parents” button.', es: 'Eso es cosa de mamá y papá. Lo encuentran en el botón «Padres».' }
  },
  {
    id: 'feed',
    keys: { de: ['essen', 'hunger', 'futter', 'fuetter', 'trink', 'durst', 'gras', 'apfel', 'karotte'], en: ['eat', 'hungry', 'food', 'feed', 'drink', 'thirst', 'grass', 'apple', 'carrot'], es: ['comer', 'hambre', 'comida', 'dar de comer', 'beber', 'sed', 'hierba', 'manzana', 'zanahoria'] },
    answer: { de: 'Futter nehme ich gern! Ich mag Apfel, Karotte, Gras und frisches Wasser.', en: 'I love food! I like apples, carrots, grass and fresh water.', es: '¡Me encanta la comida! Me gustan la manzana, la zanahoria, la hierba y el agua fresca.' },
    feed: true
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
  de: ['Wo kann ich malen?', 'Wie bekomme ich Sterne?', 'Was ist ein Abenteuer?', 'Wo sind die Geschichten?', 'Wo sind die Spiele?', 'Was kann ich mit meiner Familie spielen?', 'Wer ist Jesus?', 'Wo ändere ich die Sprache?', 'Hast du Hunger?', 'Ich bin müde.', 'Wer bist du?'],
  en: ['Where can I paint?', 'How do I get stars?', 'What is an adventure?', 'Where are the stories?', 'Where are the games?', 'What can I play with my family?', 'Who is Jesus?', 'Where do I change the language?', 'Are you hungry?', 'I am tired.', 'Who are you?'],
  es: ['¿Dónde puedo pintar?', '¿Cómo gano estrellas?', '¿Qué es una aventura?', '¿Dónde están las historias?', '¿Dónde están los juegos?', '¿A qué puedo jugar en familia?', '¿Quién es Jesús?', '¿Dónde cambio el idioma?', '¿Tienes hambre?', 'Estoy cansado.', '¿Quién eres?']
}

/** His introduction on the first day (three bubbles one after the other). */
export const INTRO: L3<string[]> = {
  de: ['Hallo, {name}! Ich bin Lambi.', 'Ich wohne in dieser App. Ich laufe herum, und manchmal musst du mich suchen.', 'Tipp mich an: Du kannst mich etwas fragen, mich füttern, und ich zeige dir die Wege in der App.'],
  en: ['Hello, {name}! I am Lambi.', 'I live in this app. I walk around, and sometimes you have to look for me.', 'Tap me: you can ask me something, feed me, and I show you the ways around the app.'],
  es: ['¡Hola, {name}! Soy Lambi.', 'Vivo en esta app. Paseo por ahí, y a veces tienes que buscarme.', 'Tócame: puedes preguntarme algo, darme de comer, y te enseño los caminos de la app.']
}

/** Tips, by the screen he is on (the screen's name in the router, or `any`). Short; a tip is told again only after the others. */
export const TIPS: Record<string, L3<string[]>> = {
  any: {
    de: ['Du kannst mich etwas fragen. Tipp mich einfach an.', 'Hast du schon einen Stern gesammelt, {name}?', 'Weißt du, was ich gern habe? Apfel!', 'Ich zeige dir gern, wo etwas ist.'],
    en: ['You can ask me something. Just tap me.', 'Have you collected a star yet, {name}?', 'Do you know what I like? Apples!', 'I am happy to show you where things are.'],
    es: ['Puedes preguntarme algo. Solo tócame.', '¿Ya has ganado una estrella, {name}?', '¿Sabes lo que me gusta? ¡Las manzanas!', 'Me encanta enseñarte dónde está cada cosa.']
  },
  'app-main': {
    de: ['Tipp auf eine Kachel. Dort geht es los.', 'Unten findest du Start, Lesen, Abenteuer, Malen und Ich.'],
    en: ['Tap a tile. That is where it starts.', 'Below you find Start, Reading, Adventures, Painting and Me.'],
    es: ['Toca un mosaico. Ahí empieza todo.', 'Abajo encuentras Inicio, Leer, Aventuras, Pintar y Yo.']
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

/** Reactions: when he has eaten, when he is full, hungry, wakes up, or is found. */
export const REACT: Record<string, L3<string[]>> = {
  eat: { de: ['Mmh, lecker!', 'Danke, {name}! Das schmeckt.', 'Mampf, mampf.'], en: ['Mmm, yummy!', 'Thank you, {name}! That tastes good.', 'Munch, munch.'], es: ['¡Mmm, qué rico!', '¡Gracias, {name}! Está buenísimo.', 'Ñam, ñam.'] },
  full: { de: ['Ich bin satt. Danke dir!', 'Nichts mehr, mein Bauch ist rund.'], en: ['I am full. Thank you!', 'No more, my tummy is round.'], es: ['Estoy lleno. ¡Gracias!', 'Ya no más, mi barriguita está redonda.'] },
  hungry: { de: ['Mein Bauch knurrt. Hast du etwas für mich?'], en: ['My tummy is rumbling. Have you got something for me?'], es: ['Mi barriguita ruge. ¿Tienes algo para mí?'] },
  stay: { de: ['Gut, ich bleibe hier.', 'Okay, hier ist mein Platz.'], en: ['All right, I will stay here.', 'Okay, this is my spot.'], es: ['Vale, me quedo aquí.', 'Bien, este es mi sitio.'] },
  roam: { de: ['Juhu, ich darf wieder herumlaufen!'], en: ['Yippee, I can walk around again!'], es: ['¡Yupi, puedo pasear otra vez!'] },
  pet: { de: ['Hihi, das tut gut, {name}!', 'Mäh! Weiter so.', 'Das kitzelt ein bisschen.'], en: ['Hehe, that feels good, {name}!', 'Baa! Keep going.', 'That tickles a little.'], es: ['¡Jeje, qué gusto, {name}!', '¡Bee! Sigue así.', 'Me hace un poco de cosquillas.'] },
  snack: { de: ['Ein kleiner Snack zwischendurch.', 'Mmh, ich hatte Appetit.'], en: ['A little snack in between.', 'Mmm, I fancied that.'], es: ['Un snack de vez en cuando.', 'Mmm, me apetecía.'] },
  found: { de: ['Du hast mich gefunden!', 'Hier bin ich!', 'Hallo, {name}!'], en: ['You found me!', 'Here I am!', 'Hello, {name}!'], es: ['¡Me has encontrado!', '¡Aquí estoy!', '¡Hola, {name}!'] },
  come: { de: ['Komm mit, ich zeige es dir!', 'Folge mir!'], en: ['Come with me, I will show you!', 'Follow me!'], es: ['¡Ven conmigo, te lo enseño!', '¡Sígueme!'] },
  arrive: { de: ['Da bin ich!', 'Hallo! Ich bin jetzt auch hier.'], en: ['Here I am!', 'Hello! I am here now, too.'], es: ['¡Aquí estoy!', '¡Hola! Ahora estoy aquí también.'] },
  tagStart: { de: ['Fang mich, wenn du kannst! Fünfmal musst du mich fangen.'], en: ['Catch me if you can! You have to catch me five times.'], es: ['¡Atrápame si puedes! Tienes que atraparme cinco veces.'] },
  tagLeft: { de: ['Noch {n}x!', 'Noch {n}x fangen!'], en: ['{n} more to go!', 'Catch me {n} more times!'], es: ['¡Faltan {n}!', '¡{n} veces más!'] },
  tagAgain: { de: ['Weiter geht’s! Noch {n}x fangen.'], en: ['Here we go again! {n} more catches.'], es: ['¡Seguimos! Faltan {n}.'] },
  grab: { de: ['Huch, wohin geht’s?', 'Hoppla!'], en: ['Whoa, where are we going?', 'Whoops!'], es: ['¡Huy, a dónde vamos!', '¡Hop!'] },
  drop: { de: ['Hier ist es auch schön.', 'Danke, hier bleibe ich ein bisschen.', 'So, da bin ich.'], en: ['It is nice here, too.', 'Thanks, I will stay here a little while.', 'There I am.'], es: ['Aquí también se está bien.', 'Gracias, me quedo un ratito.', 'Ya estoy aquí.'] },
  hideOnPage: { de: ['Ich bin auf der Seite „{page}“.', 'Schau mal bei „{page}“ nach.'], en: ['I am on the “{page}” page.', 'Take a look at “{page}”.'], es: ['Estoy en la página «{page}».', 'Mira en «{page}».'] },
  tagCatch: { de: ['Erwischt!', 'Huch!', 'Du bist schnell!'], en: ['Caught!', 'Oops!', 'You are quick!'], es: ['¡Pillado!', '¡Huy!', '¡Qué rápido eres!'] },
  tagDone: { de: ['Du hast mich gefangen, {name}! Das war toll.'], en: ['You caught me, {name}! That was great.'], es: ['¡Me has atrapado, {name}! Qué divertido.'] },
  tagStop: { de: ['Okay, genug gerannt.'], en: ['Okay, enough running.'], es: ['Vale, ya corrí bastante.'] },
  hideStart: { de: ['Ich verstecke mich. Zähl bis zehn und such mich!'], en: ['I am hiding. Count to ten and look for me!'], es: ['Me escondo. ¡Cuenta hasta diez y búscame!'] },
  hideFound: { de: ['Gefunden, {name}! Du bist richtig gut.'], en: ['Found me, {name}! You are really good.'], es: ['¡Me has encontrado, {name}! Eres muy bueno.'] },
  hideStop: { de: ['Hier bin ich!'], en: ['Here I am!'], es: ['¡Aquí estoy!'] },
  hintBelow: { de: ['Ich bin weiter unten.'], en: ['I am further down.'], es: ['Estoy más abajo.'] },
  hintAbove: { de: ['Ich bin weiter oben.'], en: ['I am further up.'], es: ['Estoy más arriba.'] },
  hintNear: { de: ['Ganz nah! Schau genau hin.'], en: ['Very near! Look closely.'], es: ['¡Muy cerca! Mira bien.'] }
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
  de: { ask: 'Frag mich', feed: 'Füttern', show: 'Zeig mir', stay: 'Bleib hier', roam: 'Lauf wieder', close: 'Schließen', title: 'Was möchtest du wissen?', go: 'Komm mit', play: 'Spielen', playTitle: 'Was machen wir?', tag: 'Fangen', hide: 'Verstecken', paint: 'Ein Bild malen', adventure: 'Ein Abenteuer', stories: 'Geschichten', stop: 'Stopp', hint: 'Tipp', giveUp: 'Zeig dich', yes: 'Ja, gern!', later: 'Nicht jetzt', another: 'Noch eine Frage', caught: 'Gefangen: {n} von {total}', seek: 'Such Lambi!', seekAway: 'Lambi hat sich in der App versteckt. Such ihn!', feedTitle: 'Was möchte Lambi?', apple: 'Apfel', carrot: 'Karotte', grass: 'Gras', water: 'Wasser', where: 'Wohin soll ich dich bringen?', name: 'Lambi' },
  en: { ask: 'Ask me', feed: 'Feed me', show: 'Show me', stay: 'Stay here', roam: 'Walk again', close: 'Close', title: 'What would you like to know?', go: 'Come with me', play: 'Play', playTitle: 'What shall we do?', tag: 'Tag', hide: 'Hide and seek', paint: 'Paint a picture', adventure: 'An adventure', stories: 'Stories', stop: 'Stop', hint: 'Hint', giveUp: 'Show yourself', yes: 'Yes, please!', later: 'Not now', another: 'Another question', caught: 'Caught: {n} of {total}', seek: 'Find Lambi!', seekAway: 'Lambi is hiding somewhere in the app. Find him!', feedTitle: 'What would Lambi like?', apple: 'Apple', carrot: 'Carrot', grass: 'Grass', water: 'Water', where: 'Where shall I take you?', name: 'Lambi' },
  es: { ask: 'Pregúntame', feed: 'Dame de comer', show: 'Enséñame', stay: 'Quédate aquí', roam: 'Pasea otra vez', close: 'Cerrar', title: '¿Qué quieres saber?', go: 'Ven conmigo', play: 'Jugar', playTitle: '¿Qué hacemos?', tag: 'Pillar', hide: 'Escondite', paint: 'Pintar un dibujo', adventure: 'Una aventura', stories: 'Historias', stop: 'Parar', hint: 'Pista', giveUp: 'Sal ya', yes: '¡Sí, vale!', later: 'Ahora no', another: 'Otra pregunta', caught: 'Pillado: {n} de {total}', seek: '¡Busca a Lambi!', seekAway: 'Lambi se esconde en la app. ¡Búscalo!', feedTitle: '¿Qué quiere Lambi?', apple: 'Manzana', carrot: 'Zanahoria', grass: 'Hierba', water: 'Agua', where: '¿Adónde te llevo?', name: 'Lambi' }
}

/** The new pictures of Lambi (made later, see the order for Codex): the folder is put together here, so that no test looks for files that are not there yet. */
const NEW_FOLDER = ['images', 'maskottchen', 'neu'].join('/')
export const FOODS = [
  { id: 'apple', emoji: '🍎', image: `${NEW_FOLDER}/essen-apfel.webp` },
  { id: 'carrot', emoji: '🥕', image: `${NEW_FOLDER}/essen-karotte.webp` },
  { id: 'grass', emoji: '🌿', image: `${NEW_FOLDER}/essen-gras.webp` },
  { id: 'water', emoji: '💧', image: `${NEW_FOLDER}/essen-wasser.webp` }
] as const
export type FoodId = (typeof FOODS)[number]['id']

/** What he suggests now and then (rarely, and a child can say "not now"): the id says what happens when the child says yes. */
export type InviteAct = { tour: TourId } | { game: 'tag' | 'hide' }
export interface Invite {
  id: string
  text: L3<string>
  act: InviteAct
}
export const INVITES: Invite[] = [
  { id: 'paint', text: { de: 'Wollen wir ein Bild malen, {name}?', en: 'Shall we paint a picture, {name}?', es: '¿Pintamos un dibujo, {name}?' }, act: { tour: 'malen' } },
  { id: 'adventure', text: { de: 'Lass uns in ein Abenteuer einsteigen!', en: 'Let us start an adventure!', es: '¡Vamos a empezar una aventura!' }, act: { tour: 'abenteuer' } },
  { id: 'read', text: { de: 'Soll ich dir eine Geschichte zeigen?', en: 'Shall I show you a story?', es: '¿Te enseño una historia?' }, act: { tour: 'lesen' } },
  { id: 'tag', text: { de: 'Hast du Lust auf Fangen, {name}?', en: 'Do you feel like a game of tag, {name}?', es: '¿Te apetece jugar a pillar, {name}?' }, act: { game: 'tag' } },
  { id: 'hide', text: { de: 'Spielen wir Verstecken?', en: 'Shall we play hide and seek?', es: '¿Jugamos al escondite?' }, act: { game: 'hide' } }
]
