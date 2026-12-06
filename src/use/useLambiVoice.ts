/**
 * Lamby's voice (Anton 3.12.2026: what stands in his speech bubble is heard too). Only real recordings are played, never the voice of the device:
 * a line without a recording stays silent. The recordings are made without the name of the child (it is in the bubble only). `lambiVoice.json`
 * says which file belongs to which line; his loudness is set in "Lamby's stall" (until then it is the one of the reading voice; 0 = off).
 * While a recording is heard his mouth moves: `lambiMouth.json` holds for every file how far the mouth is open, one sign per 80 ms.
 */
import { ref } from 'vue'
import beats from '@/data/lambiMouth.json'
import voice from '@/data/lambiVoice.json'
import lengths from '@/data/lambiVoiceMs.json'
import useLambi from '@/use/useLambi'
import useSoundSettings from '@/use/useSoundSettings'
import { holdStories, onStoryStart, resumeStories, storyPlaying } from '@/use/useStoryVoice'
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

/** When the child last touched her (a tap on her, her buttons, her windows). */
let askedAt = 0
const ASKED_MS = 15000
export function childAsksLambi() {
  askedAt = Date.now()
}
const asked = () => Date.now() - askedAt < ASKED_MS
/** Everything that belongs to her: a touch there means the child wants to hear her. */
const HER_PARTS = '.lg, .lg-sheet, .lg-pill, .lg-thing, .lc, .lc-sheet, .lc-explain, [data-lambi-ask]'
if (typeof document !== 'undefined')
  document.addEventListener('pointerdown', (e) => {
    if (e.target instanceof Element && e.target.closest(HER_PARTS)) childAsksLambi()
  }, true)
// a story begins: she stops talking
onStoryStart(() => stopOwn())

/** One sign of the mouth timing lasts this long (ms). */
export const MOUTH_STEP_MS = 80
/** He is heard right now, and how far his mouth is open (0, 1, 2). */
export const lambiTalking = ref(false)
export const lambiMouth = ref(0)
let clip = ''
let mouthTimer: ReturnType<typeof setInterval> | undefined

/** How far the mouth is open at this place of a recording (`audio/lambi/de/<file>`). */
export function mouthAt(url: string, ms: number): number {
  const beat = (beats as Record<string, string>)[url.split('/').slice(-2).join('/')]
  return Number(beat?.[Math.floor(ms / MOUTH_STEP_MS)] ?? 0)
}

function quietMouth() {
  clearInterval(mouthTimer)
  mouthTimer = undefined
  lambiTalking.value = false
  lambiMouth.value = 0
}
function moveMouth() {
  if (mouthTimer !== undefined) return
  mouthTimer = setInterval(() => {
    if (!player || player.ended || (player.paused && !queue.length)) return quietMouth()
    lambiTalking.value = true
    lambiMouth.value = player.paused ? 0 : mouthAt(clip, player.currentTime * 1000)
  }, 40)
}

function next() {
  const url = queue.shift()
  if (!url || !player) {
    quietMouth()
    resumeStories()
    return
  }
  clip = url
  player.src = prependBaseUrl(url)
  // (a phone that does not allow sound yet, before the first tap: he stays silent)
  void player.play()?.then(moveMouth).catch(() => {
    queue = []
    quietMouth()
    resumeStories()
  })
}

/** Stops her voice (a story that waits keeps waiting). */
function stopOwn() {
  queue = []
  player?.pause()
  quietMouth()
}
export function hushLambi() {
  stopOwn()
  resumeStories()
}

/** How long it takes to say these clips (ms), so that a bubble does not go away while he is still speaking. */
export const clipsMs = (clips: readonly string[]): number => clips.reduce((n, url) => n + ((lengths as Record<string, number>)[url.slice(url.lastIndexOf('/') + 1)] ?? 0), 0)

/** How loud he is right now (0 = he is not heard). */
export function lambiVolume(): number {
  const lambi = useLambi()
  return lambi.muted.value ? 0 : (lambi.volume.value ?? useSoundSettings().voiceVolume.value)
}

// iPhone and iPad do not let a page set the volume of a recording: there a quieter Lamby goes through the little amplifier of the browser.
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

/** Is she heard at all: switched on by the child in this visit, and not turned down to nothing. */
export const soundIsOn = (): boolean => useLambi().voiceOn.value && lambiVolume() > 0
export function turnSoundOn() {
  const lambi = useLambi()
  lambi.setVoiceOn(true)
  if (lambiVolume() <= 0) lambi.unmute()
}
export function turnSoundOff() {
  hushLambi()
  useLambi().setVoiceOn(false)
}

/** Says the line; gives back how long it takes (0 when nothing is heard). */
export function speakLambi(parts: readonly string[], lang: string): number {
  stopOwn()
  // quiet until the child has switched her voice on
  if (!useLambi().voiceOn.value) {
    resumeStories()
    return 0
  }
  // a story is being told: by herself she stays quiet
  if (storyPlaying.value && !asked()) return 0
  const volume = lambiVolume()
  const clips = clipsFor(parts, lang)
  if (!clips.length || volume <= 0 || typeof Audio === 'undefined') {
    resumeStories()
    return 0
  }
  holdStories()
  if (!player) {
    player = new Audio()
    player.addEventListener('ended', next)
    // the app goes to the background: he is quiet
    document.addEventListener('visibilitychange', () => document.visibilityState !== 'visible' && stopOwn())
  }
  setLoudness(player, volume)
  queue = [...clips]
  next()
  return clipsMs(clips)
}
