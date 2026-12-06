/**
 * Lambi as a player of the family games: whether she plays along and how well (kept on the device, the same in all games).
 */
import { ref } from 'vue'
import { isBotLevel, type BotLevel } from '@/utils/lambiBot'

const KEY = 'lk-lambi-player-v1'

function load(): { on: boolean; level: BotLevel } {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { on?: unknown; level?: unknown } | null
    if (raw && typeof raw.on === 'boolean' && isBotLevel(raw.level)) return { on: raw.on, level: raw.level }
  } catch {
    // the standard
  }
  return { on: false, level: 'easy' }
}

const first = load()
const on = ref(first.on)
const level = ref<BotLevel>(first.level)

function keep() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ on: on.value, level: level.value }))
  } catch {
    // only until the app is closed
  }
}

export default function useLambiPlayer() {
  return {
    on,
    level,
    setOn(v: boolean) {
      on.value = v
      keep()
    },
    setLevel(v: BotLevel) {
      level.value = v
      keep()
    },
    /** For the tests. */
    reset() {
      on.value = false
      level.value = 'easy'
    }
  }
}
