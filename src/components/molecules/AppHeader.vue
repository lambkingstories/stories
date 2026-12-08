<script setup lang="ts">
/**
 * The top line of the main screens: Anton's logo (the lamb and the word mark, cut from his logo file; the word mark has a
 * cream version for the night look) on the left, the "Eltern" button on the right. The button opens the parents' sheet
 * (support us, shop, settings, legal); every link in it asks the parental gate on its own.
 */
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import useAvatar from '@/use/useAvatar'
import useUserName from '@/use/useUserName'
import { prependBaseUrl } from '@/utils/function'

const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
/** The logo leads back to the main menu from everywhere. */
function goHome() {
  void router.push({ name: 'app-main' })
}
// the picture the child chose in "Ich" is also shown here, and a tap leads to "Ich"
const { avatarSrc } = useAvatar()
// "Hallo, Name!" next to the picture, when the child gave a name (it stays on the device)
const { userName } = useUserName()
</script>

<template lang="pug">
  header(class="app-head")
    button(type="button" class="brand" :aria-label="t('app.nav.home')" @click="goHome")
      img(class="brand-lamb" :src="prependBaseUrl('images/logo/lk-lamm.webp')" alt="" draggable="false" decoding="async")
      img(class="brand-word is-day" :src="prependBaseUrl('images/logo/lk-wort-tag.webp')" alt="" draggable="false" decoding="async")
      img(class="brand-word is-night" :src="prependBaseUrl('images/logo/lk-wort-nacht.webp')" alt="" draggable="false" decoding="async")
    div(class="head-right")
      //- always there, next to the picture: "Hallo" and the name of the child (without a name: "Entdecker")
      span(class="hello" data-test="header-hello")
        span(class="hello-word") {{ t('app.main.helloWord') }}
        span(class="hello-name") {{ userName || t('app.main.helloExplorer') }}
      button(type="button" class="me-btn" :aria-label="t('app.nav.profile')" @click="router.push({ name: 'app-profile' })")
        img(:src="avatarSrc" alt="" class="me-img" draggable="false")
</template>

<style scoped lang="sass">
.app-head
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  min-height: calc(80px + env(safe-area-inset-top, 0px))
  padding: env(safe-area-inset-top, 0px) 16px 0

.brand
  display: flex
  align-items: center
  gap: 10px
  min-width: 0
  padding: 0
  border: 0
  background: transparent
  cursor: pointer
  -webkit-tap-highlight-color: transparent

.brand-lamb
  height: 48px
  width: auto
  display: block

.brand-word
  height: 40px
  width: auto
  display: block

.head-right
  display: flex
  align-items: center
  gap: 10px

.hello
  display: flex
  flex-direction: column
  align-items: flex-end
  min-width: 0
  max-width: 38vw
  line-height: 1.15
  text-align: right
  color: var(--lk-text)

.hello-word
  font-weight: 600
  font-size: 0.85rem
  color: var(--lk-muted)

.hello-name
  max-width: 100%
  overflow: hidden
  white-space: nowrap
  text-overflow: ellipsis
  font-weight: 800
  font-size: 1.1rem

@media (max-width: 340px)
  .hello-name
    font-size: 0.95rem

  // the narrowest phones: lamb and word mark a bit smaller, so that a long name has room next to them
  .brand
    gap: 8px

  .brand-lamb
    height: 40px

  .brand-word
    height: 34px

.me-btn
  flex: 0 0 auto
  width: 48px
  height: 48px
  padding: 0
  border: 2px solid var(--lk-accent)
  border-radius: 50%
  background: var(--lk-surface)
  cursor: pointer
  -webkit-tap-highlight-color: transparent

// the picture is round, not the button (the button keeps its edge free so that its touch area may reach out)
.me-img
  display: block
  width: 100%
  height: 100%
  border-radius: 50%
  object-fit: cover

.parent-btn
  display: inline-flex
  align-items: center
  gap: 8px
  min-height: 48px
  padding: 0 18px
  border: 1px solid var(--lk-line)
  border-radius: 28px
  background: var(--lk-surface)
  color: var(--lk-text)
  font-size: 1rem
  font-weight: 600
  cursor: pointer
  -webkit-tap-highlight-color: transparent

// A phone held wide (hardly 375 px high): a slim line, 44 px, with the small lamb, the word mark and the picture of the child.
@media (max-height: 450px) and (orientation: landscape)
  .app-head
    min-height: calc(44px + env(safe-area-inset-top, 0px))
    padding: env(safe-area-inset-top, 0px) max(16px, env(safe-area-inset-right, 0px)) 0 max(16px, env(safe-area-inset-left, 0px))

  .brand-lamb
    height: 34px

  .brand-word
    height: 28px

  .hello-word
    display: none

  .hello-name
    font-size: 0.95rem

  .me-btn
    width: 36px
    height: 36px
    border-width: 2px
    // the touch area is still the full line (44 px)
    position: relative

    &::after
      content: ''
      position: absolute
      inset: -6px

  // the logo is 34 px high on the slim line: its touch area is 44 px
  .brand
    position: relative

    &::after
      content: ''
      position: absolute
      inset: -5px -4px
</style>

<style lang="sass">
// the cream word mark for the night, the navy one for the day (not scoped: the look is set on <html>)
.app-head .brand-word.is-night
  display: none

:root[data-theme='night'] .app-head .brand-word.is-day
  display: none

:root[data-theme='night'] .app-head .brand-word.is-night
  display: block
</style>
