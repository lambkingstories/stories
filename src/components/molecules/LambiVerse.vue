<script setup lang="ts">
/**
 * "A verse with Lamby" (Anton 3.12.2026): the memory verse of an adventure the child has finished. First it is read (and heard), then the pieces
 * of the verse are tapped in their order. Nothing is lost by a wrong tap: the piece just shakes.
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { UI } from '@/data/lambiTalk'
import { journeys } from '@/data/adventures'
import { memoryVerseOf } from '@/data/memoryVerses'
import { toLang } from '@/utils/lambiBrain'
import { mixPieces, versePieces } from '@/utils/lambiVerse'
import { hushLambi, speakLambi, clipsFor, turnSoundOn } from '@/use/useLambiVoice'
import { adventureLanguage } from '@/use/adventureLanguage'

const props = defineProps<{ journeyId: string }>()
const emit = defineEmits<{ done: []; close: [] }>()

const { locale } = useI18n({ useScope: 'global' })
const ui = computed(() => UI[toLang(String(locale.value))])
const verse = computed(() => memoryVerseOf(props.journeyId, adventureLanguage.value))
const title = computed(() => journeys.find((j) => j.id === props.journeyId)?.title ?? '')
const pieces = computed(() => versePieces(verse.value?.text ?? ''))
const hasVoice = computed(() => clipsFor([verse.value?.text ?? ''], adventureLanguage.value).length > 0)

const phase = ref<'read' | 'tap' | 'done'>('read')
const placed = ref(0)
const order = ref<number[]>([])
const wrong = ref(-1)
let wrongTimer: ReturnType<typeof setTimeout> | undefined

// ("listen" is a wish to hear her: her voice is switched on)
function hear() {
  turnSoundOn()
  speakLambi([verse.value?.text ?? ''], adventureLanguage.value)
}
function start() {
  hushLambi()
  placed.value = 0
  order.value = mixPieces(pieces.value.length)
  phase.value = 'tap'
}
function tap(i: number) {
  // two pieces with the same words are one and the same to the child
  if (pieces.value[i] !== pieces.value[placed.value]) {
    wrong.value = i
    clearTimeout(wrongTimer)
    wrongTimer = setTimeout(() => (wrong.value = -1), 500)
    return
  }
  order.value = order.value.filter((o) => o !== i)
  placed.value++
  if (placed.value === pieces.value.length) {
    phase.value = 'done'
    emit('done')
    hear()
  }
}
onBeforeUnmount(() => {
  clearTimeout(wrongTimer)
  hushLambi()
})
</script>

<template lang="pug">
  div(class="lv" data-test="lambi-verse")
    h2(class="lv-h") {{ ui.verse }}
    p(class="lv-from") {{ ui.verseFrom }} „{{ title }}“
    p(class="lv-hint") {{ phase === 'read' ? ui.verseRead : phase === 'tap' ? ui.verseTap : ui.verseDone }}
    blockquote(class="lv-text" :class="{ 'is-done': phase === 'done' }")
      template(v-if="phase === 'tap'")
        span(v-for="(p, i) in pieces" :key="i" class="lv-slot" :class="{ 'is-set': i < placed }") {{ p }}
      template(v-else) {{ verse?.text }}
    span(class="lv-ref") {{ verse?.ref }}
    div(v-if="phase === 'tap'" class="lv-pieces")
      button(v-for="i in order" :key="i" type="button" class="lv-piece" :class="{ 'is-wrong': wrong === i }" data-test="verse-piece" :data-piece="i" @click="tap(i)") {{ pieces[i] }}
    div(v-else class="lv-actions")
      button(v-if="hasVoice" type="button" class="lv-btn" @click="hear") {{ ui.verseHear }}
      button(v-if="phase === 'read'" type="button" class="lv-btn is-main" data-test="verse-start" @click="start") {{ ui.verseStart }}
      template(v-else)
        button(type="button" class="lv-btn" data-test="verse-again" @click="start") {{ ui.verseAgain }}
        button(type="button" class="lv-btn is-main" data-test="verse-close" @click="emit('close')") {{ ui.close }}
</template>

<style scoped lang="sass">
.lv-h
  margin: 0 40px 2px 0
  font-size: 1.15rem
  font-weight: 800

.lv-from
  margin: 0 40px 8px 0
  font-size: 0.85rem
  color: var(--lk-muted, #5f6a7a)

.lv-hint
  margin: 0 0 8px
  font-weight: 800

.lv-text
  margin: 0 0 4px
  padding: 12px
  border-radius: 14px
  background: var(--lk-surface-2, #f2efe4)
  color: #1f3a5f
  font-size: 1.1rem
  line-height: 1.7
  &.is-done
    background: #fff1c4

// a place that is not filled yet: as long as its words, with the words unseen
.lv-slot
  display: inline-block
  margin: 0 4px 4px 0
  border-bottom: 3px solid #c3b48d
  color: transparent
  user-select: none
  &.is-set
    border-bottom-color: transparent
    color: inherit
    user-select: auto

.lv-ref
  display: block
  margin-bottom: 10px
  text-align: right
  font-size: 0.85rem
  font-weight: 800
  color: var(--lk-muted, #5f6a7a)

.lv-pieces, .lv-actions
  display: flex
  flex-wrap: wrap
  gap: 8px
  justify-content: center

.lv-piece, .lv-btn
  min-height: 48px
  padding: 6px 14px
  border: 2px solid var(--lk-accent, #1d6a6a)
  border-radius: 16px
  background: #fff
  color: var(--lk-accent, #1d6a6a)
  font: inherit
  font-weight: 800
  cursor: pointer

.lv-btn.is-main
  background: var(--lk-accent, #1d6a6a)
  color: #fff

.lv-piece.is-wrong
  border-color: #c0562f
  color: #c0562f
  animation: lv-shake 0.4s ease

@keyframes lv-shake
  25%
    transform: translateX(-6px)
  75%
    transform: translateX(6px)

@media (prefers-reduced-motion: reduce)
  .lv-piece.is-wrong
    animation: none
</style>
