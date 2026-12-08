/** The words of "Lamby plays along" in the family games, of the statistics on the page "Spielen" and of the parents' switch (German, English, Spanish). */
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
  /** Setting the statistics back to nothing (Anton 8.12.2026): the button, the question and the two answers. */
  winsReset: string
  winsResetAsk: string
  winsResetYes: string
  winsResetNo: string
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
    title: 'Lamby spielt mit',
    how: 'Wie gut spielt Lamby?',
    levels: { easy: 'Leicht', medium: 'Mittel', strong: 'Stark', auto: 'Wie ich' },
    hints: {
      easy: 'Lamby vergisst viel und rät oft.',
      medium: 'Lamby passt gut auf.',
      strong: 'Lamby merkt sich fast alles.',
      auto: 'Lamby spielt ungefähr so gut wie du. Gewinnst du oft, strengt sie sich mehr an.'
    },
    turn: 'Lamby ist dran …',
    tip: 'Lamby, hilf mir',
    tipLeft: 'Noch {n}',
    winsTitle: 'Wer hat wie oft gewonnen?',
    winsEmpty: 'Noch keine Runde zu zweit gespielt. Nach dem ersten Spiel steht hier, wer gewonnen hat.',
    winsReset: 'Zurücksetzen',
    winsResetAsk: 'Alle Siege löschen und neu zählen?',
    winsResetYes: 'Ja, löschen',
    winsResetNo: 'Nein',
    parentTitle: 'Lamby als Mitspielerin',
    parentAllow: 'Lamby darf mitspielen',
    parentAllowHint: 'Lamby kann in den Familien-Spielen einen eigenen Platz bekommen. Alles wird auf dem Gerät ausgerechnet, nichts geht ins Netz.',
    parentMax: 'Höchste Stufe',
    yes: 'Ja',
    no: 'Nein'
  },
  en: {
    title: 'Lamby plays along',
    how: 'How well does Lamby play?',
    levels: { easy: 'Easy', medium: 'Medium', strong: 'Strong', auto: 'Like me' },
    hints: {
      easy: 'Lamby forgets a lot and often guesses.',
      medium: 'Lamby pays good attention.',
      strong: 'Lamby remembers almost everything.',
      auto: 'Lamby plays about as well as you. If you win a lot, she tries harder.'
    },
    turn: "It is Lamby's turn …",
    tip: 'Lamby, help me',
    tipLeft: '{n} left',
    winsTitle: 'Who has won how often?',
    winsEmpty: 'No round for two played yet. After the first game you will see here who won.',
    winsReset: 'Reset',
    winsResetAsk: 'Delete all wins and count anew?',
    winsResetYes: 'Yes, delete',
    winsResetNo: 'No',
    parentTitle: 'Lamby as a player',
    parentAllow: 'Lamby may play along',
    parentAllowHint: 'Lamby can have a seat of her own in the family games. Everything is worked out on the device, nothing goes online.',
    parentMax: 'Highest level',
    yes: 'Yes',
    no: 'No'
  },
  es: {
    title: 'Lamby juega contigo',
    how: '¿Qué tal juega Lamby?',
    levels: { easy: 'Fácil', medium: 'Medio', strong: 'Fuerte', auto: 'Como yo' },
    hints: {
      easy: 'Lamby olvida mucho y adivina a menudo.',
      medium: 'Lamby presta mucha atención.',
      strong: 'Lamby se acuerda de casi todo.',
      auto: 'Lamby juega más o menos como tú. Si ganas mucho, se esfuerza más.'
    },
    turn: 'Le toca a Lamby …',
    tip: 'Lamby, ayúdame',
    tipLeft: 'Quedan {n}',
    winsTitle: '¿Quién ha ganado cuántas veces?',
    winsEmpty: 'Aún no se ha jugado ninguna ronda de dos. Después del primer juego verás aquí quién ganó.',
    winsReset: 'Reiniciar',
    winsResetAsk: '¿Borrar todas las victorias y contar de nuevo?',
    winsResetYes: 'Sí, borrar',
    winsResetNo: 'No',
    parentTitle: 'Lamby como jugadora',
    parentAllow: 'Lamby puede jugar',
    parentAllowHint: 'Lamby puede tener su propio sitio en los juegos de familia. Todo se calcula en el dispositivo, nada sale a internet.',
    parentMax: 'Nivel más alto',
    yes: 'Sí',
    no: 'No'
  }
}

/**
 * What she says at the table (Anton: a voice for playing). A line is only heard, and only then shown, when it has a recording
 * (D:\Claude\Lektorat\Lamby-Stimme, list `spiel-saetze.json`); without one she shows her feeling in silence. No device voice, ever.
 */
export const PLAY_SAYS: Record<Exclude<LambiMood, 'idle'>, Record<PlayLang, string[]>> = {
  think: { de: ['Ich bin dran!'], en: ['My turn!'], es: ['¡Me toca!'] },
  glad: { de: ['Juhu, das passt!', 'Das habe ich gefunden!'], en: ['Yay, that fits!', 'I found that one!'], es: ['¡Bien, encaja!', '¡Lo encontré!'] },
  oops: { de: ['Oh, knapp daneben!', 'Hm, das war es nicht.'], en: ['Oh, so close!', 'Hm, that was not it.'], es: ['¡Uy, casi!', 'Hm, no era ese.'] },
  cheer: { de: ['Gut gemacht!', 'Super, weiter so!'], en: ['Well done!', 'Great, keep going!'], es: ['¡Bien hecho!', '¡Genial, sigue así!'] }
}
/** More lines for the recording list (the turn of the child, the end of a round, her tip). */
export const PLAY_MORE: Record<'yourTurn' | 'youWon' | 'iWon' | 'even' | 'tip' | 'bingo', Record<PlayLang, string>> = {
  yourTurn: { de: 'Du bist dran!', en: 'Your turn!', es: '¡Te toca!' },
  youWon: { de: 'Du hast gewonnen! Das war ein schönes Spiel.', en: 'You won! That was a lovely game.', es: '¡Has ganado! Fue un juego bonito.' },
  iWon: { de: 'Diesmal habe ich gewonnen. Spielen wir noch einmal?', en: 'This time I won. Shall we play again?', es: 'Esta vez gané yo. ¿Jugamos otra vez?' },
  even: { de: 'Gleichstand! Wir sind gleich gut.', en: 'A tie! We are just as good.', es: '¡Empate! Somos igual de buenos.' },
  tip: { de: 'Schau mal hier.', en: 'Look here.', es: 'Mira aquí.' },
  bingo: { de: 'Bingo!', en: 'Bingo!', es: '¡Bingo!' }
}
/** After she has painted a field at the sheet (heard and shown only with a recording). */
export const PAINTED_SAYS: Record<PlayLang, string> = { de: 'Fertig! Jetzt bist du dran.', en: 'Done! Now it is your turn.', es: '¡Listo! Ahora te toca a ti.' }
