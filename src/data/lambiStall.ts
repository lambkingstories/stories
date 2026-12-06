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
  /** What she does in the stall at the moment. */
  eating: string
  drinking: string
  /** Feeding her (Anton 6.12.2026). */
  hay: string
  water: string
  wantsBoth: string
  wantsEat: string
  wantsDrink: string
  satisfied: string
  coming: string
  /** The title of her settings under "Me". */
  settingsTitle: string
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
    eating: 'Lambi frisst gerade Heu.',
    drinking: 'Lambi trinkt gerade Wasser.',
    hay: 'Heu geben',
    water: 'Wasser geben',
    wantsBoth: 'Lambi hat Hunger und Durst.',
    wantsEat: 'Lambi hat Hunger.',
    wantsDrink: 'Lambi hat Durst.',
    satisfied: 'Lambi ist satt und hat genug getrunken.',
    coming: 'Lambi kommt gleich zum Stall!',
    settingsTitle: 'Lambi',
    comeOut: 'Komm raus',
    goIn: 'Geh zum Stall',
    howTitle: 'So bedienst du Lambi',
    how: [
      ['Ton', 'Beim Start ist sie still. Tipp sie an und dann auf „Ton an“. Mit „Stumm“ ist sie wieder still.'],
      ['Antippen', 'Seite erklären, Fragen, Spielen (auch Kunststücke) oder etwas über sie.'],
      ['Mit dem Finger über sie fahren oder dreimal tippen', 'Du streichelst sie.'],
      ['Gedrückt halten und ziehen', 'Du trägst sie an eine andere Stelle.'],
      ['„Warte hier“', 'Sie bleibt genau dort sitzen und ist still, bis du „Lauf wieder“ antippst.'],
      ['„Geh zum Stall“', 'Sie ist dann weg. Hier oben holst du sie mit „Komm raus“ wieder.'],
      ['Hunger und Durst', 'Jede Stunde hat Lambi Hunger und Durst. Gib ihr im Stall Heu und Wasser.'],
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
    eating: 'Lambi is eating hay.',
    drinking: 'Lambi is drinking water.',
    hay: 'Give hay',
    water: 'Give water',
    wantsBoth: 'Lambi is hungry and thirsty.',
    wantsEat: 'Lambi is hungry.',
    wantsDrink: 'Lambi is thirsty.',
    satisfied: 'Lambi is full and has had enough to drink.',
    coming: 'Lambi is coming to the stall!',
    settingsTitle: 'Lambi',
    comeOut: 'Come out',
    goIn: 'Go to your stall',
    howTitle: 'How to use Lambi',
    how: [
      ['Sound', 'She is quiet when the app starts. Tap her and then “Sound on”. “Mute” makes her quiet again.'],
      ['Tap her', 'Explain the page, questions, play (tricks, too) or something about her.'],
      ['Move your finger over her or tap three times', 'You pet her.'],
      ['Hold and drag', 'You carry her to another place.'],
      ['“Wait here”', 'She sits right there and keeps quiet until you tap “Walk again”.'],
      ['“Go to your stall”', 'She is gone then. Up here “Come out” brings her back.'],
      ['Hunger and thirst', 'Every hour Lambi is hungry and thirsty. Give her hay and water in the stall.'],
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
    eating: 'Lambi está comiendo heno.',
    drinking: 'Lambi está bebiendo agua.',
    hay: 'Dar heno',
    water: 'Dar agua',
    wantsBoth: 'Lambi tiene hambre y sed.',
    wantsEat: 'Lambi tiene hambre.',
    wantsDrink: 'Lambi tiene sed.',
    satisfied: 'Lambi está llena y ha bebido bastante.',
    coming: '¡Lambi viene enseguida al establo!',
    settingsTitle: 'Lambi',
    comeOut: 'Sal',
    goIn: 'Vete al establo',
    howTitle: 'Cómo se usa Lambi',
    how: [
      ['Sonido', 'Al abrir la app está callada. Tócala y luego «Con sonido».'],
      ['Tócala', 'Explicar la página, preguntas, jugar (también trucos) o algo sobre ella.'],
      ['Pasa el dedo por encima o toca tres veces', 'La acaricias.'],
      ['Mantén pulsado y arrastra', 'La llevas a otro sitio.'],
      ['«Espera aquí»', 'Se queda sentada justo ahí y callada hasta que tocas «Vuelve a pasear».'],
      ['«Vete al establo»', 'Entonces no está. Arriba la llamas con «Sal».'],
      ['Hambre y sed', 'Cada hora Lambi tiene hambre y sed. Dale heno y agua en el establo.'],
      ['Al pintar, leer y en las aventuras', 'Se sienta en la esquina y explica los botones. Puedes moverla con el dedo.'],
      ['Aventura juntos', 'Tócala, luego «Hacer algo juntos» y «Aventura».']
    ]
  }
}
