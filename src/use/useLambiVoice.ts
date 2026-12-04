/**
 * Lambi's voice (Anton 3.12.2026: what stands in his speech bubble is heard too). Only real recordings are played, never the voice of the device:
 * a line without a recording stays silent. The recordings are made without the name of the child (it is in the bubble only). `lambiVoice.json`
 * says which file belongs to which line; his loudness is set in "Lambi's stall" (until then it is the one of the reading voice; 0 = off).
 */
import voice from '@/data/lambiVoice.json'
import lengths from '@/data/lambiVoiceMs.json'
import useLambi from '@/use/useLambi'
import useSoundSettings from '@/use/useSoundSettings'
import { prependBaseUrl } from '@/utils/function'
import { withName } from '@/utils/lambiBrain'

export type VoiceManifest = Record<string, Record<string, string>>

/** The line as it is recorded: without the name of the child, single spaces. */
export const voiceKey = (text: string): string => withName(text, '').replace(/\s+/g, ' ').trim()

/** The files of a line made of one or more parts; empty when one of them has no recording (half a sentence is not said). */
export function clipsFor(parts: readonly string[], lang: string, files: VoiceManifest = voice as VoiceManifest): string[] {
  const out: string[] = []
  for (const part of parts) {
    const file = files[lang]?.[voiceKey(part)]
    if (!file) return []
    out.push(`audio/lambi/${lang}/${file}`)
  }
  return out
}

let player: HTMLAudioElement | null = null
let queue: string[] = []

function next() {
  const url = queue.shift()
  if (!url || !player) return
  player.src = prependBaseUrl(url)
  // (a phone that does not allow sound yet, before the first tap: he stays silent)
  void player.play()?.catch(() => (queue = []))
}

export function hushLambi() {
  queue = []
  player?.pause()
}

/** How long it takes to say these clips (ms), so that a bubble does not go away while he is still speaking. */
export const clipsMs = (clips: readonly string[]): number => clips.reduce((n, url) => n + ((lengths as Record<string, number>)[url.slice(url.lastIndexOf('/') + 1)] ?? 0), 0)

/** How loud he is right now (0 = he is not heard). */
export function lambiVolume(): number {
  const lambi = useLambi()
  return lambi.muted.value ? 0 : (lambi.volume.value ?? useSoundSettings().voiceVolume.value)
}

// iPhone and iPad do not let a page set the volume of a recording: there a quieter Lambi goes through the little amplifier of the browser.
let amp: { context: AudioContext; gain: GainNode } | null = null
function setLoudness(el: HTMLAudioElement, volume: number) {
  el.volume = volume
  const fixed = el.volume !== volume
  if (!amp && fixed && volume < 1 && typeof AudioContext !== 'undefined') {
    try {
      const context = new AudioContext()
      const gain = context.createGain()
      context.createMediaElementSource(el).connect(gain)
      gain.connect(context.destination)
      amp = { context, gain }
      // (the amplifier may only start after a finger on the screen)
      document.addEventListener('pointerdown', () => void context.resume())
    } catch {
      // without it he is simply as loud as the recording
    }
  }
  if (!amp) return
  amp.gain.gain.value = volume
  if (amp.context.state !== 'running') void amp.context.resume()
}

/** Says the line; gives back how long it takes (0 when nothing is heard). */
export function speakLambi(parts: readonly string[], lang: string): number {
  hushLambi()
  const volume = lambiVolume()
  const clips = clipsFor(parts, lang)
  if (!clips.length || volume <= 0 || typeof Audio === 'undefined') return 0
  if (!player) {
    player = new Audio()
    player.addEventListener('ended', next)
    // the app goes to the background: he is quiet
    document.addEventListener('visibilitychange', () => document.visibilityState !== 'visible' && hushLambi())
  }
  setLoudness(player, volume)
  queue = [...clips]
  next()
  return clipsMs(clips)
}
