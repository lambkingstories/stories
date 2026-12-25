<script setup lang="ts">
/** The small note that says what became of a file that leaves the app (see `useFileNote`). */
import { useI18n } from 'vue-i18n'
import useFileNote from '@/use/useFileNote'

const { t } = useI18n({ useScope: 'global' })
const { kind, go, close } = useFileNote()
</script>

<template lang="pug">
  Teleport(to="body")
    transition(name="file-note")
      div(v-if="kind" class="file-note" :role="kind === 'failed' ? 'alert' : 'status'" data-test="file-note")
        p(class="file-note-text") {{ t(`app.file.${kind}`) }}
        div(v-if="kind === 'ready'" class="file-note-actions")
          button(type="button" class="lk-btn lk-btn--small" data-test="file-note-go" @click="go") {{ t('app.file.go') }}
          button(type="button" class="lk-btn lk-btn--small lk-btn--outline" @click="close") {{ t('app.file.close') }}
</template>

<style scoped lang="sass">
.file-note
  position: fixed
  left: 50%
  bottom: calc(env(safe-area-inset-bottom, 0px) + 96px)
  transform: translateX(-50%)
  // above the book reader (2000) and the time-lapse (1100), below the question to the parents (10000)
  z-index: 9700
  width: max-content
  max-width: min(92vw, 380px)
  padding: 14px 20px
  border: 1px solid var(--lk-line)
  border-radius: 24px
  background: var(--lk-surface)
  color: var(--lk-text)
  text-align: center
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.35)

.file-note-text
  margin: 0
  font-weight: 700

.file-note-actions
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 10px
  margin-top: 12px

.file-note-enter-active,
.file-note-leave-active
  transition: opacity 200ms ease-out

.file-note-enter-from,
.file-note-leave-to
  opacity: 0
</style>
