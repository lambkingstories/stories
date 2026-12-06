/**
 * Who else is telling something (Anton 5.12.2026: Lamby talked over the read-aloud voice). Every player of a story, a good-night story, a family recording or the
 * sounds of a game says here that it is playing. While one plays Lamby is quiet by herself; when the child asks her something, the story waits and goes on after
 * her answer.
 */
import { ref } from 'vue'

export interface StorySource {
  pause: () => void
  resume: () => void
}

/** A story is being told (or waits for Lamby to finish). */
export const storyPlaying = ref(false)

const playing = new Map<unknown, StorySource>()
const held = new Map<unknown, StorySource>()
const startListeners = new Set<() => void>()
const update = () => (storyPlaying.value = playing.size + held.size > 0)

/** Called whenever a story begins (Lamby then stops talking). */
export const onStoryStart = (listener: () => void) => startListeners.add(listener)

export function storyStarted(key: unknown, source: StorySource) {
  held.delete(key)
  playing.set(key, source)
  update()
  startListeners.forEach((l) => l())
}

/** It has stopped by itself or was paused by the child. (A pause for Lamby does not count.) */
export function storyPaused(key: unknown) {
  playing.delete(key)
  update()
}

/** Its owner has stopped it for good (button, leaving the page): it must not start again after Lamby has spoken. */
export function forgetStory(key: unknown) {
  playing.delete(key)
  held.delete(key)
  update()
}

/** Pauses every story that is being told, for as long as Lamby speaks. */
export function holdStories() {
  for (const [key, source] of [...playing]) {
    playing.delete(key)
    held.set(key, source)
    source.pause()
  }
  update()
}

export function resumeStories() {
  for (const [key, source] of [...held]) {
    held.delete(key)
    playing.set(key, source)
    source.resume()
  }
  update()
}

/** A player of recordings: it reports itself from now on. */
export function trackStory(audio: HTMLAudioElement) {
  if (typeof audio.addEventListener !== 'function') return
  // (a story that is paused for Lamby again right after going on rejects its `play()`: it keeps waiting)
  const source: StorySource = { pause: () => audio.pause(), resume: () => void audio.play()?.catch(() => !held.has(audio) && forgetStory(audio)) }
  // the events come later than the call: by then the recording may already be paused or playing again, so what it does now counts
  audio.addEventListener('play', () => {
    if (!audio.paused) storyStarted(audio, source)
  })
  audio.addEventListener('pause', () => {
    if (audio.paused && !held.has(audio)) storyPaused(audio)
  })
  audio.addEventListener('ended', () => forgetStory(audio))
  audio.addEventListener('error', () => forgetStory(audio))
}

/** Only for the tests. */
export function resetStories() {
  playing.clear()
  held.clear()
  update()
}
