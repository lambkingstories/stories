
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
  gap: 8px
  margin: 0 0 10px

.lq-lamb
  width: 44px
  height: 44px
  max-width: none
  object-fit: contain

.lq-h
  margin: 0
  font-size: 1.08rem
  font-weight: 800

.lq-areas
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 8px 4px

.lq-area
  display: flex
  flex-direction: column
  align-items: center
  gap: 4px
  width: 78px
  padding: 0
  border: 0
  background: transparent
  color: var(--lk-muted, #5f6a7a)

.lq-round
  display: grid
  place-items: center
  width: 54px
  height: 54px
  border-radius: 50%
  background: #f3eee0
  transition: box-shadow 160ms ease-out, transform 160ms ease-out

.lq-img
  width: 40px
  height: 40px
  max-width: none
  object-fit: contain

.lq-name
  font-size: 0.7rem
  font-weight: 700
  line-height: 1.1
  text-align: center

.lq-area.is-on
  color: var(--lk-text, #1f2a3a)

  .lq-round
    background: #fff
    box-shadow: 0 0 0 3px #1f3a5f, 0 6px 14px -6px rgba(31, 58, 95, 0.55)
    transform: translateY(-2px)

.lq-hint
  margin: 14px 8px 4px
  text-align: center
  color: var(--lk-muted, #5f6a7a)
  font-size: 0.9rem

.lq-list
  display: flex
  flex-direction: column
  align-items: flex-start
  gap: 7px
  margin-top: 14px

// a question like a little speech bubble
.lq-q
  max-width: 100%
  min-height: 42px
  padding: 8px 16px
  border: 0
  border-radius: 20px 20px 20px 6px
  background: #e8eff8
  color: #17314f
  font-size: 0.95rem
  font-weight: 700
  line-height: 1.25
  text-align: left

  &:active
    background: #1f3a5f
    color: #fff

.lq-foot
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: space-between
  gap: 8px
  margin-top: 12px

.lq-more, .lq-page
  display: inline-flex
  align-items: center
  gap: 8px
  min-height: 40px
  padding: 0 14px
  border: 0
  border-radius: 999px
  font-size: 0.86rem
  font-weight: 800

.lq-more
  background: #1f3a5f
  color: #fff

.lq-page
  margin-left: auto
  background: transparent
  color: var(--lk-accent, #1d6a6a)
  text-decoration: underline

.lq-dots
  display: inline-flex
  gap: 4px

  i
    width: 6px
    height: 6px
    border-radius: 50%
    background: rgba(255, 255, 255, 0.4)

    &.is-on
      background: #fff
</style>
