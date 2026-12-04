/** The words of "Lambi's stall" in the settings (read, not spoken). The rows of "how" say what Lambi really does: keep them in step with him. */
import type { LambiLang } from '@/data/lambiTalk'

interface StallWords {
  title: string
  level: string
  levels: Record<'active' | 'calm' | 'off', string>
  levelHints: Record<'active' | 'calm' | 'off', string>
  volume: string
  mute: string
  unmute: string
  silent: string
  /** The little house: where he is, and the button that calls him out or sends him in. */
  inside: string
  outside: string
  comeOut: string
  goIn: string
  howTitle: string
  how: [string, string][]
}

export const STALL_UI: Record<LambiLang, StallWords> = {
  de: {
    title: 'Lambis Stall',
    level: 'Wie aktiv ist Lambi?',
    levels: { active: 'Aktiv', calm: 'Weniger aktiv', off: 'Inaktiv' },
    levelHints: {
      active: 'Er läuft herum, gibt Tipps und schlägt Spiele vor.',
      calm: 'Er hüpft selten und spricht selten von sich aus.',
      off: 'Lambi ist nicht da.'
    },
    volume: 'Lautstärke',
    mute: 'Stumm',
    unmute: 'Ton an',
    silent: 'Stumm',
    inside: 'Lambi ist in seinem Stall.',
    outside: 'Lambi ist unterwegs.',
    comeOut: 'Komm raus',
    goIn: 'Geh zum Stall',
    howTitle: 'So bedienst du Lambi',
    how: [
      ['Antippen', '„Ich habe eine Frage“ oder „Zusammen etwas machen“.'],
      ['Gedrückt halten und ziehen', 'Du trägst ihn an eine andere Stelle.'],
      ['Gedrückt halten, ohne zu ziehen', 'Du streichelst ihn.'],
      ['„Warte hier“', 'Er bleibt genau dort sitzen und ist still, bis du „Lauf wieder“ antippst.'],
      ['„Geh zum Stall“', 'Er ist dann weg. Hier oben holst du ihn mit „Komm raus“ wieder.'],
      ['Beim Malen, Lesen und im Abenteuer', 'Er sitzt in der Ecke und erklärt dir die Knöpfe. Mit dem Finger kannst du ihn verschieben.'],
      ['Gemeinsam ins Abenteuer', 'Antippen, dann „Zusammen etwas machen“ und „Abenteuer“.']
    ]
  },
  en: {
    title: 'Lambi’s stall',
    level: 'How active is Lambi?',
    levels: { active: 'Active', calm: 'Less active', off: 'Inactive' },
    levelHints: {
      active: 'He walks around, gives tips and suggests games.',
      calm: 'He rarely hops about and rarely speaks up by himself.',
      off: 'Lambi is not there.'
    },
    volume: 'Volume',
    mute: 'Mute',
    unmute: 'Sound on',
    silent: 'Mute',
    inside: 'Lambi is in his stall.',
    outside: 'Lambi is out and about.',
    comeOut: 'Come out',
    goIn: 'Go to your stall',
    howTitle: 'How to use Lambi',
    how: [
      ['Tap him', '“I have a question” or “Do something together”.'],
      ['Hold and drag', 'You carry him to another place.'],
      ['Hold without moving', 'You pet him.'],
      ['“Wait here”', 'He sits right there and keeps quiet until you tap “Walk again”.'],
      ['“Go to your stall”', 'He is gone then. Up here “Come out” brings him back.'],
      ['Painting, reading and adventures', 'He sits in the corner and explains the buttons. You can push him with your finger.'],
      ['Adventure together', 'Tap him, then “Do something together” and “Adventure”.']
    ]
  },
  es: {
    title: 'El establo de Lambi',
    level: '¿Cuánto se mueve Lambi?',
    levels: { active: 'Activo', calm: 'Menos activo', off: 'Inactivo' },
    levelHints: {
      active: 'Pasea, da consejos y propone juegos.',
      calm: 'Salta poco y habla poco por su cuenta.',
      off: 'Lambi no está.'
    },
    volume: 'Volumen',
    mute: 'Silencio',
    unmute: 'Con sonido',
    silent: 'Mudo',
    inside: 'Lambi está en su establo.',
    outside: 'Lambi está paseando.',
    comeOut: 'Sal',
    goIn: 'Vete al establo',
    howTitle: 'Cómo se usa Lambi',
    how: [
      ['Tócalo', '«Tengo una pregunta» o «Hacer algo juntos».'],
      ['Mantén pulsado y arrastra', 'Lo llevas a otro sitio.'],
      ['Mantén pulsado sin mover', 'Lo acaricias.'],
      ['«Espera aquí»', 'Se queda sentado justo ahí y callado hasta que tocas «Vuelve a pasear».'],
      ['«Vete al establo»', 'Entonces no está. Arriba lo llamas con «Sal».'],
      ['Al pintar, leer y en las aventuras', 'Se sienta en la esquina y explica los botones. Puedes moverlo con el dedo.'],
      ['Aventura juntos', 'Tócalo, luego «Hacer algo juntos» y «Aventura».']
    ]
  }
}
