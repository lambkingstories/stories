/** The welcome of the adventures comes once (Anton, 22.12.2026); this is kept on the device. */
export const INTRO_KEY = 'lk-adventure-intro-v1'

export function introSeen(): boolean {
  try {
    return localStorage.getItem(INTRO_KEY) === '1'
  } catch {
    return true
  }
}

export function rememberIntro() {
  try {
    localStorage.setItem(INTRO_KEY, '1')
  } catch {
    // not remembered in a private window
  }
}
