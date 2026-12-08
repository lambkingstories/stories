/**
 * The button that leads to a main page, for Lamby (she leaps onto it, frames it and explains it). The five tabs are in the bar at the bottom; "Me" is the
 * picture of the child at the top right (Anton 8.12.2026: "Ich" left the bar).
 */
export const TAB_INDEX: Readonly<Record<string, number>> = { start: 0, lesen: 1, abenteuer: 2, malen: 3, spielen: 4 }

export function tabButton(name: string): HTMLElement | undefined {
  if (name === 'ich') return document.querySelector<HTMLElement>('.app-head .me-btn') ?? undefined
  return document.querySelectorAll<HTMLElement>('nav.z-bottom-nav button.z-nav-btn')[TAB_INDEX[name] ?? -1]
}
