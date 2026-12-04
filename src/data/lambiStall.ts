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
      active: 'Sie läuft herum, gibt Tipps und schlägt Spiele vor.',
      calm: 'Sie hüpft selten und spricht selten von sich aus.',
      off: 'Lambi ist nicht da.'
    },
    volume: 'Lautstärke',
    mute: 'Stumm',
    unmute: 'Ton an',
    silent: 'Stumm',
    inside: 'Lambi ist in ihrem Stall.',
    outside: 'Lambi ist unterwegs.',
    comeOut: 'Komm raus',
    goIn: 'Geh zum Stall',
    howTitle: 'So bedienst du Lambi',
    how: [
      ['Antippen', '„Ich habe eine Frage“ oder „Zusammen etwas machen“.'],
      ['Gedrückt halten und ziehen', 'Du trägst sie an eine andere Stelle.'],
      ['Gedrückt halten, ohne zu ziehen', 'Du streichelst sie.'],
      ['„Warte hier“', 'Sie bleibt genau dort sitzen und ist still, bis du „Lauf wieder“ antippst.'],
      ['„Geh zum Stall“', 'Sie ist dann weg. Hier oben holst du sie mit „Komm raus“ wieder.'],
      ['Beim Malen, Lesen und im Abenteuer', 'Sie sitzt in der Ecke und erklärt dir die Knöpfe. Mit dem Finger kannst du sie verschieben.'],
      ['Gemeinsam ins Abenteuer', 'Antippen, dann „Zusammen etwas machen“ und „Abenteuer“.']
    ]
  },
  en: {
    title: 'Lambi’s stall',
    level: 'How active is Lambi?',
    levels: { active: 'Active', calm: 'Less active', off: 'Inactive' },
    levelHints: {
      active: 'She walks around, gives tips and suggests games.',
      calm: 'She rarely hops about and rarely speaks up by himself.',
      off: 'Lambi is not there.'
    },
    volume: 'Volume',
    mute: 'Mute',
    unmute: 'Sound on',
    silent: 'Mute',
    inside: 'Lambi is in her stall.',
    outside: 'Lambi is out and about.',
    comeOut: 'Come out',
    goIn: 'Go to your stall',
    howTitle: 'How to use Lambi',
    how: [
      ['Tap her', '“I have a question” or “Do something together”.'],
      ['Hold and drag', 'You carry her to another place.'],
      ['Hold without moving', 'You pet her.'],
      ['“Wait here”', 'She sits right there and keeps quiet until you tap “Walk again”.'],
      ['“Go to your stall”', 'She is gone then. Up here “Come out” brings her back.'],
      ['Painting, reading and adventures', 'She sits in the corner and explains the buttons. You can push her with your finger.'],
      ['Adventure together', 'Tap her, then “Do something together” and “Adventure”.']
    ]
  },
  es: {
    title: 'El establo de Lambi',
    level: '¿Cuánto se mueve Lambi?',
    levels: { active: 'Activa', calm: 'Menos activa', off: 'Inactiva' },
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
      ['Tócala', '«Tengo una pregunta» o «Hacer algo juntos».'],
      ['Mantén pulsado y arrastra', 'La llevas a otro sitio.'],
      ['Mantén pulsado sin mover', 'La acaricias.'],
      ['«Espera aquí»', 'Se queda sentada justo ahí y callada hasta que tocas «Vuelve a pasear».'],
      ['«Vete al establo»', 'Entonces no está. Arriba la llamas con «Sal».'],
      ['Al pintar, leer y en las aventuras', 'Se sienta en la esquina y explica los botones. Puedes moverla con el dedo.'],
      ['Aventura juntos', 'Tócala, luego «Hacer algo juntos» y «Aventura».']
    ]
  }
}
