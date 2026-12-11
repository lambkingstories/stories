import { ref } from 'vue'

/**
 * Faster rounds in the two board games (Anton 12.12.2026: "der Spielfluss muss beschleunigt werden können"): one switch for the whole device. In fast
 * mode the die turns and settles quicker, the sheep and scouts walk their steps in half the time, and Lamby thinks less long. Kept on the device.
 */
const KEY = 'lk-board-fast-v1'

const read = (): boolean => {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

const fast = ref(read())

export default function useBoardSpeed() {
  function set(on: boolean) {
    if (fast.value !== on) toggle()
  }
  function toggle() {
    fast.value = !fast.value
    try {
      localStorage.setItem(KEY, fast.value ? '1' : '0')
    } catch {
      // only until the app is closed
    }
  }
  /** A time of the normal speed, shortened in fast mode. */
  const ms = (normal: number): number => (fast.value ? Math.round(normal * 0.4) : normal)
  return { fast, toggle, set, ms }
}
