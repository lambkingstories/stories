/**
 * Which books the child has looked into without having them: a hint for the parents in their overview ("In diese Bücher hat dein Kind hineingeschaut").
 * Only the ids, only on the device, only the newest few; the child is told nothing.
 */
import { ref } from 'vue'

const KEY = 'lk-looked-inside-v1'
const KEEP = 6

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, KEEP) : []
  } catch {
    return []
  }
}
const ids = ref<string[]>(read())

function write(list: string[]) {
  ids.value = list
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    // not remembered in a private window
  }
}

export default function useLookedInside() {
  return {
    ids,
    note: (id: string) => write([id, ...ids.value.filter((x) => x !== id)].slice(0, KEEP)),
    clear: () => write([])
  }
}
