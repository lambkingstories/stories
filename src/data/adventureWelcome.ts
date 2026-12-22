/**
 * Lamby welcomes a child to the adventures the first time (Anton, 22.12.2026): he tells with joy what is waiting and that one can begin in the Old
 * Testament, in the New Testament, or go both side by side. The two sentences in the bubble are heard too (recorded, never a device voice; see
 * `tests/lambiVoiceFiles.test.ts`). The buttons are not spoken.
 */
import type { LambiLang } from './lambiTalk'

export const WELCOME_SAYS: Record<LambiLang, [string, string]> = {
  de: [
    'Oh, wie schön, dass du da bist! Hier warten lauter Abenteuer aus der Bibel auf dich. Du gehst mit Noah in die Arche, stehst neben David vor Goliat und läufst mit den Hirten zum Kind in der Krippe. Ich bin schon ganz aufgeregt!',
    'Du kannst im Alten Testament anfangen, ganz am Anfang der Welt, oder im Neuen Testament, bei der Geburt von Jesus. Oder du machst beides nebeneinander. Womit fängst du an?'
  ],
  en: [
    'Oh, how lovely that you are here! Adventures from the Bible are waiting for you. You go with Noah into the ark, stand beside David in front of Goliath and run with the shepherds to the baby in the manger. I am so excited already!',
    'You can start in the Old Testament, right at the beginning of the world, or in the New Testament, with the birth of Jesus. Or you do both side by side. Where do you want to start?'
  ],
  es: [
    '¡Qué bien que estés aquí! Te esperan muchas aventuras de la Biblia. Entrarás con Noé en el arca, estarás junto a David frente a Goliat y correrás con los pastores hasta el niño en el pesebre. ¡Qué emoción!',
    'Puedes empezar en el Antiguo Testamento, al principio del mundo, o en el Nuevo Testamento, con el nacimiento de Jesús. O haces las dos cosas a la vez. ¿Por dónde empiezas?'
  ]
}

export const WELCOME_UI: Record<LambiLang, { title: string; old: string; fresh: string; later: string; hear: string; start: string; goOn: string }> = {
  de: { title: 'Deine Abenteuer beginnen', old: 'Altes Testament', fresh: 'Neues Testament', later: 'Erst mal umschauen', hear: 'Lamby erzählt', start: 'Los geht es mit „{title}“', goOn: 'Weiter mit „{title}“' },
  en: { title: 'Your adventures begin', old: 'Old Testament', fresh: 'New Testament', later: 'Just look around first', hear: 'Lamby tells you', start: 'We start with “{title}”', goOn: 'Go on with “{title}”' },
  es: { title: 'Empiezan tus aventuras', old: 'Antiguo Testamento', fresh: 'Nuevo Testamento', later: 'Primero mirar un poco', hear: 'Lamby te lo cuenta', start: 'Empezamos con «{title}»', goOn: 'Seguimos con «{title}»' }
}
