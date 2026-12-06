/**
 * Lamby comes along on an adventure (Anton 3.12.2026): switched on with "Play → Adventure with Lamby". On the map he stands at the stage
 * the child is at, hops on after a finished one and says how far they are; in a game he offers help after a while without success and is
 * glad about the steps in between. What is in a bubble is also what is heard (recordings), the buttons are not spoken.
 */
import type { LambiLang } from './lambiTalk'

type L3 = Record<LambiLang, string>

export type MapMoment = 'start' | 'back' | 'on' | 'half' | 'one' | 'exam' | 'done'

export const MAP_SAYS: Record<MapMoment, L3> = {
  start: { de: 'Los geht’s! Ich komme mit.', en: 'Here we go! I am coming with you.', es: '¡Vamos! Yo voy contigo.' },
  back: { de: 'Hier waren wir stehen geblieben.', en: 'This is where we stopped.', es: 'Aquí nos habíamos quedado.' },
  on: { de: 'Geschafft! Komm, wir gehen weiter.', en: 'You did it! Come on, let us go on.', es: '¡Lo lograste! Ven, seguimos.' },
  half: { de: 'Schon die Hälfte geschafft!', en: 'Halfway there already!', es: '¡Ya vamos por la mitad!' },
  one: { de: 'Nur noch eine Etappe!', en: 'Only one stage left!', es: '¡Solo queda una etapa!' },
  exam: { de: 'Alle Etappen geschafft! Jetzt kommt die große Prüfung.', en: 'All stages done! Now comes the big quiz.', es: '¡Todas las etapas! Ahora viene la gran prueba.' },
  done: { de: 'Wir sind am Ziel. Mit dir war es schön.', en: 'We made it. I liked going with you.', es: 'Hemos llegado. Me gustó ir contigo.' }
}

export const ALONG_SAYS = {
  offer: { de: 'Soll ich dir helfen?', en: 'Shall I help you?', es: '¿Te ayudo?' },
  watch: { de: 'Schau gut zu, so geht es.', en: 'Watch closely, this is how it works.', es: 'Mira bien, se hace así.' },
  good: { de: 'Gut so!', en: 'That is it!', es: '¡Así se hace!' },
  more: { de: 'Mach weiter so!', en: 'Keep going!', es: '¡Sigue así!' },
  pick: { de: 'Such dir ein Abenteuer aus. Ich komme mit.', en: 'Choose an adventure. I am coming with you.', es: 'Elige una aventura. Yo voy contigo.' }
} satisfies Record<string, L3>

export const ALONG_UI: Record<LambiLang, { menu: string; go: string; alone: string; join: string; yes: string; no: string; name: string }> = {
  de: { menu: 'Abenteuer mit Lamby', go: 'Weiter', alone: 'Allein weitermachen', join: 'Komm mit mir', yes: 'Ja, bitte', no: 'Ich schaff das', name: 'Lamby' },
  en: { menu: 'Adventure with Lamby', go: 'Go on', alone: 'Go on alone', join: 'Come with me', yes: 'Yes, please', no: 'I can do it', name: 'Lamby' },
  es: { menu: 'Aventura con Lamby', go: 'Seguir', alone: 'Seguir solo', join: 'Ven conmigo', yes: 'Sí, por favor', no: 'Yo puedo', name: 'Lamby' }
}

/** What he says on the map: `justDone` after a stage that was finished just now, `done` counts the finished stages. */
export function mapMoment(opts: { total: number; done: number; justDone: boolean; examOpen: boolean; examDone: boolean }): MapMoment {
  const { total, done, justDone, examOpen, examDone } = opts
  if (examDone) return 'done'
  if (examOpen) return 'exam'
  if (!done) return 'start'
  if (total - done === 1) return 'one'
  if (justDone) return done === Math.ceil(total / 2) ? 'half' : 'on'
  return 'back'
}
