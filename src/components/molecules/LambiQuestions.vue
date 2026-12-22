<script setup lang="ts">
/**
 * The questions about the app (Anton 6.12.2026: "man wird vom Menü erschlagen, so viele Symbole" - simple and intuitive): the window opens with a few
 * questions about the page the child is on, as little speech bubbles. "Other topics" shows the parts of the app as a plain list of words (no pictures);
 * a tap on one shows its questions. All buttons, see `lambiHelp.ts`; a question whose answer is not recorded yet is not shown. The same window part
 * serves the roaming Lamby and the Lamby in the corner.
 */
import { computed, ref, watch } from 'vue'
import { HELP, HELP_UI, areaOf, helpQuestions, type AreaId, type Question } from '@/data/lambiHelp'
import { PLUS_UI } from '@/use/usePremium'
import type { LambiLang } from '@/data/lambiTalk'
import { prependBaseUrl } from '@/utils/function'

/** How many questions are shown at once. */
const AT_ONCE = 4

/** `tutorial`: the button of her tutorial is offered (the roaming Lamby; not in a game or at the sheet, where it would lead away). */
const props = defineProps<{ lang: LambiLang; area: AreaId | null; tutorial?: boolean }>()
const emit = defineEmits<{ 'update:area': [area: AreaId]; ask: [question: Question]; tutorial: [] }>()

const ui = computed(() => HELP_UI[props.lang])
/** The parts of the app that have something to ask. */
// the questions about Plus only while Plus exists (off for now, see `usePremium`)
const areas = computed(() => HELP.filter((a) => (PLUS_UI || a.id !== 'plus') && helpQuestions(a, props.lang).length))
const all = computed(() => (props.area ? helpQuestions(areaOf(props.area), props.lang) : []))
/** The list of the parts is shown: the page has no part of its own, or "other topics" was tapped. */
const listing = ref(!props.area)
const page = ref(0)
watch(
  () => props.area,
  (a) => {
    page.value = 0
    listing.value = !a
  }
)
const showList = computed(() => listing.value || !all.value.length)
const pages = computed(() => Math.ceil(all.value.length / AT_ONCE))
const shown = computed(() => all.value.slice(page.value * AT_ONCE, page.value * AT_ONCE + AT_ONCE))
const next = () => (page.value = (page.value + 1) % pages.value)
function pick(id: AreaId) {
  page.value = 0
  listing.value = false
  emit('update:area', id)
}
const lamb = prependBaseUrl('images/maskottchen/neu/sitzen.webp')
</script>

<template lang="pug">
  div(class="lq")
    div(class="lq-head")
      img(class="lq-lamb" :src="lamb" alt="" draggable="false")
      h2(class="lq-h" data-test="ask-title") {{ showList || !area ? ui.askTitle : areaOf(area).label[lang] }}
    //- her tutorial: she goes through everything and says in a few words what can be done
    button(v-if="tutorial" type="button" class="lq-tutorial" data-test="tutorial" @click="emit('tutorial')") {{ ui.tutorial }}
    //- the parts of the app: plain words, one below the other
    div(v-if="showList" class="lq-topics" data-test="ask-topics")
      button(v-for="a in areas" :key="a.id" type="button" class="lq-topic" :data-test="`topic-${a.id}`" @click="pick(a.id)")
        span {{ a.label[lang] }}
        span(class="lq-go" aria-hidden="true") ›
    //- the questions of one part, a few at a time
    template(v-else)
      div(class="lq-list")
        button(v-for="item in shown" :key="item.id" type="button" class="lq-q" :data-test="`q-${item.id}`" @click="emit('ask', item)") {{ item.q[lang] }}
      div(class="lq-foot")
        button(v-if="pages > 1" type="button" class="lq-more" data-test="more-questions" @click="next")
          | {{ ui.more }}
          span(class="lq-dots" aria-hidden="true")
            i(v-for="n in pages" :key="n" :class="{ 'is-on': n - 1 === page }")
        button(type="button" class="lq-other" data-test="other-topics" @click="listing = true") {{ ui.other }}
</template>

<style scoped lang="sass">
button
  font: inherit
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

.lq-head
  display: flex
  align-items: center
  gap: 6px
  margin: 0 0 8px

.lq-lamb
  width: 32px
  height: 32px
  max-width: none
  object-fit: contain

.lq-h
  margin: 0
  font-size: 0.95rem
  font-weight: 800

.lq-tutorial
  display: block
  width: 100%
  min-height: 40px
  margin: 0 0 8px
  padding: 6px 14px
  border: 0
  border-radius: 999px
  background: #dff0ec
  color: #175454
  font-size: 0.88rem
  font-weight: 800

  &:active
    background: #c9e6df

// the parts of the app: a plain list of words
.lq-topics
  display: flex
  flex-direction: column
  gap: 5px
  margin-top: 4px

.lq-topic
  display: flex
  align-items: center
  justify-content: space-between
  gap: 10px
  min-height: 40px
  padding: 4px 14px
  border: 1px solid rgba(31, 58, 95, 0.12)
  border-radius: 14px
  background: #f4f7fb
  color: #24405f
  font-size: 0.88rem
  font-weight: 700
  text-align: left

  &:active
    background: #dfe8f3

.lq-go
  flex: none
  font-size: 1.1rem
  line-height: 1
  color: rgba(36, 64, 95, 0.55)

.lq-list
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 6px
  margin-top: 4px

// a question like a little speech bubble
.lq-q
  max-width: 100%
  min-height: 40px
  padding: 7px 14px
  border: 1px solid rgba(31, 58, 95, 0.12)
  border-radius: 16px 16px 16px 5px
  background: #f4f7fb
  color: #24405f
  font-size: 0.84rem
  font-weight: 600
  line-height: 1.25
  text-align: left

  &:active
    background: #dfe8f3

.lq-foot
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: space-between
  gap: 6px
  margin-top: 10px

.lq-more, .lq-other
  display: inline-flex
  align-items: center
  gap: 7px
  min-height: 32px
  padding: 0 12px
  border: 0
  border-radius: 999px
  font-size: 0.76rem
  font-weight: 700

.lq-more
  background: #eef2f7
  color: #24405f

.lq-other
  margin-left: auto
  background: #dff0ec
  color: #175454

.lq-dots
  display: inline-flex
  gap: 4px

  i
    width: 5px
    height: 5px
    border-radius: 50%
    background: rgba(36, 64, 95, 0.25)

    &.is-on
      background: #24405f
</style>
