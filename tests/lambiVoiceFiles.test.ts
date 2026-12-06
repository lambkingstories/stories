import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import voice from '@/data/lambiVoice.json'
import * as T from '@/data/lambiTalk'
import * as C from '@/data/lambiControls'
import * as P from '@/data/lambiPaint'
import { MEMORY_VERSES } from '@/data/memoryVerses'
import { journeys } from '@/data/adventures'
import { adventureLanguage } from '@/use/adventureLanguage'
import { clipsFor } from '@/use/useLambiVoice'
import * as A from '@/data/lambiAlong'
import * as H from '@/data/lambiHelp'

// Anton, 3.12.2026: what stands in Lambi's speech bubble is heard too. A changed or new line needs a new recording
// (D:\Claude\Lektorat\Lambi-Stimme\vertonen_lambi.py), else this test names it. A line marked `fresh` waits for its recording: it is not shown and
// not said until then (see `utils/lambiFresh` and the second test below).
function lines(l: 'de' | 'en'): string[] {
  adventureLanguage.value = l
  const out: string[] = [...T.INTRO[l], T.MOOD_ASK[l], T.FAQ_FALLBACK[l], T.UI[l].here!]
  Object.values(T.TIPS).forEach((t) => out.push(...t[l]))
  T.MOODS.forEach((m) => out.push(m.reply[l]))
  T.FAQ.forEach((f) => out.push(f.answer[l]))
  T.INVITES.forEach((i) => out.push(i.text[l]))
  for (const group of Object.values(T.REACT)) {
    for (const line of group[l]) {
      if (line.includes('{page}')) Object.values(T.PAGE_NAMES).forEach((p) => out.push(line.replace('{page}', p[l])))
      else if (line.includes('{n}')) out.push(...[1, 2, 3, 4].map((n) => line.replace('{n}', String(n))))
      else if (line.includes('{title}')) out.push(...journeys.map((j) => line.replace('{title}', j.title)))
      else out.push(line)
    }
  }
  for (const t of Object.values(T.TOURS)) {
    out.push(t.arrived[l], ...t.steps.map((s) => s.say[l]), ...(t.mark?.map((m) => m.say[l]) ?? []))
    if (t.pick) out.push(t.pick.ask[l])
  }
  ;[...Object.values(C.CONTROLS).flat(), ...Object.values(C.TASKS).flat()].forEach((c) => !c!.fresh && !c!.say[l].includes('{text}') && out.push(c!.say[l]))
  const u = C.CORNER_UI[l]
  out.push(u.point, u.offer, u.along, u.right, u.wrong, u.finished, C.FALLBACK[l].empty, ...Object.values(C.SAID[l]))
  out.push(P.PAINT_HELLO_SAID[l], ...P.FREE_IDEAS[l], ...P.PICTURE_IDEAS.map((p) => p.idea[l]), ...P.PAGE_IDEAS[l])
  Object.values(MEMORY_VERSES).forEach((v) => out.push(v[l].text))
  out.push(...Object.values(A.MAP_SAYS).map((x) => x[l]), ...Object.values(A.ALONG_SAYS).map((x) => x[l]))
  // what he answers about the app, and what he says before something is done together
  out.push(...H.HELP.flatMap((area) => area.questions.filter((q) => !q.fresh).map((q) => q.a[l])), ...H.TOGETHER.map((t) => t.say[l]), H.PAINT_GO.free[l], H.PAINT_GO.book[l])
  return out
}

describe('every line of Lambi has a recording', () => {
  it.each(['de', 'en'] as const)('%s', (l) => {
    const missing = lines(l).filter((line) => !clipsFor([line], l).length)
    expect(missing).toEqual([])
    const files = Object.values((voice as Record<string, Record<string, string>>)[l]!)
    expect(files.filter((f) => !existsSync(`public/audio/lambi/${l}/${f}`))).toEqual([])
  })
})

/** The lines that wait for their recording (the list for the recording run: D:\Claude\Lektorat\Lambi-Stimme\wissen-saetze.json). */
export function freshLines(l: 'de' | 'en'): string[] {
  const out: string[] = H.HELP.flatMap((area) => area.questions.filter((q) => q.fresh).map((q) => q.a[l]))
  for (const t of Object.values(T.TOURS)) out.push(...t.steps.flatMap((s) => (s.fresh ? [s.fresh[l]] : [])), ...(t.mark ?? []).flatMap((m) => (m.fresh ? [m.fresh[l]] : [])))
  out.push(...Object.values(C.CONTROLS).flat().filter((c) => c.fresh).map((c) => c.say[l]))
  return [...new Set(out)]
}

describe('a fresh line of Lambi', () => {
  it('is not asked, explained or said before it has a recording', () => {
    for (const l of ['de', 'en'] as const) {
      for (const area of H.HELP) for (const q of H.helpQuestions(area, l)) expect(clipsFor([q.a[l]], l).length, q.id).toBeGreaterThan(0)
    }
    // a corrected way says its old recorded words until the new ones are there
    const step = T.TOURS.spiele.steps[0]!
    expect(step.fresh!.de).toBe('Tipp unten auf „Spielen“.')
    expect(clipsFor([step.say.de], 'de').length).toBeGreaterThan(0)
    expect(JSON.stringify(T.TOURS)).not.toContain('Meine Spiele')
  })

  it('waits in the list, and nothing that is recorded is still marked fresh', () => {
    for (const l of ['de', 'en'] as const) {
      const waiting = freshLines(l)
      expect(waiting.length).toBeGreaterThan(0)
      // (once the recordings are in, take the marks away: then the first test above watches over the lines)
      const done = waiting.filter((line) => clipsFor([line], l).length)
      expect(done.length === 0 || done.length === waiting.length).toBe(true)
    }
  })
})
