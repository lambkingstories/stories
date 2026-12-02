/**
 * What Lambi, the lamb of the app, says when a child taps him. Short, warm, a little funny; he never teaches and never talks about the
 * child's mistakes. Every pose has a few lines of its own (the lamb reads, holds a pencil, has lost the net ...); `any` fits every place.
 * The text that appears is chosen at random, but never the same one twice in a row.
 */
import type { CompanionPose } from '@/components/atoms/LkCompanion.vue'

export type LambiLang = 'de' | 'en' | 'es'
type Lines = Record<CompanionPose | 'any', string[]>

export const LAMBI_LINES: Record<LambiLang, Lines> = {
  de: {
    any: [
      'Mäh! Schön, dass du da bist.',
      'Hallo, ich bin Lambi!',
      'Du hast mich gefunden!',
      'Meine Krone sitzt schief, oder?',
      'Kitzelt!',
      'Wollen wir etwas entdecken?',
      'Ich hab ein bisschen Gras gegessen. Nur ein bisschen.'
    ],
    blick: ['Ich sehe dich!', 'Kuckuck!'],
    winken: ['Hallo, hallo!', 'Winke, winke!'],
    sitzen: ['Hier sitze ich gern.', 'Setz dich ruhig zu mir.'],
    lesen: ['Pst. Ich lese gerade.', 'Diese Seite kenne ich noch nicht.'],
    stift: ['Welche Farbe nehmen wir?', 'Ich male gern über den Rand.'],
    buch: ['Das ist mein Lieblingsbuch.', 'Wollen wir etwas lesen?'],
    kompass: ['Wohin geht unsere Reise?', 'Norden ist da lang. Glaube ich.'],
    leer: ['Hier ist noch nichts. Noch!', 'Leer, aber nicht traurig.'],
    offline: ['Ich finde das Netz nicht.', 'Probier es gleich noch einmal.']
  },
  en: {
    any: [
      'Baa! Nice to see you.',
      'Hi, I am Lambi!',
      'You found me!',
      'My crown is crooked, isn’t it?',
      'That tickles!',
      'Shall we find something new?',
      'I ate a little grass. Just a little.'
    ],
    blick: ['I can see you!', 'Peekaboo!'],
    winken: ['Hello, hello!', 'Wave, wave!'],
    sitzen: ['I like sitting here.', 'Come and sit with me.'],
    lesen: ['Shh. I am reading.', 'I do not know this page yet.'],
    stift: ['Which colour shall we take?', 'I like to paint over the edge.'],
    buch: ['This is my favourite book.', 'Shall we read something?'],
    kompass: ['Where is our trip going?', 'North is that way. I think.'],
    leer: ['Nothing here yet. Yet!', 'Empty, but not sad.'],
    offline: ['I cannot find the net.', 'Try again in a moment.']
  },
  es: {
    any: [
      '¡Bee! Qué bien que estés aquí.',
      '¡Hola, soy Lambi!',
      '¡Me has encontrado!',
      'Mi corona está torcida, ¿verdad?',
      '¡Qué cosquillas!',
      '¿Descubrimos algo?',
      'Comí un poquito de hierba. Solo un poquito.'
    ],
    blick: ['¡Te veo!', '¡Cu-cú!'],
    winken: ['¡Hola, hola!', '¡Adiós, adiós!'],
    sitzen: ['Me gusta sentarme aquí.', 'Siéntate conmigo.'],
    lesen: ['Chis. Estoy leyendo.', 'Esta página todavía no la conozco.'],
    stift: ['¿Qué color usamos?', 'Me gusta pintar fuera de la raya.'],
    buch: ['Este es mi libro favorito.', '¿Leemos algo?'],
    kompass: ['¿Adónde va nuestro viaje?', 'El norte está por allí. Creo.'],
    leer: ['Aquí todavía no hay nada. ¡Todavía!', 'Vacío, pero no triste.'],
    offline: ['No encuentro la red.', 'Inténtalo de nuevo en un momento.']
  }
}

/** One line for the pose (the lines of the pose and the general ones together), never `last` again when there is another one. */
export function lambiLine(lang: string, pose: CompanionPose, last = '', pick: () => number = Math.random): string {
  const set = LAMBI_LINES[(lang in LAMBI_LINES ? lang : 'de') as LambiLang]
  const all = [...set[pose], ...set.any]
  const pool = all.length > 1 ? all.filter((l) => l !== last) : all
  return pool[Math.min(pool.length - 1, Math.floor(pick() * pool.length))]!
}
