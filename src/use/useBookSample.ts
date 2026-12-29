/** "Hörprobe": the recordings of the sample pages of a book, one after the other, without opening the book. Another tap stops it; leaving the page does too. */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import useSoundSettings from '@/use/useSoundSettings'
import { forgetStory, trackStory } from '@/use/useStoryVoice'
import { prependBaseUrl } from '@/utils/function'

/** Between two pages. */
export const SAMPLE_GAP_MS = 700

export default function useBookSample() {
  const { voiceVolume } = useSoundSettings()
  const playing = ref(false)
  let audio: HTMLAudioElement | null = null
  let queue: string[] = []
  let timer: ReturnType<typeof setTimeout> | undefined

  function stop() {
    clearTimeout(timer)
    queue = []
    playing.value = false
    if (audio) {
      audio.pause()
      forgetStory(audio)
    }
  }

  function next() {
    const src = queue.shift()
    if (!src || !audio) return stop()
    audio.src = prependBaseUrl(src)
    audio.volume = voiceVolume.value
    void audio.play()?.catch((e: { name?: string }) => {
      // (paused again while it was loading, for example for Lamby: not a failure)
      if (e?.name !== 'AbortError') stop()
    })
  }

  /** Called right in the tap (an iPhone lets the same player go on by itself afterwards). */
  function play(list: readonly string[]) {
    stop()
    if (!list.length) return
    if (!audio) {
      audio = new Audio()
      trackStory(audio)
      audio.addEventListener('ended', () => playing.value && (timer = setTimeout(next, SAMPLE_GAP_MS)))
      audio.addEventListener('error', () => playing.value && stop())
    }
    queue = [...list]
    playing.value = true
    next()
  }

  watch(voiceVolume, (v) => {
    if (audio) audio.volume = v
  })
  // the app goes into the background or the phone is locked: nobody could stop the voice there
  const onHidden = () => {
    if (document.visibilityState === 'hidden' && playing.value) stop()
  }
  onMounted(() => document.addEventListener('visibilitychange', onHidden))
  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', onHidden)
    stop()
  })
  return { playing, play, stop }
}
