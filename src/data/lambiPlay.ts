/** The words of "Lambi plays along" in the family games (German, English, Spanish). */
import type { BotLevel } from '@/utils/lambiBot'

export interface LambiPlayUi {
  title: string
  sub: string
  off: string
  on: string
  how: string
  levels: Record<BotLevel, string>
  hints: Record<BotLevel, string>
  /** While she is on turn. */
  turn: string
}

export const LAMBI_PLAY_UI: Record<'de' | 'en' | 'es', LambiPlayUi> = {
  de: {
    title: 'Lambi spielt mit',
    sub: 'Niemand da zum Spielen? Lambi setzt sich dazu.',
    off: 'Ohne Lambi',
    on: 'Mit Lambi',
    how: 'Wie gut spielt Lambi?',
    levels: { easy: 'Leicht', medium: 'Mittel', strong: 'Stark' },
    hints: { easy: 'Lambi vergisst viel und rät oft.', medium: 'Lambi passt gut auf.', strong: 'Lambi merkt sich fast alles.' },
    turn: 'Lambi ist dran …'
  },
  en: {
    title: 'Lambi plays along',
    sub: 'Nobody there to play with? Lambi joins in.',
    off: 'Without Lambi',
    on: 'With Lambi',
    how: 'How well does Lambi play?',
    levels: { easy: 'Easy', medium: 'Medium', strong: 'Strong' },
    hints: { easy: 'Lambi forgets a lot and often guesses.', medium: 'Lambi pays good attention.', strong: 'Lambi remembers almost everything.' },
    turn: "It is Lambi's turn …"
  },
  es: {
    title: 'Lambi juega contigo',
    sub: '¿No hay nadie para jugar? Lambi se apunta.',
    off: 'Sin Lambi',
    on: 'Con Lambi',
    how: '¿Qué tal juega Lambi?',
    levels: { easy: 'Fácil', medium: 'Medio', strong: 'Fuerte' },
    hints: { easy: 'Lambi olvida mucho y adivina a menudo.', medium: 'Lambi presta mucha atención.', strong: 'Lambi se acuerda de casi todo.' },
    turn: 'Le toca a Lambi …'
  }
}
