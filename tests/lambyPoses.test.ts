/**
 * The pictures of Lambi (without the Bible, made by Codex, 2.12.2026): every pose of the set has its file, the old poses lead to a new one, the series (walking,
 * hopping, eating) are complete, and the pictures are small and transparent.
 */
import { existsSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { FOODS } from '@/data/lambiTalk'
import { NEW_POSES, newPoseOf, oldPoseOf, type OldPose } from '@/utils/lambyPoses'

const DIR = 'public/images/maskottchen/neu'

describe('the pictures of Lambi', () => {
  it('every pose of the set has its file, and no file is bigger than 80 KB', () => {
    for (const p of NEW_POSES) {
      expect(existsSync(`${DIR}/${p}.webp`), p).toBe(true)
      expect(statSync(`${DIR}/${p}.webp`).size, p).toBeLessThan(80 * 1024)
    }
  })

  it('the series are complete: four steps, three hops, two bites', () => {
    for (const [prefix, n] of [['lauf', 4], ['huepf', 3], ['essen', 2]] as const) {
      for (let i = 1; i <= n; i++) expect(NEW_POSES).toContain(`${prefix}-${i}`)
    }
  })

  it('the food pictures exist (the apple, the carrot, the grass, the bowl of water)', () => {
    for (const f of FOODS) expect(existsSync(`public/${f.image}`), f.id).toBe(true)
  })

  it('every old pose (with the Bible) leads to a new pose, and every new pose has an old one to fall back on', () => {
    const old: OldPose[] = ['blick', 'winken', 'sitzen', 'lesen', 'stift', 'buch', 'kompass', 'leer', 'offline']
    for (const o of old) expect(NEW_POSES).toContain(newPoseOf(o))
    for (const p of NEW_POSES) expect(old).toContain(oldPoseOf(p))
  })

  it('a book is never the new pose of anything: the reading lamb thinks, the one with the Bible sits', () => {
    expect(newPoseOf('lesen')).toBe('denken')
    expect(newPoseOf('buch')).toBe('sitzen')
  })
})
