<script setup lang="ts">
/** A travel token of a player (caravan, ship, camel, tent, tower, well, harp, fish): eight of them, each with its own colored rim. `lit` shines while it is the player's turn. */
import { computed, ref } from 'vue'
import { prependBaseUrl } from '@/utils/function'
import { TOKEN_COLORS } from './tokenColors'
import { tokenOf } from '@/use/useFamilyTokens'
import { LAMBI_SEAT } from '@/utils/lambiBot'
import useLambiPlayer from '@/use/useLambiPlayer'
import { newPoseUrl } from '@/utils/lambyPoses'

/**
 * `index` is the SEAT of a player (0 for the first one): the token that seat has chosen is shown (see useFamilyTokens). With `raw` the index
 * is the token itself (the choice row on the setup page shows all eight).
 */
// `image` / `tint`: a game with figures of its own (the sheep) gives the picture and the colour of the disc itself
const props = withDefaults(defineProps<{ index: number; size?: number; lit?: boolean; dim?: boolean; raw?: boolean; disc?: boolean; image?: string; tint?: string }>(), { size: 56, lit: false, dim: false, raw: false, disc: false, image: '', tint: '' })
const token = computed(() => (props.raw ? ((props.index % 8) + 8) % 8 : tokenOf(props.index)))
/** Lamby's own seat (she plays along): her picture instead of one of the eight figures. */
const isLambi = computed(() => !props.raw && props.index === LAMBI_SEAT)
// (her small picture shows what she does: she thinks while it is her turn, and is glad or surprised for a moment)
const lambiPlay = useLambiPlayer()
const LAMBI_POSE = { idle: 'sitzen', think: 'denken', glad: 'freuen', oops: 'staunen', cheer: 'freuen' } as const
const src = computed(() => (isLambi.value ? newPoseUrl(LAMBI_POSE[lambiPlay.mood.value]) : props.image || prependBaseUrl(`images/familie/figuren/figur-${token.value + 1}-v2.webp`)))
const color = computed(() => props.tint || (isLambi.value ? '#1d666a' : TOKEN_COLORS[token.value]))
/** `disc`: the figure stands on a round disc in the colour of its token (a clear colour for every player). */
/** The picture is missing: a colored disc stands in. */
const failed = ref(false)
</script>

<template lang="pug">
  span(:class="['mtk', { 'is-lit': lit, 'is-dim': dim, 'is-failed': failed, 'is-lambi': isLambi, 'has-disc': disc }]" :style="{ width: size + 'px', height: size + 'px', '--c': color }")
    img(:src="src" alt="" draggable="false" @error="failed = true")
</template>

<style scoped lang="sass">
.mtk
  position: relative
  display: inline-grid
  place-items: center
  flex: none
  transition: transform 0.25s, filter 0.25s, opacity 0.25s

  img
    display: block
    width: 100%
    height: 100%
    object-fit: contain
    filter: drop-shadow(0 3px 3px rgba(10, 5, 0, 0.35))

  &.is-failed
    border-radius: 50%
    background: radial-gradient(circle at 40% 35%, color-mix(in srgb, var(--c) 70%, #fff), var(--c))

    img
      display: none

  // on a disc in the colour of the player (the figure a little smaller inside, the disc has a white edge)
  &.has-disc
    box-sizing: border-box
    border: 3px solid var(--c)
    border-radius: 50%
    background: color-mix(in srgb, var(--c) 24%, #fff)
    box-shadow: 0 0 0 2px #fff, 0 2px 5px rgba(10, 30, 40, 0.3)

    img
      width: 82%
      height: 82%

  &.is-lit
    transform: translateY(-3px) scale(1.12)

    img
      filter: drop-shadow(0 0 10px rgba(255, 215, 110, 1)) drop-shadow(0 0 4px rgba(255, 240, 170, 0.9)) drop-shadow(0 3px 3px rgba(10, 5, 0, 0.35))

    &.is-failed
      filter: drop-shadow(0 0 12px rgba(255, 215, 110, 1))

  &.is-dim
    opacity: 0.45
    filter: grayscale(0.6)
</style>
