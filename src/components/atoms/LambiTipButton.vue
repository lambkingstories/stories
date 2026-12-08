<script setup lang="ts">
/**
 * Lamby as the help button of a big game (Anton 8.12.2026): her picture stands where the tip button stood. A tap asks for exactly the tip the game
 * has; while the game looks for it she thinks, and when it is shown she points and says "Schau mal hier." (heard only when her voice is on and the
 * line is recorded, never the voice of the device). The game counts `shown` up when a tip really appears. With Lamby switched off the slot is
 * shown instead: the old button, as before. What a tip costs stays with the game.
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambi from '@/use/useLambi'
import { hushLambi, lambiMouth, lambiTalking, speakLambi } from '@/use/useLambiVoice'
import { LAMBI_PLAY_UI, PLAY_MORE } from '@/data/lambiPlay'
import { toLang } from '@/utils/lambiBrain'
import { newPoseUrl, speakingPose, type NewPose } from '@/utils/lambyPoses'

const props = withDefaults(
  defineProps<{
    shown: number
    /** The game is still looking for the tip. */
    thinking?: boolean
    disabled?: boolean
    /** On which side of her the bubble opens (away from the edge of the screen). */
    bubble?: 'above' | 'below' | 'left' | 'right'
    /** The small sign on her that says what the button is for. */
    badge?: string
    testId?: string
  }>(),
  { bubble: 'below', badge: '💡', testId: 'lambi-help' }
)
const emit = defineEmits<{ ask: [] }>()

const { locale } = useI18n({ useScope: 'global' })
const { enabled } = useLambi()
const lang = computed(() => toLang(String(locale.value)))

const line = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
let spoke = false

watch(
  () => props.shown,
  (n, before) => {
    if (n <= before || !enabled.value) return
    const text = PLAY_MORE.tip[lang.value]
    const ms = speakLambi([text], lang.value)
    spoke = ms > 0
    line.value = text
    clearTimeout(timer)
    timer = setTimeout(() => (line.value = ''), Math.max(2200, ms + 400))
  }
)
onBeforeUnmount(() => {
  clearTimeout(timer)
  if (spoke && lambiTalking.value) hushLambi()
})

const pose = computed<NewPose>(() => {
  const still: NewPose = props.thinking ? 'denken' : line.value ? 'zeigen' : 'sitzen'
  return line.value && lambiTalking.value ? (speakingPose(still, lambiMouth.value) ?? still) : still
})
const picture = computed(() => newPoseUrl(pose.value))
</script>

<template lang="pug">
  span(v-if="enabled" :class="['ltb', 'is-' + bubble, { 'is-thinking': thinking, 'is-pointing': !!line }]")
    button(type="button" class="ltb-btn" :disabled="disabled" :aria-label="LAMBI_PLAY_UI[lang].tip" :title="LAMBI_PLAY_UI[lang].tip" :data-test="testId" data-lambi-ask @click="emit('ask')")
      img(class="ltb-pic" :src="picture" alt="" draggable="false")
      span(class="ltb-badge" aria-hidden="true") {{ badge }}
    Transition(name="ltb")
      span(v-if="line" class="ltb-say" role="status" data-test="lambi-help-say") {{ line }}
  slot(v-else)
</template>

<style scoped lang="sass">
.ltb
  position: relative
  flex: none
  display: block
  width: var(--ltb-size)
  height: var(--ltb-size)
  pointer-events: auto
  --ltb-size: 56px

.ltb-btn
  position: relative
  display: grid
  place-items: center
  width: 100%
  height: 100%
  padding: 0
  border: 3px solid #f0a812
  border-radius: 50%
  background: #fff6dc
  box-shadow: 0 3px 9px rgba(0, 0, 0, 0.38)
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

  &:active
    transform: scale(0.94)

  &:focus-visible
    outline: 3px solid #1f6a6a
    outline-offset: 2px

.ltb-pic
  width: 108%
  height: 108%
  max-width: none
  object-fit: contain
  pointer-events: none

.ltb-badge
  position: absolute
  right: -5px
  bottom: -4px
  min-width: 21px
  height: 21px
  padding: 0 5px
  border-radius: 11px
  background: #3b2a08
  color: #fff6dc
  font-size: 0.72rem
  font-weight: 800
  line-height: 21px
  text-align: center
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35)
  pointer-events: none

.ltb-say
  position: absolute
  width: max-content
  max-width: 190px
  padding: 8px 13px
  border-radius: 16px
  background: #fffaf0
  color: #2a2418
  font-size: 0.95rem
  font-weight: 800
  line-height: 1.25
  text-align: center
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.32)
  pointer-events: none

.ltb.is-below .ltb-say
  top: calc(100% + 6px)
  left: 0

.ltb.is-above .ltb-say
  bottom: calc(100% + 6px)
  left: 0

// beside her the bubble is narrow (two short lines), so that it takes little of the field next to her
.ltb.is-left .ltb-say, .ltb.is-right .ltb-say
  top: 50%
  max-width: 112px
  transform: translateY(-50%)

.ltb.is-left .ltb-say
  right: calc(100% + 8px)

.ltb.is-right .ltb-say
  left: calc(100% + 8px)

.ltb-enter-active, .ltb-leave-active
  transition: opacity 0.2s

.ltb-enter-from, .ltb-leave-to
  opacity: 0

@media (prefers-reduced-motion: no-preference)
  .ltb.is-thinking .ltb-pic
    animation: ltb-sway 1s ease-in-out infinite

  .ltb.is-pointing .ltb-pic
    animation: ltb-hop 0.45s ease-out 2

// tablets: bigger
@media (min-width: 700px) and (min-height: 600px)
  .ltb
    --ltb-size: 72px

  .ltb-badge
    min-width: 25px
    height: 25px
    border-radius: 13px
    font-size: 0.85rem
    line-height: 25px

  .ltb-say
    font-size: 1.1rem

@keyframes ltb-sway
  0%, 100%
    transform: rotate(-6deg)
  50%
    transform: rotate(6deg)

@keyframes ltb-hop
  0%, 100%
    transform: translateY(0)
  50%
    transform: translateY(-7px)
</style>
