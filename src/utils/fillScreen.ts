/**
 * A family board game that runs fills the whole display (Anton 11.12.2026). In the app it is full already; in the browser of a phone the
 * browser's own bars are asked to step aside (an iPhone browser cannot: the game fills the window then). Only on a touch screen.
 */
export default function fillScreen(on: boolean): void {
  try {
    if (on) {
      if (!document.fullscreenElement && window.matchMedia?.('(pointer: coarse)').matches) void document.documentElement.requestFullscreen?.()?.catch(() => {})
    } else if (document.fullscreenElement) void document.exitFullscreen?.()?.catch(() => {})
  } catch {
    // the game fills the window then
  }
}
