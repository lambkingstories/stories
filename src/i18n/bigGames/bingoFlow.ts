/**
 * The texts of the course of the Bible bingo in "Familien-Spiele v2" (the players page and "How to play"), german, english, spanish.
 * Merged into `app.bigGames.bingoFlow` (see `index.ts`). They only say what the game does anyway; the name of the game and the other lines
 * (`app.bingo.cardHelp`, the ways and levels) come from the texts of the game itself. From `vsLamby` on: the round against Lamby and the
 * winner screen at the table.
 */
export default {
  de: {
    whoHere: 'Wer spielt auf diesem Handy?',
    rule1: 'Jeder hat eine Karte mit 16 Personen aus der Bibel.',
    rule2: 'Eine Person nach der anderen wird genannt, mit dem Namen oder mit drei Hinweisen.',
    rule4: 'Wer eine volle Reihe, Spalte oder Diagonale hat, ruft „Bingo!“.',
    vsLamby: 'Gegen Lamby',
    vsText: 'Du allein: Das Handy nennt die Namen.',
    vsHelp: 'Hast du die Person? Tipp sie an!',
    herCard: 'Lambys Karte',
    herBingo: 'Lamby ruft: Bingo!',
    youWon: 'Du hast gewonnen!',
    herWon: 'Lamby hat gewonnen!',
    tie: 'Gleichstand!',
    after: 'Bingo nach {n} Personen.',
    yourCard: 'Deine Karte',
    confirm: 'Stimmt! Ich habe gewonnen',
    confirmText: 'Eine volle Linie! Spielt gleich noch einmal.'
  },
  en: {
    whoHere: 'Who is playing on this phone?',
    rule1: 'Everybody has a card with 16 people from the Bible.',
    rule2: 'One person after the other is called, by name or with three hints.',
    rule4: 'Whoever has a full row, column or diagonal calls "Bingo!".',
    vsLamby: 'Against Lamby',
    vsText: 'Just you: the phone calls the names.',
    vsHelp: 'Do you have this person? Tap it!',
    herCard: "Lamby's card",
    herBingo: 'Lamby calls: Bingo!',
    youWon: 'You have won!',
    herWon: 'Lamby has won!',
    tie: 'It is a tie!',
    after: 'Bingo after {n} people.',
    yourCard: 'Your card',
    confirm: 'Checked! I have won',
    confirmText: 'A full line! Play another round right away.'
  },
  es: {
    whoHere: '¿Quién juega en este móvil?',
    rule1: 'Cada uno tiene un cartón con 16 personajes de la Biblia.',
    rule2: 'Se nombra a una persona tras otra, por su nombre o con tres pistas.',
    rule4: 'Quien tenga una fila, columna o diagonal completa grita «¡Bingo!».',
    vsLamby: 'Contra Lamby',
    vsText: 'Tú solo: el móvil dice los nombres.',
    vsHelp: '¿Tienes a esta persona? ¡Tócala!',
    herCard: 'El cartón de Lamby',
    herBingo: 'Lamby canta: ¡Bingo!',
    youWon: '¡Has ganado!',
    herWon: '¡Ha ganado Lamby!',
    tie: '¡Empate de los dos!',
    after: 'Bingo después de {n} personas.',
    yourCard: 'Tu cartón',
    confirm: '¡Comprobado! He ganado',
    confirmText: '¡Una línea completa! Jugad otra ronda.'
  }
}
