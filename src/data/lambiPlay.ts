/** The words of "Lambi plays along" in the family games, of the statistics on the page "Spielen" and of the parents' switch (German, English, Spanish). */
import type { BotLevel } from '@/utils/lambiBot'
import type { LambiMood } from '@/use/useLambiPlayer'

export type PlayLang = 'de' | 'en' | 'es'

export interface LambiPlayUi {
  /** Her seat on the players page: a tap takes her into the round or out of it. */
  title: string
  how: string
  levels: Record<BotLevel, string>
  hints: Record<BotLevel, string>
  /** While she is on turn. */
  turn: string
  /** Her tip in a game: the button, and how many are left. */
  tip: string
  tipLeft: string
  /** The statistics below her stall: who has won how often in which game. */
  winsTitle: string
  winsEmpty: string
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
    how: 'Wie gut spielt Lambi?',
    levels: { easy: 'Leicht', medium: 'Mittel', strong: 'Stark', auto: 'Wie ich' },
    hints: {
      easy: 'Lambi vergisst viel und rät oft.',
      medium: 'Lambi passt gut auf.',
      strong: 'Lambi merkt sich fast alles.',
      auto: 'Lambi spielt ungefähr so gut wie du. Gewinnst du oft, strengt sie sich mehr an.'
    },
    turn: 'Lambi ist dran …',
    tip: 'Lambi, hilf mir',
    tipLeft: 'Noch {n}',
    winsTitle: 'Wer hat wie oft gewonnen?',
    winsEmpty: 'Noch keine Runde zu zweit gespielt. Nach dem ersten Spiel steht hier, wer gewonnen hat.',
    parentTitle: 'Lambi als Mitspielerin',
    parentAllow: 'Lambi darf mitspielen',
    parentAllowHint: 'Lambi kann in den Familien-Spielen einen eigenen Platz bekommen. Alles wird auf dem Gerät ausgerechnet, nichts geht ins Netz.',
    parentMax: 'Höchste Stufe',
    yes: 'Ja',
    no: 'Nein'
  },
  en: {
    title: 'Lambi plays along',
    how: 'How well does Lambi play?',
    levels: { easy: 'Easy', medium: 'Medium', strong: 'Strong', auto: 'Like me' },
    hints: {
      easy: 'Lambi forgets a lot and often guesses.',
      medium: 'Lambi pays good attention.',
      strong: 'Lambi remembers almost everything.',
      auto: 'Lambi plays about as well as you. If you win a lot, she tries harder.'
    },
    turn: "It is Lambi's turn …",
    tip: 'Lambi, help me',
    tipLeft: '{n} left',
    winsTitle: 'Who has won how often?',
    winsEmpty: 'No round for two played yet. After the first game you will see here who won.',
    parentTitle: 'Lambi as a player',
    parentAllow: 'Lambi may play along',
    parentAllowHint: 'Lambi can have a seat of her own in the family games. Everything is worked out on the device, nothing goes online.',
    parentMax: 'Highest level',
    yes: 'Yes',
    no: 'No'
  },
  es: {
    title: 'Lambi juega contigo',
    how: '¿Qué tal juega Lambi?',
    levels: { easy: 'Fácil', medium: 'Medio', strong: 'Fuerte', auto: 'Como yo' },
    hints: {
      easy: 'Lambi olvida mucho y adivina a menudo.',
      medium: 'Lambi presta mucha atención.',
      strong: 'Lambi se acuerda de casi todo.',
      auto: 'Lambi juega más o menos como tú. Si ganas mucho, se esfuerza más.'
    },
    turn: 'Le toca a Lambi …',
    tip: 'Lambi, ayúdame',
    tipLeft: 'Quedan {n}',
    winsTitle: '¿Quién ha ganado cuántas veces?',
    winsEmpty: 'Aún no se ha jugado ninguna ronda de dos. Después del primer juego verás aquí quién ganó.',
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
export const PLAY_MORE: Record<'yourTurn' | 'youWon' | 'iWon' | 'even' | 'tip', Record<PlayLang, string>> = {
  yourTurn: { de: 'Du bist dran!', en: 'Your turn!', es: '¡Te toca!' },
  youWon: { de: 'Du hast gewonnen! Das war ein schönes Spiel.', en: 'You won! That was a lovely game.', es: '¡Has ganado! Fue un juego bonito.' },
  iWon: { de: 'Diesmal habe ich gewonnen. Spielen wir noch einmal?', en: 'This time I won. Shall we play again?', es: 'Esta vez gané yo. ¿Jugamos otra vez?' },
  even: { de: 'Gleichstand! Wir sind gleich gut.', en: 'A tie! We are just as good.', es: '¡Empate! Somos igual de buenos.' },
  tip: { de: 'Schau mal hier.', en: 'Look here.', es: 'Mira aquí.' }
}
/** After she has painted a field at the sheet (heard and shown only with a recording). */
export const PAINTED_SAYS: Record<PlayLang, string> = { de: 'Fertig! Jetzt bist du dran.', en: 'Done! Now it is your turn.', es: '¡Listo! Ahora te toca a ti.' }
