/** "Lamby's stall" in the settings: how busy he is, how loud, mute, and the few words on how he is used. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LambiStall from '@/components/molecules/LambiStall.vue'
import useLambi from '@/use/useLambi'
import useSoundSettings from '@/use/useSoundSettings'
import { lambiVolume, speakLambi } from '@/use/useLambiVoice'
import { CORNER_UI } from '@/data/lambiControls'
import { STALL_UI } from '@/data/lambiStall'

const play = vi.fn(() => Promise.resolve())
class FakeAudio {
  volume = 1
  src = ''
  play = play
  pause() {}
  addEventListener() {}
}

const show = () => mount(LambiStall, { global: { plugins: [createI18n({ legacy: false, locale: 'de', messages: { de: {} } })] } })

beforeEach(() => {
  localStorage.clear()
  useLambi().reset()
  useSoundSettings().setVoiceVolume(1)
  play.mockClear()
  vi.stubGlobal('Audio', FakeAudio)
})
afterEach(() => vi.unstubAllGlobals())

describe('Lamby’s stall', () => {
  it('switches between active, less active and not there', async () => {
    const w = show()
    const lambi = useLambi()
    await w.get('[data-test="stall-calm"]').trigger('click')
    expect([lambi.enabled.value, lambi.calm.value]).toEqual([true, true])
    await w.get('[data-test="stall-off"]').trigger('click')
    expect(lambi.enabled.value).toBe(false)
    // nothing to set the loudness of while he is not there
    expect(w.find('[data-test="stall-sound"]').exists()).toBe(false)
    await w.get('[data-test="stall-active"]').trigger('click')
    expect([lambi.enabled.value, lambi.calm.value]).toEqual([true, false])
  })

  it('is as loud as the reading voice until it is set, then has its own loudness', async () => {
    useSoundSettings().setVoiceVolume(0.5)
    expect(lambiVolume()).toBe(0.5)
    const w = show()
    await w.get('[data-test="stall-volume"]').setValue('30')
    expect(lambiVolume()).toBeCloseTo(0.3)
    useSoundSettings().setVoiceVolume(0)
    expect(lambiVolume()).toBeCloseTo(0.3)
    expect(JSON.parse(localStorage.getItem('lk-lambi-v1')!).volume).toBeCloseTo(0.3)
  })

  it('is silent at the start; “sound on” lets her speak and “mute” silences her again', async () => {
    const w = show()
    expect(speakLambi([CORNER_UI.de.right], 'de')).toBe(0)
    expect(w.get('[data-test="stall-mute"]').attributes('aria-pressed')).toBe('true')
    await w.get('[data-test="stall-mute"]').trigger('click')
    expect(play).toHaveBeenCalled()
    await w.get('[data-test="stall-mute"]').trigger('click')
    play.mockClear()
    expect(speakLambi([CORNER_UI.de.right], 'de')).toBe(0)
    expect(play).not.toHaveBeenCalled()
    await w.get('[data-test="stall-mute"]').trigger('click')
    expect(lambiVolume()).toBe(1)
    expect(play).toHaveBeenCalled()
  })

  it('“sound on” is heard also when the slider is all the way down', async () => {
    const w = show()
    await w.get('[data-test="stall-volume"]').setValue('0')
    expect(w.get('[data-test="stall-mute"]').attributes('aria-pressed')).toBe('true')
    await w.get('[data-test="stall-mute"]').trigger('click')
    expect(lambiVolume()).toBe(1)
  })

  it('shows him in his stall and calls him out again', async () => {
    const w = show()
    const lambi = useLambi()
    lambi.setAlong(true)
    expect(w.find('[data-test="stall-lamb"]').exists()).toBe(false)
    expect(w.get('[data-test="stall-go"]').text()).toBe('Geh zum Stall')
    await w.get('[data-test="stall-go"]').trigger('click')
    expect(lambi.pinned.value).not.toBeNull()
    expect(lambi.along.value).toBe(false)
    expect(w.find('[data-test="stall-lamb"]').exists()).toBe(true)
    expect(w.get('[data-test="stall-go"]').text()).toBe('Komm raus')
    await w.get('[data-test="stall-go"]').trigger('click')
    expect(lambi.pinned.value).toBeNull()
  })

  it('says in a few words how he is used, in every language', () => {
    const w = show()
    expect(w.findAll('[data-test="stall-how"] dt')).toHaveLength(STALL_UI.de.how.length)
    for (const lang of ['de', 'en', 'es'] as const) {
      expect(STALL_UI[lang].how).toHaveLength(9)
      expect(STALL_UI[lang].how.every(([k, v]) => k && v.length <= 100)).toBe(true)
    }
  })
})
