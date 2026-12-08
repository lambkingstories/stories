/** The words of "Lamby's stall" in the settings (read, not spoken). The rows of "how" say what Lamby really does: keep them in step with him. */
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
  /** Feeding her (Anton 6.12.2026): one small round carrot in the stall; these words are read to those who cannot see it. */
  wantsEat: string
  /** The carrot while she is not hungry: it can be given all the same. */
  giveCarrot: string
  coming: string
  /** What she says when she has had her carrots (recorded). */
  full: string
  /** The round button at the stall that opens her settings, the cross of that window, and the line of the stall while she is switched off. */
  settingsOpen: string
  close: string
  offHint: string
  /** The title of her settings under "Me". */
  settingsTitle: string
  comeOut: string
  goIn: string
  howTitle: string
  how: [string, string][]
}

export const STALL_UI: Record<LambiLang, StallWords> = {
  de: {
    title: 'Lambys Stall',
    level: 'Wie aktiv ist Lamby?',
    levels: { active: 'Aktiv', calm: 'Weniger aktiv', off: 'Inaktiv' },
    levelHints: {
      active: 'Sie läuft herum, gibt Tipps und schlägt Spiele vor.',
      calm: 'Sie hüpft selten und spricht selten von sich aus.',
      off: 'Lamby ist nicht da.'
    },
    volume: 'Lautstärke',
    mute: 'Stumm',
    unmute: 'Ton an',
    silent: 'Stumm',
    inside: 'Lamby ist in ihrem Stall.',
    outside: 'Lamby ist unterwegs.',
    eating: 'Lamby frisst gerade.',
    wantsEat: 'Lamby hat Hunger. Gib ihr eine Möhre.',
    giveCarrot: 'Gib Lamby eine Möhre.',
    settingsOpen: 'Lamby einstellen und alles über Lamby',
    close: 'Schließen',
    offHint: 'Lamby ist ausgeschaltet. Mit dem runden Knopf holst du sie zurück.',
    coming: 'Lamby kommt gleich zum Stall!',
    full: 'Danke, ich bin satt!',
    settingsTitle: 'Lamby',
    comeOut: 'Komm raus',
    goIn: 'Geh zum Stall',
    howTitle: 'So bedienst du Lamby',
    how: [
      ['Ton', 'Beim Start ist sie still. Tipp sie an und dann auf „Ton an“. Mit „Stumm“ ist sie wieder still.'],
      ['Antippen', 'Drei Knöpfe: Seite erklären, eine Frage stellen oder zusammen etwas machen.'],
      ['Mit dem Finger über sie fahren oder dreimal tippen', 'Du streichelst sie.'],
      ['Gedrückt halten und ziehen', 'Du trägst sie an eine andere Stelle.'],
      ['„Komm mit“ / „Bleib hier“', 'Sie läuft mit dir durch die App. Sonst wartet sie auf der Startseite.'],
      ['„Geh zum Stall“', 'Sie ist dann weg. Hier in ihrem Stall holst du sie mit „Komm raus“ wieder.'],
      ['Möhre', 'Tipp die Möhre in ihrem Stall an, dann kommt sie und frisst. Ihr Heu frisst sie von selbst.'],
      ['Beim Malen, Lesen und im Abenteuer', 'Mit „Komm mit“ sitzt sie in der Ecke und erklärt die Knöpfe. Du kannst sie verschieben.'],
      ['Gemeinsam ins Abenteuer', 'Antippen, dann „Zusammen etwas machen“ und „Abenteuer“.']
    ]
  },
  en: {
    title: 'Lamby’s stall',
    level: 'How active is Lamby?',
    levels: { active: 'Active', calm: 'Less active', off: 'Inactive' },
    levelHints: {
      active: 'She walks around, gives tips and suggests games.',
      calm: 'She rarely hops about and rarely speaks up by himself.',
      off: 'Lamby is not there.'
    },
    volume: 'Volume',
    mute: 'Mute',
    unmute: 'Sound on',
    silent: 'Mute',
    inside: 'Lamby is in her stall.',
    outside: 'Lamby is out and about.',
    eating: 'Lamby is eating.',
    wantsEat: 'Lamby is hungry. Give her a carrot.',
    giveCarrot: 'Give Lamby a carrot.',
    settingsOpen: 'Lamby’s settings and all about Lamby',
    close: 'Close',
    offHint: 'Lamby is switched off. The round button brings her back.',
    coming: 'Lamby is coming to the stall!',
    full: 'Thank you, I am full!',
    settingsTitle: 'Lamby',
    comeOut: 'Come out',
    goIn: 'Go to your stall',
    howTitle: 'How to use Lamby',
    how: [
      ['Sound', 'She is quiet when the app starts. Tap her and then “Sound on”. “Mute” makes her quiet again.'],
      ['Tap her', 'Three buttons: explain the page, ask a question or do something together.'],
      ['Move your finger over her or tap three times', 'You pet her.'],
      ['Hold and drag', 'You carry her to another place.'],
      ['“Come along” / “Stay here”', 'She walks through the app with you. Else she waits on the start page.'],
      ['“Go to your stall”', 'She is gone then. Here in her stall, “Come out” brings her back.'],
      ['Carrot', 'Tap the carrot in her stall and she comes to eat it. She eats her hay by herself.'],
      ['Painting, reading and adventures', 'With “Come along” she sits in the corner and explains the buttons.'],
      ['Adventure together', 'Tap her, then “Do something together” and “Adventure”.']
    ]
  },
  es: {
    title: 'El establo de Lamby',
    level: '¿Cuánto se mueve Lamby?',
    levels: { active: 'Activa', calm: 'Menos activa', off: 'Inactiva' },
    levelHints: {
      active: 'Pasea, da consejos y propone juegos.',
      calm: 'Salta poco y habla poco por su cuenta.',
      off: 'Lamby no está.'
    },
    volume: 'Volumen',
    mute: 'Silencio',
    unmute: 'Con sonido',
    silent: 'Mudo',
    inside: 'Lamby está en su establo.',
    outside: 'Lamby está paseando.',
    eating: 'Lamby está comiendo.',
    wantsEat: 'Lamby tiene hambre. Dale una zanahoria.',
    giveCarrot: 'Dale una zanahoria a Lamby.',
    settingsOpen: 'Ajustes de Lamby y todo sobre Lamby',
    close: 'Cerrar',
    offHint: 'Lamby está apagada. Con el botón redondo vuelve.',
    coming: '¡Lamby viene enseguida al establo!',
    full: '¡Gracias, estoy llena!',
    settingsTitle: 'Lamby',
    comeOut: 'Sal',
    goIn: 'Vete al establo',
    howTitle: 'Cómo se usa Lamby',
    how: [
      ['Sonido', 'Al abrir la app está callada. Tócala y luego «Con sonido».'],
      ['Tócala', 'Tres botones: explicar la página, hacer una pregunta o hacer algo juntos.'],
      ['Pasa el dedo por encima o toca tres veces', 'La acaricias.'],
      ['Mantén pulsado y arrastra', 'La llevas a otro sitio.'],
      ['«Ven conmigo» / «Quédate aquí»', 'Pasea contigo por la app. Si no, espera en la página de inicio.'],
      ['«Vete al establo»', 'Entonces no está. Aquí, en su establo, la llamas con «Sal».'],
      ['Zanahoria', 'Toca la zanahoria de su establo y viene a comérsela. Su heno lo come ella sola.'],
      ['Al pintar, leer y en las aventuras', 'Con «Ven conmigo» se sienta en la esquina y explica los botones.'],
      ['Aventura juntos', 'Tócala, luego «Hacer algo juntos» y «Aventura».']
    ]
  }
}
