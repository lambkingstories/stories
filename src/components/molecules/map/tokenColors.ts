/**
 * The eight clearly different colours of the players (Anton 10.12.2026: "eight colours that can be told apart at a glance"): red, blue, green,
 * yellow, deep violet, orange, turquoise, black (no pink: next to violet it looked the same). The base (the socket) of a figure and its ring, disc and chip everywhere are painted in the colour of its
 * token. Order = the order of the eight figures (caravan, ship, camel, tent, tower, well, harp, fish).
 */
export const TOKEN_COLORS = ['#d7263d', '#1e66f5', '#2e9e44', '#f5c400', '#6a1b9a', '#f77f00', '#14b8c4', '#1f1f1f']
/** Their names, for the screen readers. */
export const TOKEN_COLOR_NAMES = {
  de: ['Rot', 'Blau', 'Grün', 'Gelb', 'Violett', 'Orange', 'Türkis', 'Schwarz'],
  en: ['Red', 'Blue', 'Green', 'Yellow', 'Violet', 'Orange', 'Turquoise', 'Black'],
  es: ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Violeta', 'Naranja', 'Turquesa', 'Negro']
} as const
/** The ink on a colour (dark on yellow and white-ish, white on the others). */
export const onTokenColor = (token: number) => (token === 3 ? '#3a2a00' : '#fff')
/** At most this many players. */
export const MAP_MAX_PLAYERS = 8
