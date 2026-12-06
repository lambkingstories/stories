/** The words of "Lambi plays along" in the family games, of her place "Spielen" and of the parents' switch (German, English, Spanish). */
import type { BotLevel } from '@/utils/lambiBot'
import type { LambiMood, LambiPlayMode } from '@/use/useLambiPlayer'

export type PlayLang = 'de' | 'en' | 'es'

export interface LambiPlayUi {
  title: string
  sub: string
  modes: Record<LambiPlayMode, string>
  modeHints: Record<LambiPlayMode, string>
  how: string
  levels: Record<BotLevel, string>
  hints: Record<BotLevel, string>
  /** While she is on turn. */
  turn: string
  /** The team of everybody with her (name in the bar of the game). */
  team: string
  /** The end of a round that was played together: `{n}` points or pairs. */
  togetherEnd: string
  togetherMoves: string
  /** Her tip in a game: the button, and how many are left. */
  tip: string
  tipLeft: string
  /** Her place "Spielen": the game of the day, the shelf, what her stall gets. */
  dayTitle: string
  dayGo: string
  shelfTitle: string
  shelfYou: string
  shelfLambi: string
  shelfTie: string
  shelfTogether: string
  shelfEmpty: string
  thingsTitle: string
  thingsNext: string
  thingsAll: string
  favTitle: string
  /** The parents' sheet. */
  parentTitle: string
  parentAllow: string
  parentAllowHint: string
  parentMax: string
  yes: string
  no: string
}

export const LAMBI_PLAY_UI: Record<PlayLang, LambiPlayUi> = {
  de: {
    title: 'Lambi spielt mit',
    sub: 'Niemand da zum Spielen? Lambi setzt sich dazu.',
    modes: { off: 'Ohne Lambi', versus: 'Gegen Lambi', together: 'Mit Lambi zusammen' },
    modeHints: { off: '', versus: 'Wer sammelt mehr?', together: 'Ihr seid ein Team und sammelt gemeinsam.' },
    how: 'Wie gut spielt Lambi?',
    levels: { easy: 'Leicht', medium: 'Mittel', strong: 'Stark', auto: 'Wie ich' },
    hints: {
      easy: 'Lambi vergisst viel und rät oft.',
      medium: 'Lambi passt gut auf.',
      strong: 'Lambi merkt sich fast alles.',
      auto: 'Lambi spielt ungefähr so gut wie du. Gewinnst du oft, strengt sie sich mehr an.'
    },
    turn: 'Lambi ist dran …',
    team: 'Zusammen',
    togetherEnd: 'Geschafft! Zusammen habt ihr {n}.',
    togetherMoves: 'Geschafft! Zusammen in {n} Zügen.',
    tip: 'Lambi, hilf mir',
    tipLeft: 'Noch {n}',
    dayTitle: 'Lambis Spiel des Tages',
    dayGo: 'Mit Lambi spielen',
    shelfTitle: 'Lambis Pokalregal',
    shelfYou: 'Du',
    shelfLambi: 'Lambi',
    shelfTie: 'Gleichstand',
    shelfTogether: 'Zusammen',
    shelfEmpty: 'Noch leer. Spiel eine Runde mit Lambi!',
    thingsTitle: 'Lambis Stall wächst',
    thingsNext: 'Noch {n}× mit Lambi spielen, dann kommt: {thing}',
    thingsAll: 'Lambi hat alles für ihren Stall.',
    favTitle: 'Das spielst du am liebsten',
    parentTitle: 'Lambi als Mitspielerin',
    parentAllow: 'Lambi darf mitspielen',
    parentAllowHint: 'Lambi kann in den Familien-Spielen einen eigenen Platz bekommen. Alles wird auf dem Gerät ausgerechnet, nichts geht ins Netz.',
    parentMax: 'Höchste Stufe',
    yes: 'Ja',
    no: 'Nein'
  },
  en: {
    title: 'Lambi plays along',
    sub: 'Nobody there to play with? Lambi joins in.',
    modes: { off: 'Without Lambi', versus: 'Against Lambi', together: 'Together with Lambi' },
    modeHints: { off: '', versus: 'Who collects more?', together: 'You are one team and collect together.' },
    how: 'How well does Lambi play?',
    levels: { easy: 'Easy', medium: 'Medium', strong: 'Strong', auto: 'Like me' },
    hints: {
      easy: 'Lambi forgets a lot and often guesses.',
      medium: 'Lambi pays good attention.',
      strong: 'Lambi remembers almost everything.',
      auto: 'Lambi plays about as well as you. If you win a lot, she tries harder.'
    },
    turn: "It is Lambi's turn …",
    team: 'Together',
    togetherEnd: 'Done! Together you have {n}.',
    togetherMoves: 'Done! Together in {n} moves.',
    tip: 'Lambi, help me',
    tipLeft: '{n} left',
    dayTitle: "Lambi's game of the day",
    dayGo: 'Play with Lambi',
    shelfTitle: "Lambi's trophy shelf",
    shelfYou: 'You',
    shelfLambi: 'Lambi',
    shelfTie: 'Even',
    shelfTogether: 'Together',
    shelfEmpty: 'Still empty. Play a round with Lambi!',
    thingsTitle: "Lambi's stall grows",
    thingsNext: 'Play {n}× more with Lambi, then comes: {thing}',
    thingsAll: 'Lambi has everything for her stall.',
    favTitle: 'What you like to play most',
    parentTitle: 'Lambi as a player',
    parentAllow: 'Lambi may play along',
    parentAllowHint: 'Lambi can have a seat of her own in the family games. Everything is worked out on the device, nothing goes online.',
    parentMax: 'Highest level',
    yes: 'Yes',
    no: 'No'
  },
  es: {
    title: 'Lambi juega contigo',
    sub: '¿No hay nadie para jugar? Lambi se apunta.',
    modes: { off: 'Sin Lambi', versus: 'Contra Lambi', together: 'Junto con Lambi' },
    modeHints: { off: '', versus: '¿Quién reúne más?', together: 'Sois un equipo y reunís juntos.' },
    how: '¿Qué tal juega Lambi?',
    levels: { easy: 'Fácil', medium: 'Medio', strong: 'Fuerte', auto: 'Como yo' },
    hints: {
      easy: 'Lambi olvida mucho y adivina a menudo.',
      medium: 'Lambi presta mucha atención.',
      strong: 'Lambi se acuerda de casi todo.',
      auto: 'Lambi juega más o menos como tú. Si ganas mucho, se esfuerza más.'
    },
    turn: 'Le toca a Lambi …',
    team: 'Juntos',
    togetherEnd: '¡Hecho! Juntos tenéis {n}.',
    togetherMoves: '¡Hecho! Juntos en {n} jugadas.',
    tip: 'Lambi, ayúdame',
    tipLeft: 'Quedan {n}',
    dayTitle: 'El juego del día de Lambi',
    dayGo: 'Jugar con Lambi',
    shelfTitle: 'La estantería de trofeos de Lambi',
    shelfYou: 'Tú',
    shelfLambi: 'Lambi',
    shelfTie: 'Empate',
    shelfTogether: 'Juntos',
    shelfEmpty: 'Aún vacía. ¡Juega una ronda con Lambi!',
    thingsTitle: 'El establo de Lambi crece',
    thingsNext: 'Juega {n}× más con Lambi y llega: {thing}',
    thingsAll: 'Lambi ya tiene todo para su establo.',
    favTitle: 'Lo que más te gusta jugar',
    parentTitle: 'Lambi como jugadora',
    parentAllow: 'Lambi puede jugar',
    parentAllowHint: 'Lambi puede tener su propio sitio en los juegos de familia. Todo se calcula en el dispositivo, nada sale a internet.',
    parentMax: 'Nivel más alto',
    yes: 'Sí',
    no: 'No'
  }
}

/**
 * What she says at the table (Anton: a voice for playing). A line is only heard, and only then shown, when it has a recording
 * (D:\Claude\Lektorat\Lambi-Stimme, list `spiel-saetze.json`); without one she shows her feeling in silence. No device voice, ever.
 */
export const PLAY_SAYS: Record<Exclude<LambiMood, 'idle'>, Record<PlayLang, string[]>> = {
  think: { de: ['Ich bin dran!'], en: ['My turn!'], es: ['¡Me toca!'] },
  glad: { de: ['Juhu, das passt!', 'Das habe ich gefunden!'], en: ['Yay, that fits!', 'I found that one!'], es: ['¡Bien, encaja!', '¡Lo encontré!'] },
  oops: { de: ['Oh, knapp daneben!', 'Hm, das war es nicht.'], en: ['Oh, so close!', 'Hm, that was not it.'], es: ['¡Uy, casi!', 'Hm, no era ese.'] },
  cheer: { de: ['Gut gemacht!', 'Super, weiter so!'], en: ['Well done!', 'Great, keep going!'], es: ['¡Bien hecho!', '¡Genial, sigue así!'] }
}
/** More lines for the recording list (the turn of the child, the end of a round, her tip). */
export const PLAY_MORE: Record<'yourTurn' | 'youWon' | 'iWon' | 'even' | 'together' | 'tip', Record<PlayLang, string>> = {
  yourTurn: { de: 'Du bist dran!', en: 'Your turn!', es: '¡Te toca!' },
  youWon: { de: 'Du hast gewonnen! Das war ein schönes Spiel.', en: 'You won! That was a lovely game.', es: '¡Has ganado! Fue un juego bonito.' },
  iWon: { de: 'Diesmal habe ich gewonnen. Spielen wir noch einmal?', en: 'This time I won. Shall we play again?', es: 'Esta vez gané yo. ¿Jugamos otra vez?' },
  even: { de: 'Gleichstand! Wir sind gleich gut.', en: 'A tie! We are just as good.', es: '¡Empate! Somos igual de buenos.' },
  together: { de: 'Das haben wir zusammen geschafft!', en: 'We did that together!', es: '¡Lo hemos logrado juntos!' },
  tip: { de: 'Schau mal hier.', en: 'Look here.', es: 'Mira aquí.' }
}
/** After she has painted a field at the sheet (heard and shown only with a recording). */
export const PAINTED_SAYS: Record<PlayLang, string> = { de: 'Fertig! Jetzt bist du dran.', en: 'Done! Now it is your turn.', es: '¡Listo! Ahora te toca a ti.' }

/**
 * What her stall gets for rounds played with her (Anton: the stall grows). The pictures come from Codex (`images/maskottchen/stall-dinge/<id>.webp`);
 * until a picture is there only its name stands in the list.
 */
export interface StallThing {
  id: string
  /** After this many rounds with her. */
  rounds: number
  name: Record<PlayLang, string>
}
export const STALL_THINGS: readonly StallThing[] = [
  { id: 'glocke', rounds: 3, name: { de: 'eine Glocke', en: 'a bell', es: 'una campana' } },
  { id: 'decke', rounds: 8, name: { de: 'eine warme Decke', en: 'a warm blanket', es: 'una manta calentita' } },
  { id: 'laterne', rounds: 15, name: { de: 'eine Laterne', en: 'a lantern', es: 'un farol' } },
  { id: 'blumen', rounds: 25, name: { de: 'ein Blumenkasten', en: 'a flower box', es: 'una jardinera' } },
  { id: 'bild', rounds: 40, name: { de: 'ein Bild an der Wand', en: 'a picture on the wall', es: 'un cuadro en la pared' } }
]
/** The things she has after `rounds` rounds, and the next one (or null). */
export function stallThings(rounds: number): { have: StallThing[]; next: StallThing | null } {
  return { have: STALL_THINGS.filter((t) => rounds >= t.rounds), next: STALL_THINGS.find((t) => rounds < t.rounds) ?? null }
}

/** The games in which she can play along, for the game of the day (route, name key of the family games). */
export const LAMBI_GAMES = [
  { id: 'memory', route: 'app-family-memory' },
  { id: 'quiz', route: 'app-family-quiz' },
  { id: 'order', route: 'app-family-order' },
  { id: 'wortreise', route: 'app-family-wortreise' }
] as const
export type LambiGameId = (typeof LAMBI_GAMES)[number]['id']
/** The game of a day (the same all day, another one the next day). */
export function gameOfDay(date: Date = new Date()) {
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000)
  return LAMBI_GAMES[((day % LAMBI_GAMES.length) + LAMBI_GAMES.length) % LAMBI_GAMES.length]!
}
