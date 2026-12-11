<script setup lang="ts">
/**
 * Lamby at the table (Anton 6.12.2026): she shows how she feels. Her small picture in the bar of the game thinks while it is her turn (MapToken);
 * here she pops up big for a moment when something happens: glad about her own point (she hops), surprised by her miss, cheering for the child.
 * Nothing can be tapped here and nothing is covered for long. A line is heard only when it has a recording (else she is silent, no device voice).
 * `docked` (Anton 12.12.2026, the board games): she sits small in the lower left corner for the whole game, thinks during her turn, says her lines in a
 * bubble, and the button "Sound on / Mute" is beside her (she is silent until the child switches her on).
 */
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import useLambiPlayer, { type LambiMood } from '@/use/useLambiPlayer'
import { PLAY_MORE, PLAY_SAYS } from '@/data/lambiPlay'
import { clipsFor, speakLambi } from '@/use/useLambiVoice'
import { toLang } from '@/utils/lambiBrain'
import { newPoseUrl, type NewPose } from '@/utils/lambyPoses'
import LambiSound from '@/components/atoms/LambiSound.vue'

const POSE: Record<LambiMood, NewPose> = { idle: 'sitzen', think: 'denken', glad: 'huepf-2', oops: 'staunen', cheer: 'freuen' }
const props = withDefaults(defineProps<{ docked?: boolean; thinking?: boolean }>(), { docked: false, thinking: false })
const { locale } = useI18n({ useScope: 'global' })
const lambi = useLambiPlayer()
const shown = ref<LambiMood | null>(null)
const line = ref('')
/** During a turn (a tip, "your turn") she is small, so that she hides no cards. */
const small = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let turn = 0

watch(
  () => lambi.felt.value.n,
  () => {
    const m = lambi.felt.value.mood
    if (m === 'idle' || m === 'think') return
    shown.value = m
    // her words: only with a recording (then they stand in a bubble, too)
    const lang = toLang(String(locale.value))
    const lines = PLAY_SAYS[m][lang]
    // at the end of a round she says how it went
    const end = lambi.felt.value.say
    const text = end ? PLAY_MORE[end][lang] : lines[turn++ % lines.length]!
    const heard = clipsFor([text], lang).length > 0 && speakLambi([text], lang) > 0
    line.value = heard ? text : ''
    clearTimeout(timer)
    const long = end === 'youWon' || end === 'iWon' || end === 'even'
    timer = setTimeout(() => (shown.value = null), heard && long ? 3600 : 1500)
    small.value = end === 'tip' || end === 'yourTurn'
  }
)
onBeforeUnmount(() => {
  clearTimeout(timer)
  lambi.calm()
})
const src = computed(() => (shown.value ? newPoseUrl(POSE[shown.value]) : ''))
/** Docked: the picture is always there (sitting, thinking in her turn, or what she feels just now). */
const dockedSrc = computed(() => newPoseUrl(POSE[shown.value ?? (props.thinking ? 'think' : 'idle')]))
const lang = computed(() => toLang(String(locale.value)))
</script>

<template lang="pug">
  div(v-if="docked" :class="['flm-dock', shown ? 'is-' + shown : 'is-idle']" data-test="lambi-dock")
    span(v-if="line" class="flm-say" role="status") {{ line }}
    div(class="flm-dockrow")
      img(class="flm-dockpic" :src="dockedSrc" alt="" draggable="false")
      LambiSound(:lang="lang")
  Transition(v-else name="flm")
    div(v-if="shown" :key="lambi.felt.value.n" :class="['flm', 'is-' + shown, { 'is-small': small }]" data-test="lambi-mate" aria-hidden="true")
      span(v-if="line" class="flm-say") {{ line }}
      img(class="flm-pic" :src="src" alt="" draggable="false")
</template>

<style scoped lang="sass">
.flm
  position: fixed
  left: 50%
  bottom: calc(18px + env(safe-area-inset-bottom, 0px))
  z-index: 60
  display: flex
  flex-direction: column
  align-items: center
  gap: 4px
  transform: translateX(-50%)
  pointer-events: none

// docked: small in the lower left corner for the whole game
.flm-dock
  position: fixed
  left: 6px
  bottom: calc(8px + env(safe-area-inset-bottom, 0px))
  z-index: 8
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 4px
  max-width: min(62vw, 15rem)
  pointer-events: none

.flm-dockrow
  display: flex
  align-items: flex-end
  gap: 4px

.flm-dockpic
  width: 58px
  height: 58px
  object-fit: contain
  filter: drop-shadow(0 4px 6px rgba(10, 30, 30, 0.35))

.flm-dock :deep(.lk-snd)
  justify-content: center
  width: 38px
  height: 38px
  min-height: 0
  padding: 0
  border-radius: 50%

  span
    display: none

  img
    width: 24px
    height: 24px

.flm-dock .flm-say
  text-align: left
  font-size: 14px

@media (prefers-reduced-motion: no-preference)
  .flm-dock.is-glad .flm-dockpic
    animation: flm-hop 0.5s ease-out 2

  .flm-dock.is-cheer .flm-dockpic
    animation: flm-sway 0.45s ease-in-out 3

  .flm-dock.is-oops .flm-dockpic
    animation: flm-shake 0.4s ease-in-out 1

.flm-pic
  width: 124px
  height: 124px
  object-fit: contain
  filter: drop-shadow(0 6px 10px rgba(10, 30, 30, 0.35))

.flm.is-small .flm-pic
  width: 76px
  height: 76px

.flm-say
  max-width: 240px
  padding: 8px 14px
  border-radius: 16px
  background: var(--fam-card, white)
  color: var(--fam-ink, black)
  font-weight: 700
  font-size: 15px
  text-align: center
  box-shadow: 0 4px 14px rgba(10, 30, 30, 0.22)

@media (prefers-reduced-motion: no-preference)
  .flm.is-glad .flm-pic
    animation: flm-hop 0.5s ease-out 2

  .flm.is-cheer .flm-pic
    animation: flm-sway 0.45s ease-in-out 3

  .flm.is-oops .flm-pic
    animation: flm-shake 0.4s ease-in-out 1

.flm-enter-active
  transition: opacity 0.18s, transform 0.22s cubic-bezier(0.2, 1.4, 0.4, 1)

.flm-leave-active
  transition: opacity 0.3s, transform 0.3s

.flm-enter-from, .flm-leave-to
  opacity: 0
  transform: translateX(-50%) translateY(40px) scale(0.7)

@keyframes flm-hop
  0%, 100%
    transform: translateY(0)
  50%
    transform: translateY(-22px)

@keyframes flm-sway
  0%, 100%
    transform: rotate(0)
  30%
    transform: rotate(-7deg)
  70%
    transform: rotate(7deg)

@keyframes flm-shake
  0%, 100%
    transform: translateX(0)
  30%
    transform: translateX(-6px)
  70%
    transform: translateX(6px)
</style>
