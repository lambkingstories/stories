<script setup lang="ts">
/**
 * The first visit of the adventures (Anton, 22.12.2026): Lamby tells with joy what is waiting, and that one can begin in the Old Testament, in
 * the New Testament or both. Shown once (the page keeps that on the device). Lamby stays silent until the child switches the voice on (his
 * rule), so the big button plays the two sentences; when the voice is already on, they are said right away.
 */
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import AdvButton from '@/components/atoms/AdvButton.vue'
import ZIconography from '@/components/atoms/ZIconography.vue'
import AdvDialog from '@/components/molecules/AdvDialog.vue'
import { WELCOME_SAYS, WELCOME_UI } from '@/data/adventureWelcome'
import { childAsksLambi, hushLambi, soundIsOn, speakLambi, turnSoundOn } from '@/use/useLambiVoice'
import { toLang } from '@/utils/lambiBrain'

/** Where each testament goes on: the adventure's title and whether the child has begun something there; `null` when the build has none of it. */
type Side = { title: string; begun: boolean } | null
const props = defineProps<{ old: Side; fresh: Side }>()
const emit = defineEmits<{ pick: [side: 'old' | 'new']; close: [] }>()

const { locale } = useI18n({ useScope: 'global' })
const lang = computed(() => toLang(String(locale.value)))
const says = computed(() => WELCOME_SAYS[lang.value])
const ui = computed(() => WELCOME_UI[lang.value])
const sub = (side: { title: string; begun: boolean }) => (side.begun ? ui.value.goOn : ui.value.start).replace('{title}', side.title)

let later: ReturnType<typeof setTimeout> | undefined
function say() {
  clearTimeout(later)
  childAsksLambi()
  turnSoundOn()
  speakLambi(says.value, lang.value)
}

onMounted(() => {
  if (!soundIsOn()) return
  // after the change of the page: the Lamby that follows the child arrives in the next tick and falls silent there
  later = setTimeout(say, 400)
})
onBeforeUnmount(() => {
  clearTimeout(later)
  hushLambi()
})
</script>

<template lang="pug">
  AdvDialog(:title="ui.title" data-test="adventure-welcome" @close="emit('close')")
    p(v-for="line in says" :key="line" class="aw-line") {{ line }}
    button(type="button" class="aw-hear" data-lambi-ask data-test="welcome-hear" @click="say")
      ZIconography(name="headphones" :size="22")
      span {{ ui.hear }}
    template(#actions)
      //- the two beginnings: one below the other, side by side on a low screen
      div(class="aw-sides")
        div(v-if="props.old" class="aw-side")
          AdvButton(tone="gold" data-test="welcome-old" @click="emit('pick', 'old')") {{ ui.old }}
          p(class="aw-sub") {{ sub(props.old) }}
        div(v-if="props.fresh" class="aw-side")
          AdvButton(tone="blau" data-test="welcome-new" @click="emit('pick', 'new')") {{ ui.fresh }}
          p(class="aw-sub") {{ sub(props.fresh) }}
      button(type="button" class="aw-later" data-test="welcome-later" @click="emit('close')") {{ ui.later }}
</template>

<style scoped lang="sass">
.aw-line
  margin: 0 0 8px
  font-size: 0.95rem
  line-height: 1.4

.aw-hear
  display: inline-flex
  align-items: center
  gap: 8px
  min-height: 48px
  margin: 2px 0 4px
  padding: 8px 18px
  border: 1.5px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface-2)
  color: var(--lk-text)
  font: inherit
  font-weight: 800
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

.aw-sides
  display: flex
  flex-direction: column
  gap: 10px

.aw-side
  display: flex
  flex-direction: column
  gap: 6px

@media (orientation: landscape) and (max-height: 520px)
  .aw-sides
    flex-direction: row
    align-items: flex-start

  .aw-side
    flex: 1

  .aw-line
    margin-bottom: 4px
    font-size: 0.86rem
    line-height: 1.3

  .aw-hear
    min-height: 40px
    margin: 0
    padding: 4px 16px

  .aw-later
    min-height: 36px
    padding: 2px 8px

.aw-sub
  margin: 0
  font-size: 0.82rem
  color: var(--lk-muted)

.aw-later
  min-height: 44px
  padding: 8px
  border: 0
  background: transparent
  color: var(--lk-muted)
  font: inherit
  font-weight: 700
  text-decoration: underline
  cursor: pointer
</style>
