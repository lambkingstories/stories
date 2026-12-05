
<script setup lang="ts">
/**
 * The questions about the app: round pictures for the parts of it, and under them a few questions at a time as little speech bubbles (Anton 5.12.2026: nicer, no
 * ugly boxes and no giant lists). All buttons, see `lambiHelp.ts`. The same window part serves the roaming Lambi and the Lambi in the corner.
 */
import { computed, ref, watch } from 'vue'
import { HELP, HELP_UI, areaOf, type AreaId, type Question } from '@/data/lambiHelp'
import { UI, type LambiLang } from '@/data/lambiTalk'
import { prependBaseUrl } from '@/utils/function'

/** How many questions are shown at once. */
const AT_ONCE = 4

const props = defineProps<{ lang: LambiLang; area: AreaId | null }>()
defineEmits<{ 'update:area': [area: AreaId]; ask: [question: Question]; explain: [] }>()

const ui = computed(() => HELP_UI[props.lang])
const all = computed(() => (props.area ? areaOf(props.area).questions : []))
const page = ref(0)
watch(
  () => props.area,
  () => (page.value = 0)
)
const pages = computed(() => Math.ceil(all.value.length / AT_ONCE))
const shown = computed(() => all.value.slice(page.value * AT_ONCE, page.value * AT_ONCE + AT_ONCE))
const next = () => (page.value = (page.value + 1) % pages.value)
const picture = (icon: string) => prependBaseUrl(`images/${icon}.webp`)
</script>

<template lang="pug">
  div(class="lq")
    div(class="lq-head")
      img(class="lq-lamb" :src="picture('maskottchen/neu/sitzen')" alt="" draggable="false")
      h2(class="lq-h") {{ ui.askTitle }}
    div(class="lq-areas")
      button(v-for="a in HELP" :key="a.id" type="button" class="lq-area" :class="{ 'is-on': area === a.id }" :aria-pressed="area === a.id" :data-test="`topic-${a.id}`" @click="$emit('update:area', a.id)")
        span(class="lq-round")
          img(class="lq-img" :src="picture(a.icon)" alt="" draggable="false")
        span(class="lq-name") {{ a.label[lang] }}
    p(v-if="!area" class="lq-hint") {{ ui.pick }}
    div(v-else class="lq-list")
      button(v-for="item in shown" :key="item.id" type="button" class="lq-q" :data-test="`q-${item.id}`" @click="$emit('ask', item)") {{ item.q[lang] }}
    div(class="lq-foot")
      button(v-if="pages > 1" type="button" class="lq-more" data-test="more-questions" @click="next")
        | {{ ui.more }}
        span(class="lq-dots" aria-hidden="true")
          i(v-for="n in pages" :key="n" :class="{ 'is-on': n - 1 === page }")
      button(type="button" class="lq-page" data-test="explain-page" @click="$emit('explain')") {{ UI[lang].explainPage }}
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

.lq-areas
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 6px 2px

.lq-area
  display: flex
  flex-direction: column
  align-items: center
  gap: 3px
  width: 68px
  padding: 0
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)

.lq-round
  display: grid
  place-items: center
  width: 42px
  height: 42px
  border-radius: 50%
  background: #f6f2e8
  transition: box-shadow 160ms ease-out

.lq-img
  width: 30px
  height: 30px
  max-width: none
  object-fit: contain

.lq-name
  font-size: 0.65rem
  font-weight: 600
  line-height: 1.1
  text-align: center

.lq-area.is-on
  color: var(--lk-text, #1f2a3a)

  .lq-round
    background: #fff
    box-shadow: 0 0 0 1.5px #1d6a6a

.lq-hint
  margin: 12px 8px 4px
  text-align: center
  color: var(--lk-muted, #5f6a7a)
  font-size: 0.82rem

.lq-list
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 5px
  margin-top: 10px

// a question like a little speech bubble
.lq-q
  max-width: 100%
  min-height: 34px
  padding: 6px 13px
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

.lq-more, .lq-page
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

.lq-page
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
