/**
 * What Lambi says in the painting program (Anton 3.12.2026): he knows which picture of a coloring book is open (its title, text and Bible passage come with
 * the book) and has ideas for the colors; on a free sheet he suggests what could be painted. Short, warm, nothing is claimed that the picture does not say.
 */
import type { LambiLang } from './lambiTalk'

type L3<T> = Record<LambiLang, T>

export const PAINT_UI: L3<{ name: string; another: string; close: string; hello: string; ref: string }> = {
  de: { name: 'Lambi fragen', another: 'Noch eine Idee', close: 'Schließen', hello: 'Oh, das ist „{title}“!', ref: 'Die Geschichte steht in {ref}.' },
  en: { name: 'Ask Lambi', another: 'Another idea', close: 'Close', hello: 'Oh, this is “{title}”!', ref: 'You find the story in {ref}.' },
  es: { name: 'Preguntar a Lambi', another: 'Otra idea', close: 'Cerrar', hello: '¡Oh, esto es «{title}»!', ref: 'La historia está en {ref}.' }
}

/** What is heard for the greeting of a picture: its title and its Bible passage come from the book and cannot be recorded. */
export const PAINT_HELLO_SAID: L3<string> = { de: 'Oh, schau mal! Ein Bild aus deinem Malbuch.', en: 'Oh, look! A picture from your coloring book.', es: '¡Oh, mira! Un dibujo de tu libro para colorear.' }

/** What could be painted on an empty sheet. */
export const FREE_IDEAS: L3<string[]> = {
  de: [
    'Was malen wir? Vielleicht die Arche mit vielen Tieren?',
    'Wie wäre es mit einem großen Regenbogen?',
    'Mal mich doch mal! Mit Krone, bitte.',
    'Mal ein Boot auf dem See, mit hohen Wellen.',
    'Mal einen Hirten mit seinen Schafen.',
    'Mal den Himmel bei Nacht, mit ganz vielen Sternen.',
    'Mal etwas, wofür du heute dankbar bist.',
    'Mal deine Familie, alle zusammen.',
    'Mal einen Garten mit Bäumen, Blumen und Tieren.',
    'Mal Jona und den großen Fisch.',
    'Mal ein Bild für jemanden, der sich darüber freut.',
    'Mal ein Tier, das du besonders magst.'
  ],
  en: [
    'What shall we paint? Maybe the ark with lots of animals?',
    'How about a big rainbow?',
    'Paint me! With my crown, please.',
    'Paint a boat on the lake, with high waves.',
    'Paint a shepherd with his sheep.',
    'Paint the sky at night, with lots of stars.',
    'Paint something you are thankful for today.',
    'Paint your family, all together.',
    'Paint a garden with trees, flowers and animals.',
    'Paint Jonah and the big fish.',
    'Paint a picture for someone who will be glad to get it.',
    'Paint an animal you like very much.'
  ],
  es: [
    '¿Qué pintamos? ¿Quizá el arca con muchos animales?',
    '¿Qué tal un gran arcoíris?',
    '¡Píntame! Con mi corona, por favor.',
    'Pinta una barca en el lago, con olas altas.',
    'Pinta un pastor con sus ovejas.',
    'Pinta el cielo de noche, con muchas estrellas.',
    'Pinta algo por lo que hoy das gracias.',
    'Pinta a tu familia, todos juntos.',
    'Pinta un jardín con árboles, flores y animales.',
    'Pinta a Jonás y el gran pez.',
    'Pinta un dibujo para alguien que se alegrará.',
    'Pinta un animal que te guste mucho.'
  ]
}

/** Color ideas for what is named in the title or text of the picture (the words in lower case; a piece of a word is enough). */
export const PICTURE_IDEAS: { keys: L3<string[]>; idea: L3<string> }[] = [
  { keys: { de: ['regenbogen'], en: ['rainbow'], es: ['arcoiris', 'arco iris'] }, idea: { de: 'Beim Regenbogen kommt Rot nach oben, dann Orange, Gelb, Grün, Blau und Violett.', en: 'In a rainbow red is at the top, then orange, yellow, green, blue and violet.', es: 'En el arcoíris el rojo va arriba, luego naranja, amarillo, verde, azul y violeta.' } },
  { keys: { de: ['wasser', 'meer', ' see', 'flut', 'fluss', 'jordan', 'welle', 'sturm'], en: ['water', 'sea', 'lake', 'flood', 'river', 'wave', 'storm'], es: ['agua', 'mar', 'lago', 'diluvio', 'rio', 'ola', 'tormenta'] }, idea: { de: 'Fürs Wasser kannst du zwei Blautöne nehmen, einen hellen und einen dunklen.', en: 'For the water you can use two blues, a light one and a dark one.', es: 'Para el agua puedes usar dos azules, uno claro y otro oscuro.' } },
  { keys: { de: ['himmel', 'wolke'], en: ['sky', 'heaven', 'cloud'], es: ['cielo', 'nube'] }, idea: { de: 'Wie sieht dein Himmel aus: hellblau, abendrot oder dunkel mit Sternen?', en: 'What does your sky look like: light blue, sunset red or dark with stars?', es: '¿Cómo es tu cielo: celeste, rojo de atardecer u oscuro con estrellas?' } },
  { keys: { de: ['stern', 'nacht', 'mond'], en: ['star', 'night', 'moon'], es: ['estrella', 'noche', 'luna'] }, idea: { de: 'Mal die Nacht dunkelblau, dann leuchten die Sterne besonders schön.', en: 'Paint the night dark blue, then the stars shine extra bright.', es: 'Pinta la noche azul oscuro, así las estrellas brillan más.' } },
  { keys: { de: ['sonne', 'licht', 'morgen'], en: ['sun', 'light', 'morning'], es: ['sol', 'luz', 'manana'] }, idea: { de: 'Für das Licht probier Gelb in der Mitte und Orange am Rand.', en: 'For the light try yellow in the middle and orange at the edge.', es: 'Para la luz prueba amarillo en el centro y naranja en el borde.' } },
  { keys: { de: ['baum', 'garten', 'wiese', 'pflanz', 'blume', 'feld'], en: ['tree', 'garden', 'meadow', 'plant', 'flower', 'field'], es: ['arbol', 'jardin', 'prado', 'planta', 'flor', 'campo'] }, idea: { de: 'Nimm mehrere Grüntöne, dann sehen Bäume und Wiesen lebendig aus.', en: 'Use several greens, then trees and meadows look alive.', es: 'Usa varios verdes, así los árboles y prados parecen vivos.' } },
  { keys: { de: ['schaf', 'lamm', 'hirt'], en: ['sheep', 'lamb', 'shepherd'], es: ['oveja', 'cordero', 'pastor'] }, idea: { de: 'Schafe müssen nicht nur weiß sein. Ein bisschen Hellgrau macht sie flauschig.', en: 'Sheep need not be only white. A little light grey makes them fluffy.', es: 'Las ovejas no tienen que ser solo blancas. Un poco de gris claro las hace esponjosas.' } },
  { keys: { de: ['tier', 'loewe', 'elefant', 'giraffe', 'vogel', 'taube', 'fisch', 'esel', 'kamel'], en: ['animal', 'lion', 'elephant', 'giraffe', 'bird', 'dove', 'fish', 'donkey', 'camel'], es: ['animal', 'leon', 'elefante', 'jirafa', 'pajaro', 'paloma', 'pez', 'burro', 'camello'] }, idea: { de: 'Welches Tier malst du zuerst? Gib jedem sein eigenes Fell oder seine eigenen Federn.', en: 'Which animal do you paint first? Give each one its own fur or feathers.', es: '¿Qué animal pintas primero? Dale a cada uno su pelaje o sus plumas.' } },
  { keys: { de: ['arche', 'boot', 'schiff'], en: ['ark', 'boat', 'ship'], es: ['arca', 'barca', 'barco'] }, idea: { de: 'Fürs Holz passt Braun. Zieh mit einem dunkleren Braun feine Linien als Bretter.', en: 'Brown suits the wood. Draw fine lines in a darker brown for the planks.', es: 'El marrón va bien para la madera. Haz líneas finas más oscuras como tablas.' } },
  { keys: { de: ['berg', 'wueste', 'stein', 'fels', 'sand'], en: ['mountain', 'desert', 'stone', 'rock', 'sand'], es: ['montana', 'desierto', 'piedra', 'roca', 'arena'] }, idea: { de: 'Für Sand und Steine probier Beige, Ocker und ein warmes Grau.', en: 'For sand and stones try beige, ochre and a warm grey.', es: 'Para la arena y las piedras prueba beige, ocre y un gris cálido.' } },
  { keys: { de: ['koenig', 'krone', 'palast', 'thron'], en: ['king', 'crown', 'palace', 'throne', 'queen'], es: ['rey', 'corona', 'palacio', 'trono', 'reina'] }, idea: { de: 'Ein König braucht kräftige Farben. Wie wäre es mit Purpur und Gold?', en: 'A king needs strong colors. How about purple and gold?', es: 'Un rey necesita colores fuertes. ¿Qué tal púrpura y dorado?' } }
]

export const PAGE_IDEAS: L3<string[]> = {
  de: ['Fang mit der Figur an, die dir am besten gefällt.', 'Mal zuerst die großen Flächen, dann die kleinen.', 'Was passiert wohl gleich nach diesem Bild? Erzähl es mir beim Malen.', 'Welche Farbe passt zu den Gesichtern, wenn sie sich freuen?', 'Du darfst auch etwas dazumalen, was noch fehlt.'],
  en: ['Start with the figure you like best.', 'Paint the big areas first, then the small ones.', 'What might happen right after this picture? Tell me while you paint.', 'Which color do the faces have when they are glad?', 'You may add something that is still missing.'],
  es: ['Empieza por la figura que más te guste.', 'Pinta primero las zonas grandes y luego las pequeñas.', '¿Qué pasará justo después de este dibujo? Cuéntamelo mientras pintas.', '¿Qué color tienen las caras cuando están alegres?', 'También puedes añadir algo que falte.']
}

const plain = (s: string) => ` ${s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '')} `

export interface PaintPage {
  title: string
  text: string
  reference: string
}

/** Everything Lambi can say about this sheet, in the order he says it. With a page of a book he first names the picture, then the ideas that fit its words. */
export function paintLines(page: PaintPage | null, lang: LambiLang): string[] {
  if (!page || !page.title) return [...FREE_IDEAS[lang]]
  const ui = PAINT_UI[lang]
  const hello = ui.hello.replace('{title}', page.title) + (page.reference ? ' ' + ui.ref.replace('{ref}', page.reference) : '')
  // words are matched at their start (so that "mar" is not found in "smart"), the title and the text together
  const words = plain(`${page.title} ${page.text}`).replace(/[^a-z0-9]+/g, ' ')
  const fitting = PICTURE_IDEAS.filter((p) => p.keys[lang].some((k) => words.includes(' ' + plain(k).trim()))).map((p) => p.idea[lang])
  return [hello, ...fitting.slice(0, 4), ...PAGE_IDEAS[lang]]
}
