<script setup lang="ts">
/**
 * The adventure tab: the journeys as painted medals, in the order of the Bible; those not yet written stand closed in their place. The
 * adventures open one after the other, separately in the Old and in the New Testament (see `utils/adventureChain`): a tap on one that is not yet
 * its turn says which comes first. On the first visit Lamby welcomes the child (`AdventureWelcome`). A tap on an open medal opens its window.
 */
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import AdvButton from '@/components/atoms/AdvButton.vue'
import ZIconography from '@/components/atoms/ZIconography.vue'
import AppHeader from '@/components/molecules/AppHeader.vue'
import AdvDialog from '@/components/molecules/AdvDialog.vue'
import AdventureStars from '@/components/molecules/AdventureStars.vue'
import AdventureHero from '@/components/molecules/AdventureHero.vue'
import AdventureTimeline from '@/components/molecules/AdventureTimeline.vue'
import AdventureWelcome from '@/components/molecules/AdventureWelcome.vue'
import useAdventureLock from '@/use/useAdventureLock'
import { firstOf, testamentOf, type Testament } from '@/utils/adventureChain'
import { introSeen, rememberIntro } from '@/utils/adventureIntro'
import useLambi from '@/use/useLambi'
import { journeys } from '@/data/adventures'
import { medalThumb, onThumbError } from '@/utils/medalThumb'
import useGameWishes from '@/use/useGameWishes'
import useRewardCounts from '@/use/useRewardCounts'
import { isJourneyPlusLocked } from '@/utils/adventureAccess'
import { showUpsell } from '@/use/usePremium'
import PlusBadge from '@/components/atoms/PlusBadge.vue'
import { groupByEpoch } from '@/data/adventures/timeline'
import useAdventure from '@/use/useAdventure'
import { deleteArtwork, pageArtworkId } from '@/use/useArtworks'
import useJourneyPack from '@/use/useJourneyPack'
import { maxPoints, medalFor, nextStageIndex, pointsOf } from '@/utils/adventureScore'
import { inBibleOrder, journeyToContinue } from '@/utils/continueJourney'
import { prependBaseUrl } from '@/utils/function'
import { JESUS_PATH } from '@/data/jesusPath'
import { adventureLanguage } from '@/use/adventureLanguage'

const jesusText = computed(() => JESUS_PATH[adventureLanguage.value])
const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const route = useRoute()
const adv = useAdventure()
const { waitsFor, isClosed, keepWhatIsOpen } = useAdventureLock()
const lambi = useLambi()

const ui = (name: string) => prependBaseUrl(`images/abenteuer/ui/${name}.webp`)

const items = computed(() =>
  journeys.map((j) => {
    const p = adv.progressOf(j.id)
    const points = pointsOf(p)
    const max = maxPoints(j)
    const medal = p?.exam ? medalFor(points, max) : null
    // up to three stars for the share of the points (a quick look at how far the child is)
    const share = max ? points / max : 0
    const next = nextStageIndex(j, p)
    const begun = !!p && Object.keys(p.stages).length > 0
    return {
      journey: j,
      points,
      max,
      medal,
      stars: share >= 0.9 ? 3 : share >= 0.5 ? 2 : share > 0 ? 1 : 0,
      /** how many stages are done, for the bar and the line 'Chapter 2 of 6' */
      doneCount: next === null ? j.stages.length : next,
      total: j.stages.length,
      begun,
      /** every stage is gone through: the tile gets its own colour (Anton, 12.11.2026) */
      finished: begun && next === null,
      /** the adventure comes with Lamby Plus: it is marked in the list, before it is opened */
      plus: isJourneyPlusLocked(j.id),
      /** the adventure that has to be finished first (the adventures open one after the other), `null` when this one is open */
      waits: waitsFor(j.id)
    }
  })
)

const pack = useJourneyPack()

// the picture at the top: the medals of some adventures lie along the path of the journey (spread over the Bible, as many as exist)
const HERO_IDS = ['adam-eva', 'noah', 'abraham', 'josef', 'mose', 'david', 'weihnachten']
const heroMedals = computed(() => {
  const chosen = HERO_IDS.map((id) => journeys.find((j) => j.id === id)).filter((j): j is (typeof journeys)[number] => !!j)
  const rest = journeys.filter((j) => !chosen.includes(j))
  return [...chosen, ...rest].slice(0, 6).map((j) => j.medal)
})

// the time line of the Bible: one group per epoch, the adventures that are not built stand closed in their place
const groups = computed(() => groupByEpoch(items.value))

// the adventure to go on with: the first one that was begun and is not finished (in the order of the time line)
const goOn = computed(() => {
  const j = journeyToContinue(journeys, adv.progressOf, isClosed)
  return items.value.find((i) => i.journey.id === j?.id) ?? null
})

// two views of the same adventures: the list (the epochs one below the other) and the time line (from left to right, to wipe through); remembered
const VIEW_KEY = 'lk-adventure-view'
type HomeView = 'list' | 'timeline'
function readView(): HomeView {
  try {
    return localStorage.getItem(VIEW_KEY) === 'timeline' ? 'timeline' : 'list'
  } catch {
    return 'list'
  }
}
const view = ref<HomeView>(readView())
const tl = ref<InstanceType<typeof AdventureTimeline> | null>(null)

function setView(v: HomeView) {
  if (view.value === v) return
  view.value = v
  try {
    localStorage.setItem(VIEW_KEY, v)
  } catch {
    // not remembered in a private window
  }
}

/** How many adventures of an epoch have a cup, for the little count at the head of the epoch. */
const cupsOf = (g: { entries: { item?: { medal: string | null } | null }[] }) => g.entries.filter((e) => e.item?.medal).length

// the window of the journey that was tapped
const detailId = ref('')
const detail = computed(() => items.value.find((i) => i.journey.id === detailId.value))

// ── one after the other: a tap on an adventure that is not yet its turn says which one comes first
const lockedId = ref('')
const locked = computed(() => items.value.find((i) => i.journey.id === lockedId.value))
/** Where the child goes on in a testament: the first adventure of its chain that is not finished (it is always open). */
const goOnIn = (side: Testament) =>
  inBibleOrder(journeys).find((j) => testamentOf(j.id) === side && nextStageIndex(j, adv.progressOf(j.id)) !== null) ?? null
// the way to the tapped adventure begins at the first open one before it (what the child has begun is open)
const lockedNow = computed(() => {
  let first = locked.value?.waits ?? null
  for (let before = first && waitsFor(first.id); before; before = waitsFor(before.id)) first = before
  return first
})
function pick(id: string) {
  if (waitsFor(id)) lockedId.value = id
  else detailId.value = id
}
function goToNow() {
  const id = lockedNow.value?.id
  lockedId.value = ''
  if (id) detailId.value = id
}

// ── the first visit: Lamby welcomes the child and asks where to begin (once, kept on the device)
const welcome = ref(false)
function closeWelcome() {
  welcome.value = false
  rememberIntro()
}
/** Where a testament goes on for the welcome: what the child has begun there, else its adventure in turn. */
const welcomeAt = (side: Testament) => {
  const chain = inBibleOrder(journeys).filter((j) => testamentOf(j.id) === side)
  const started = journeyToContinue(chain, adv.progressOf, isClosed)
  const journey = started ?? goOnIn(side) ?? firstOf(side, journeys)
  if (!journey) return null
  const before = chain.slice(0, chain.findIndex((j) => j.id === journey.id))
  return { journey, begun: !!started || before.some((j) => nextStageIndex(j, adv.progressOf(j.id)) === null) }
}
/** What the welcome says under each testament. */
const sideOf = (side: Testament) => {
  const at = welcomeAt(side)
  return at && { title: at.journey.title, begun: at.begun }
}
function pickSide(side: Testament) {
  closeWelcome()
  const at = welcomeAt(side)
  if (at) detailId.value = at.journey.id
}

/**
 * A link to an adventure that is not yet open leads here (from the map, a stage, the card album): the window says why. It is read once and then
 * taken from the address, so that going back does not show the window again.
 */
function readAddress(): boolean {
  const asked = String(route.query?.locked ?? '')
  if (!asked) return false
  const waits = !!waitsFor(asked)
  if (waits) lockedId.value = asked
  const rest = { ...route.query }
  delete rest.locked
  void router.replace({ name: 'app-adventure', query: rest })
  return waits
}
/** The welcome comes on the first visit, but never while Lamby is explaining the page. */
function welcomeIfFirst() {
  welcome.value = !introSeen() && !lambi.explaining.value
}
function closeLocked() {
  lockedId.value = ''
  welcomeIfFirst()
}
onMounted(() => {
  if (!readAddress()) welcomeIfFirst()
})
watch(() => route.query?.locked, (asked) => asked && readAddress())
watch(
  () => lambi.explaining.value,
  (on) => !on && !lockedId.value && !detailId.value && welcomeIfFirst()
)

// ── to the Old or the New Testament at a tap (the New Testament stands far down the list)
function jumpTo(side: Testament) {
  if (view.value === 'timeline') {
    tl.value?.scrollToEpoch(side === 'old' ? 'anfang' : 'jesus')
    return
  }
  document.getElementById(`testament-${side}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function openFromDetail() {
  const id = detailId.value
  detailId.value = ''
  if (id) open(id)
}

function askFromDetail(kind: 'reset' | 'delete') {
  const id = detailId.value
  detailId.value = ''
  dialog.value = { kind, id }
}

// the slim line "Your rewards": how many cards and cups the child has, and the way to the next adventure game (a free wish, or how many stars are
// missing). It is the one star counter of this page; the full lists are in "Me" ("My rewards", "My games"), the line leads there.
const { wonCards, wonCups } = useRewardCounts()
const wishes = useGameWishes().wishes
const rewardsCounts = computed(() => `${t('app.adventure.rewardsCards', { n: wonCards.value }, wonCards.value)} · ${t('app.adventure.rewardsCups', { n: wonCups.value }, wonCups.value)}`)
const rewardsWish = computed(() =>
  wishes.value.free > 0
    ? t('app.bigGames.wishes', { n: wishes.value.free }, wishes.value.free)
    : wishes.value.allOpen
      ? t('app.profile.allBigOpen')
      : t('app.adventure.rewardsNext', { n: wishes.value.missing }, wishes.value.missing)
)

function go(id: string) {
  void router.push({ name: 'app-adventure-map', params: { journeyId: id } })
}

// What is asked in a dialog: the one-time download, starting again, or removing the downloaded files.
const dialog = ref<{ kind: 'download' | 'reset' | 'delete'; id: string } | null>(null)
const dialogJourney = computed(() => journeys.find((j) => j.id === dialog.value?.id))
const percent = computed(() => Math.round(pack.progress.value * 100))

/** A journey that was downloaded opens at once; otherwise the child is asked first (the download is made once). */
function open(id: string) {
  // an adventure of Plus without Plus: the Plus window comes at once, nothing is downloaded first
  if (isJourneyPlusLocked(id)) {
    showUpsell('adventure')
    return
  }
  // not yet its turn
  if (waitsFor(id)) {
    lockedId.value = id
    return
  }
  if (pack.isReady(id) || !pack.supported) {
    go(id)
    return
  }
  pack.failed.value = false
  dialog.value = { kind: 'download', id }
  // no question: the loading starts at once, and the map opens when it is done
  void startDownload()
}

async function startDownload() {
  const j = dialogJourney.value
  if (!j) return
  pack.failed.value = false
  const ok = await pack.download(j)
  if (ok && dialog.value?.kind === 'download') {
    dialog.value = null
    go(j.id)
  }
}

function startWithoutDownload() {
  const id = dialog.value?.id
  dialog.value = null
  if (id) go(id)
}

function closeDialog() {
  if (pack.busy.value) pack.cancel()
  dialog.value = null
}

/** Starting again: the stars, the cups and the pictures painted for this journey are gone. */
async function doReset() {
  const j = dialogJourney.value
  if (!j) return
  // starting again closes nothing (the stars go, the way stays open)
  keepWhatIsOpen(j.id)
  adv.reset(j.id)
  for (const s of j.stages) {
    if (s.task.kind === 'ausmalen' && s.task.image) await deleteArtwork(pageArtworkId(prependBaseUrl(s.task.image), 1))
  }
  dialog.value = null
}

async function doDelete() {
  const id = dialog.value?.id
  if (id) await pack.remove(id)
  dialog.value = null
}
</script>

<template lang="pug">
  div(class="home-page")
    AppHeader
    header(class="home-banner")
      AdventureHero(:medals="heroMedals")
      div(class="banner-text")
        h1(class="home-title") {{ t('app.nav.abenteuer') }}
    p(class="home-hint") {{ t('app.adventure.introSub') }}

    div(class="home-list")
      //- first what to do next: the adventure to go on with
      button(v-if="goOn" type="button" class="go-on" @click="detailId = goOn.journey.id")
        img(:src="prependBaseUrl(medalThumb(goOn.journey.medal))" alt="" draggable="false" class="go-on-art" @error="(e) => onThumbError(e, prependBaseUrl(goOn?.journey.medal ?? ''))")
        span(class="go-on-body")
          span(class="go-on-kicker") {{ t('app.adventure.continueJourney') }}
          span(class="go-on-title") {{ goOn.journey.title }}
          span(class="go-on-bar" aria-hidden="true")
            span(class="go-on-fill" :style="{ width: Math.round((goOn.doneCount / goOn.total) * 100) + '%' }")
          span(class="go-on-chap") {{ t('app.adventure.chapterOf', { n: Math.min(goOn.doneCount + 1, goOn.total), total: goOn.total }) }}
        span(class="go-on-go" aria-hidden="true")
          ZIconography(name="chevron-right" :size="22")

      //- the slim line: the rewards (cards, cups, the next game); a tap leads straight to "My rewards" (Anton 22.11.2026)
      router-link(:to="{ name: 'app-collection' }" :class="['rewards-line', { 'is-wish': wishes.free > 0 }]")
        img(:src="ui('stern-gold-3')" alt="" class="rewards-img" draggable="false")
        span(class="rewards-body")
          span(class="rewards-title") {{ t('app.adventure.rewardsTitle') }}
          span(class="rewards-text") {{ rewardsCounts }}
          span(class="rewards-wish") {{ rewardsWish }}
          span(v-if="!wishes.allOpen && wishes.free === 0" class="rewards-bar" aria-hidden="true")
            span(class="rewards-fill" :style="{ width: Math.round(wishes.share * 100) + '%' }")
        span(class="rewards-go" aria-hidden="true")
          ZIconography(name="chevron-right" :size="20")

      //- the same adventures in two views: the list, or the time line from left to right
      div(class="view-switch" role="group" :aria-label="t('app.adventure.viewLabel')")
        button(type="button" :class="['vs-btn', { 'is-on': view === 'list' }]" :aria-pressed="view === 'list'" @click="setView('list')") {{ t('app.adventure.viewList') }}
        button(type="button" :class="['vs-btn', { 'is-on': view === 'timeline' }]" :aria-pressed="view === 'timeline'" @click="setView('timeline')") {{ t('app.adventure.viewTimeline') }}

      //- to the Old or the New Testament (the child may begin in either, or go both side by side)
      div(class="jump" role="group" :aria-label="t('app.adventure.chainJump')")
        button(type="button" class="jump-chip" data-test="jump-old" @click="jumpTo('old')") {{ t('app.adventure.timelineOld') }}
        button(type="button" class="jump-chip" data-test="jump-new" @click="jumpTo('new')") {{ t('app.adventure.timelineNew') }}

      template(v-if="view === 'list'")
        section(v-for="g in groups" :key="g.epoch.id" :id="`epoch-${g.epoch.id}`" class="epoch")
          h2(v-if="g.epoch.id === 'anfang'" id="testament-old" class="testament") {{ t('app.adventure.timelineOld') }}
          h2(v-else-if="g.epoch.id === 'jesus'" id="testament-new" class="testament") {{ t('app.adventure.timelineNew') }}
          h2(class="epoch-title")
            span(class="epoch-name") {{ g.title }}
              small(class="epoch-sub") {{ g.sub }}
            span(v-if="cupsOf(g)" class="epoch-cups")
              img(:src="ui('pokal-gold')" alt="" draggable="false")
              | {{ cupsOf(g) }} / {{ g.entries.length }}
          //- "Who is Jesus?": a quiet line where the adventures with Jesus begin
          router-link(v-if="g.epoch.id === 'jesus'" :to="{ name: 'app-jesus' }" class="jesus-row")
            span(class="jesus-row-text")
              span(class="jesus-row-title") {{ jesusText.homeCardTitle }}
              span(class="jesus-row-sub") {{ jesusText.homeCardText }}
            ZIconography(name="chevron-right" :size="20")
          div(class="tile-grid")
            template(v-for="e in g.entries" :key="e.id")
              button(v-if="e.item" type="button" class="tile" :class="{ 'is-finished': e.item.finished, 'is-waiting': !!e.item.waits }" :data-journey="e.item.journey.id" @click="pick(e.item.journey.id)")
                span(class="tile-no") {{ e.nr }}
                span(v-if="e.item.finished" class="tile-check" aria-hidden="true") ✓
                span(v-if="e.item.plus" class="tile-plus")
                  PlusBadge
                span(class="tile-art")
                  img(:src="prependBaseUrl(medalThumb(e.item.journey.medal))" alt="" draggable="false" @error="(ev) => onThumbError(ev, prependBaseUrl(e.item?.journey.medal ?? ''))")
                  img(v-if="e.item.medal" :src="ui(`pokal-${e.item.medal === 'silver' ? 'silber' : e.item.medal}`)" alt="" class="tile-cup" draggable="false")
                  img(v-if="e.item.waits" :src="ui('lock')" alt="" class="tile-lock" draggable="false")
                span(class="tile-name") {{ e.title }}
                span(v-if="e.item.waits" class="tile-after") {{ t('app.adventure.chainAfter', { title: e.item.waits.title }) }}
                template(v-else)
                  span(v-if="e.item.begun && !e.item.medal" class="tile-bar" aria-hidden="true")
                    span(class="tile-fill" :style="{ width: Math.round((e.item.doneCount / e.item.total) * 100) + '%' }")
                  AdventureStars(:stars="e.item.stars" :size="16")
              div(v-else class="tile is-closed")
                span(class="tile-no") {{ e.nr }}
                span(class="tile-art")
                  //- the medal of a closed adventure already carries its padlock: no second lock on top (Anton 23.11.2026)
                  img(:src="ui('coin-locked')" alt="" draggable="false")
                span(class="tile-name") {{ e.title }}
                span(class="tile-soon") {{ t('app.adventure.soonLabel') }}

    //- the time line: the whole width of the screen
    div(v-if="view === 'timeline'" class="tl-wrap")
      AdventureTimeline(ref="tl" :groups="groups" :current-id="goOn?.journey.id ?? null" @pick="pick($event)")

    //- the window of one journey
    AdvDialog(v-if="detail" :title="detail.journey.title" @close="detailId = ''")
      div(class="journey")
        span(class="medal-art")
          img(:src="prependBaseUrl(detail.journey.medal)" alt="" draggable="false")
          img(v-if="detail.medal" :src="ui(`pokal-${detail.medal === 'silver' ? 'silber' : detail.medal}`)" alt="" class="medal-cup" draggable="false")
        p(v-if="detail.plus" class="journey-plus")
          PlusBadge
          span {{ t('app.adventure.plusBadgeLabel') }}
        p(class="journey-sub") {{ detail.journey.subtitle }}
        p(v-if="detail.journey.parentNote" class="journey-note" data-test="journey-parent-note") {{ detail.journey.parentNote }}
        div(class="journey-bar" role="progressbar" :aria-valuenow="detail.doneCount" aria-valuemin="0" :aria-valuemax="detail.total")
          span(class="journey-fill" :style="{ width: Math.round((detail.doneCount / detail.total) * 100) + '%' }")
        p(class="journey-chap") {{ t('app.adventure.chapterOf', { n: Math.min(detail.doneCount + 1, detail.total), total: detail.total }) }}
        div(class="journey-stars")
          AdventureStars(:stars="detail.stars" :size="26")
          span(v-if="detail.points" class="medal-points") {{ t('app.adventure.points', { n: detail.points, max: detail.max }) }}
        div(v-if="detail.points || adv.progressOf(detail.journey.id) || pack.isReady(detail.journey.id)" class="medal-tools")
          button(v-if="adv.progressOf(detail.journey.id)" type="button" class="medal-tool" @click="askFromDetail('reset')") {{ t('app.adventure.resetLink') }}
          button(v-if="pack.isReady(detail.journey.id)" type="button" class="medal-tool" @click="askFromDetail('delete')") {{ t('app.adventure.deleteLink') }}
      template(#actions)
        AdvButton(tone="gold" @click="openFromDetail") {{ detail.plus ? t('app.adventure.plusNextButton') : detail.begun ? t('app.adventure.continueJourney') : t('app.adventure.beginJourney') }}
        button(type="button" class="dlg-link" @click="detailId = ''") {{ t('app.adventure.dlg_close') }}

    //- an adventure that is not yet its turn: which comes first, and a way there
    AdvDialog(v-if="locked && locked.waits" :title="locked.journey.title" data-test="chain-dialog" @close="closeLocked")
      p(class="dlg-p" data-test="chain-text") {{ t('app.adventure.chainText', { title: locked.waits.title }) }}
      p(v-if="lockedNow && lockedNow.id !== locked.waits.id" class="dlg-p") {{ t('app.adventure.chainNow', { title: lockedNow.title }) }}
      template(#actions)
        AdvButton(v-if="lockedNow" tone="gold" data-test="chain-go" @click="goToNow") {{ t('app.adventure.chainGo', { title: lockedNow.title }) }}
        button(type="button" class="dlg-link" @click="closeLocked") {{ t('app.adventure.dlg_close') }}

    //- the first visit: Lamby welcomes the child
    AdventureWelcome(v-if="welcome" :old="sideOf('old')" :fresh="sideOf('new')" @pick="pickSide" @close="closeWelcome")

    //- the questions: download once, start again, remove the downloaded files
    AdvDialog(v-if="dialog && dialogJourney" :title="t(`app.adventure.dlg_${dialog.kind}_title`)" :closable="!pack.busy.value" @close="closeDialog")
      template(v-if="dialog.kind === 'download'")
        p(v-if="!pack.failed.value" class="dlg-p") {{ t('app.adventure.dlg_download_text', { title: dialogJourney.title, mb: dialogJourney.downloadMb ?? 8 }) }}
        div(v-if="!pack.failed.value" class="dl-bar" role="progressbar" :aria-valuenow="percent" aria-valuemin="0" aria-valuemax="100")
          span(class="dl-fill" :style="{ width: `${percent}%` }")
        p(v-if="!pack.failed.value" class="dlg-p dl-now") {{ t('app.adventure.dlg_loading', { n: percent }) }}
        p(v-if="!pack.failed.value" class="dlg-small") {{ t('app.adventure.dlg_privacy') }}
        p(v-if="pack.failed.value" class="dlg-p dl-failed" role="alert") {{ t('app.adventure.dlg_failed') }}
      p(v-else-if="dialog.kind === 'reset'" class="dlg-p") {{ t('app.adventure.dlg_reset_text', { title: dialogJourney.title }) }}
      p(v-else class="dlg-p") {{ t('app.adventure.dlg_delete_text', { mb: dialogJourney.downloadMb ?? 8 }) }}
      template(#actions)
        template(v-if="dialog.kind === 'download'")
          template(v-if="pack.failed.value")
            AdvButton(tone="gold" @click="startDownload") {{ t('app.adventure.dlg_retry') }}
            button(type="button" class="dlg-link" @click="startWithoutDownload") {{ t('app.adventure.dlg_without') }}
          button(v-else type="button" class="dlg-link" @click="closeDialog") {{ t('app.adventure.dlg_cancel') }}
        template(v-else-if="dialog.kind === 'reset'")
          AdvButton(tone="blau" @click="doReset") {{ t('app.adventure.dlg_reset_yes') }}
          AdvButton(tone="gold" @click="closeDialog") {{ t('app.adventure.dlg_reset_no') }}
        template(v-else)
          AdvButton(tone="blau" @click="doDelete") {{ t('app.adventure.dlg_delete_yes') }}
          AdvButton(tone="gold" @click="closeDialog") {{ t('app.adventure.dlg_reset_no') }}
</template>

<style scoped lang="sass">
$ink: var(--lk-text)

.home-page
  min-height: 100vh
  background: var(--lk-bg)
  color: $ink
  padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px))

.home-banner
  position: relative
  max-width: 560px
  margin: 4px auto 0
  border-radius: 24px
  overflow: hidden
  box-shadow: 0 10px 28px rgba(20, 40, 60, .18)
  // the page keeps its side gutters on narrow screens
  width: calc(100% - 32px)

.banner-text
  position: absolute
  left: 0
  bottom: 0
  padding: 26px 40px 12px 16px
  color: #fff
  background: radial-gradient(ellipse at 0% 100%, rgba(10, 25, 40, .62), rgba(10, 25, 40, 0) 72%)

.home-title
  margin: 0
  font-size: 1.9rem
  font-weight: 800
  line-height: 1.1
  text-shadow: 0 1px 6px rgba(0, 0, 0, .35)

// a phone on its side is only about 375 px high: the picture shrinks, so the adventures come into view at once
@media (max-height: 520px)
  .home-banner
    max-width: 300px

  .home-title
    font-size: 1.4rem

  .banner-text
    padding: 14px 24px 8px 12px

  .home-hint
    display: none

.home-hint
  max-width: 560px
  margin: 10px auto 0
  padding: 0 20px
  text-align: center
  font-size: 0.98rem
  line-height: 1.4
  color: var(--lk-muted)

.home-list
  display: flex
  flex-direction: column
  gap: 16px
  max-width: 560px
  margin: 18px auto 0
  padding: 0 16px

.journey
  display: flex
  flex-direction: column
  align-items: center
  gap: 6px
  text-align: center

.journey .medal-art
  width: 52%
  max-width: 190px
  margin: 4px 0 6px

.quiz-card
  display: flex
  align-items: center
  gap: 14px
  padding: 12px 18px 12px 12px
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)
  text-decoration: none
  -webkit-tap-highlight-color: transparent

  &:active
    transform: translateY(1px)

.quiz-img
  flex: 0 0 auto
  height: 44px
  width: auto
  display: block

.quiz-body
  display: flex
  flex-direction: column
  gap: 2px

.quiz-title
  font-weight: 800
  font-size: 1.05rem

.quiz-sub
  color: var(--lk-muted)
  font-size: 0.88rem

// the slim line with the rewards
.rewards-line
  display: flex
  align-items: center
  gap: 12px
  padding: 8px 14px 8px 10px
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)
  text-decoration: none
  -webkit-tap-highlight-color: transparent

  &:active
    transform: translateY(1px)

// a free wish: the line glows gold
.rewards-line.is-wish
  border: 2px solid #d4a83e
  background: rgba(255, 244, 196, 0.9)
  box-shadow: 0 0 0 3px rgba(255, 214, 90, 0.35)
  color: #3d2c00

.rewards-img
  flex: 0 0 auto
  height: 34px
  width: auto
  display: block

.rewards-body
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column
  gap: 1px

.rewards-title
  font-weight: 800
  font-size: 1rem

.rewards-text
  font-size: 0.88rem
  font-weight: 700

.rewards-wish
  font-size: 0.88rem
  line-height: 1.25
  color: var(--lk-muted)

.rewards-line.is-wish .rewards-wish
  color: inherit
  font-weight: 800

.rewards-bar
  display: block
  height: 6px
  margin-top: 4px
  border-radius: 999px
  background: var(--lk-track)
  overflow: hidden

.rewards-fill
  display: block
  height: 100%
  border-radius: 999px
  background: linear-gradient(90deg, #f6c445, #e8a317)

.rewards-go
  flex: none
  display: grid
  place-items: center
  color: var(--lk-muted)

.go-on
  display: flex
  align-items: center
  gap: 14px
  width: 100%
  padding: 12px 16px
  border: 1px solid #e8cf86
  border-radius: var(--lk-r-group)
  background: linear-gradient(135deg, #fff3cf, #fde6a8)
  color: #3a2a18
  font: inherit
  text-align: left
  cursor: pointer
  box-shadow: var(--lk-shadow)
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation

  &:active
    transform: scale(0.98)

.go-on-art
  flex: 0 0 auto
  width: 84px
  height: 84px
  object-fit: contain
  filter: drop-shadow(0 6px 8px rgba(60, 40, 10, 0.35))

.go-on-body
  flex: 1
  min-width: 0
  display: flex
  flex-direction: column
  gap: 4px

.go-on-kicker
  font-size: 0.85rem
  font-weight: 800
  color: #8a3a1a

.go-on-title
  font-size: 1.3rem
  font-weight: 800
  line-height: 1.15

.go-on-bar
  display: block
  height: 8px
  border-radius: 999px
  background: #f2e2b0
  overflow: hidden

.go-on-fill
  display: block
  height: 100%
  border-radius: 999px
  background: #c9962a

.go-on-chap
  font-size: 0.85rem
  color: #6b5a3f

.epoch
  scroll-margin-top: 56px

.epoch-title
  margin: 6px 4px 10px
  font-size: 1.2rem
  font-weight: 800

.jesus-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 10px
  margin: 0 0 12px
  padding: 10px 14px
  border: 1px solid var(--lk-line)
  border-left: 4px solid var(--lk-accent)
  border-radius: 12px
  background: transparent
  color: var(--lk-text)
  text-decoration: none

  :deep(.z-icon-outline)
    color: var(--lk-muted)

.jesus-row-text
  display: flex
  flex-direction: column
  min-width: 0

.jesus-row-title
  font-weight: 800
  font-size: 1rem

.jesus-row-sub
  font-size: 0.85rem
  color: var(--lk-muted)

.epoch-sub
  margin-left: 8px
  font-size: 0.8rem
  font-weight: 600
  color: var(--lk-muted)

// two big medals next to each other on a phone, three on a wider screen
.tile-grid
  display: grid
  grid-template-columns: repeat(auto-fill, minmax(148px, 1fr))
  gap: 12px

.tile-bar
  display: block
  width: 70%
  height: 6px
  border-radius: 999px
  background: var(--lk-track)
  overflow: hidden

.tile-fill
  display: block
  height: 100%
  border-radius: 999px
  background: #c9962a

.tile-name
  padding: 0 8px
  font-weight: 800
  font-size: 0.98rem
  line-height: 1.2

.go-on-go
  flex: none
  display: grid
  place-items: center
  width: 40px
  height: 40px
  border-radius: 50%
  background: #c9962a
  color: #fff

.view-switch
  // one big oval with a straight line in the middle: left or right is chosen, it does not look like two buttons (Anton 20.11.2026)
  position: relative
  align-self: center
  display: flex
  width: min(100%, 340px)
  min-height: 54px
  border: 1.5px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  overflow: hidden

  &::after
    content: ''
    position: absolute
    left: 50%
    top: 22%
    bottom: 22%
    width: 2px
    margin-left: -1px
    border-radius: 2px
    background: var(--lk-line)
    pointer-events: none

.vs-btn
  flex: 1 1 0
  min-height: 54px
  padding: 9px 12px
  border: 0
  border-radius: 0
  background: transparent
  color: var(--lk-muted)
  font: inherit
  font-size: 1.02rem
  font-weight: 800
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation
  transition: background 160ms ease-out, color 160ms ease-out

  // the chosen side: a soft tint and the colour of the app, no filled button
  &.is-on
    background: var(--lk-accent-soft)
    color: var(--lk-accent)

.tl-wrap
  margin-top: 6px

.epoch-title
  display: flex
  align-items: baseline
  justify-content: space-between
  gap: 10px

.epoch-cups
  display: inline-flex
  align-items: center
  gap: 4px
  flex: none
  font-size: 0.85rem
  font-weight: 800
  color: var(--lk-muted)

  img
    width: 20px
    height: 20px
    object-fit: contain

.tile
  position: relative
  display: flex
  flex-direction: column
  align-items: center
  gap: 5px
  padding: 14px 4px 10px
  border: 1px solid var(--lk-line)
  border-radius: var(--lk-r-group)
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  font: inherit
  color: inherit
  text-align: center
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation

  &:active:not(.is-closed)
    transform: scale(0.96)

  &.is-closed
    cursor: default
    opacity: 0.8

  // an adventure that is finished: only a mint green frame, the tile itself stays light (Anton, 8.12.2026)
  &.is-finished
    border-color: #4fcf9a
    border-width: 3px

    .tile-fill
      background: #2fa876

    .tile-check
      background: #23895f

.tile-check
  position: absolute
  right: 6px
  bottom: 8px
  width: 22px
  height: 22px
  border-radius: 50%
  display: inline-flex
  align-items: center
  justify-content: center
  background: #c9962a
  color: #fff
  font-size: 0.8rem
  font-weight: 800
  line-height: 1

.tile-no
  position: absolute
  left: 6px
  top: 6px
  min-width: 22px
  padding: 1px 6px
  border-radius: 999px
  background: var(--lk-track)
  color: var(--lk-muted)
  font-size: 0.8rem
  font-weight: 800
  line-height: 1.4

.tile-plus
  position: absolute
  right: 6px
  top: 6px
  z-index: 1

.journey-plus
  margin: 0
  display: flex
  align-items: center
  gap: 8px
  color: var(--lk-muted)
  font-size: 0.9rem
  font-weight: 700

.tile-art
  position: relative
  display: block
  width: 82%
  max-width: 110px
  // the round symbols are a little bigger (Anton, 13.11.2026); the square of the tile stays as it was, so only the picture grows
  transform: scale(1.2)
  transform-origin: 50% 46%
  margin-bottom: 6px

  img
    display: block
    width: 100%
    height: auto
    filter: drop-shadow(0 6px 8px rgba(60, 40, 10, 0.35))

.tile-art .tile-cup
  position: absolute
  right: -12%
  bottom: -6%
  width: 40%
  pointer-events: none

.tile-name
  font-weight: 800
  font-size: 0.85rem
  line-height: 1.15

.tile-soon
  font-size: 0.75rem
  color: var(--lk-muted)

// an adventure that is not yet its turn: its medal in grey with a lock, and after which it comes
.tile.is-waiting
  .tile-art > img:first-child
    filter: grayscale(1) opacity(0.55)

  .tile-name
    color: var(--lk-muted)

.tile-art .tile-lock
  position: absolute
  left: 50%
  top: 50%
  width: 34%
  transform: translate(-50%, -50%)
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35))

.tile-after
  padding: 0 8px
  font-size: 0.75rem
  line-height: 1.2
  color: var(--lk-muted)

// the two big parts of the list
.testament
  margin: 10px 4px 12px
  padding-bottom: 6px
  border-bottom: 2px solid var(--lk-line)
  font-size: 1.4rem
  font-weight: 800
  scroll-margin-top: 56px

.jump
  display: flex
  justify-content: center
  flex-wrap: wrap
  gap: 10px

.jump-chip
  min-height: 44px
  padding: 8px 18px
  border: 1px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  box-shadow: var(--lk-shadow)
  font: inherit
  font-weight: 800
  cursor: pointer
  touch-action: manipulation
  -webkit-tap-highlight-color: transparent

.journey-title
  margin: 4px 0 0
  font-size: 1.5rem
  font-weight: 800

.journey-sub
  margin: 0
  color: var(--lk-muted)

// the note for parents: small and calm, under the subtitle
.journey-note
  margin: 2px 0 0
  max-width: 30em
  color: var(--lk-muted)
  font-size: 0.9rem
  line-height: 1.35
  text-align: center

.journey-bar
  width: 100%
  height: 7px
  margin-top: 6px
  border-radius: 999px
  background: var(--lk-track)
  overflow: hidden

.journey-fill
  display: block
  height: 100%
  border-radius: 999px
  background: var(--lk-fill)

.journey-chap
  margin: 0 0 4px
  font-size: 0.9rem
  color: var(--lk-muted)

.journey-stars
  display: flex
  align-items: center
  gap: 8px
  margin-bottom: 8px

.journey .lk-btn
  margin-top: 4px

.more-title
  margin: 0 0 10px
  font-size: 1.3rem
  font-weight: 800

.more-row
  display: flex
  align-items: center
  gap: 18px

.more-item
  display: flex
  flex-direction: column
  align-items: center
  gap: 4px
  flex: 1

.more-medal
  position: relative
  display: block
  width: 96px

  img
    display: block
    width: 100%
    height: auto

  .more-lock
    position: absolute
    left: 50%
    top: 50%
    width: 30%
    transform: translate(-50%, -50%)

.more-name
  font-weight: 800

.more-soon
  font-size: 0.88rem
  color: var(--lk-muted)

.medal-tools
  display: flex
  align-items: center
  flex-wrap: wrap
  justify-content: center
  gap: 2px 14px
  margin-top: 4px

.medal-tool
  padding: 8px 6px
  border: 0
  background: transparent
  font: inherit
  font-size: 0.88rem
  font-weight: 600
  color: var(--lk-muted)
  text-decoration: underline
  cursor: pointer
  min-height: 44px

.dlg-p
  margin: 0 0 8px

.dlg-small
  margin: 0 0 8px
  font-size: 0.82rem
  font-weight: 600
  color: var(--lk-muted)

.dl-bar
  height: 16px
  margin: 10px 4px 6px
  border-radius: 999px
  background: rgba(120, 80, 30, 0.25)
  border: 2px solid #b98a2e
  overflow: hidden

.dl-fill
  display: block
  height: 100%
  background: linear-gradient(#ffe38a, #d4a83e)
  transition: width 160ms linear

.dl-now
  font-weight: 800

.dl-failed
  color: #a93d2e
  font-weight: 800

.dlg-link
  display: inline-flex
  align-items: center
  justify-content: center
  min-width: 44px
  min-height: 44px
  padding: 8px
  border: 0
  background: transparent
  font: inherit
  font-weight: 700
  color: var(--lk-muted)
  text-decoration: underline
  cursor: pointer

.medal
  display: flex
  flex-direction: column
  align-items: center
  gap: 6px
  width: 70%
  max-width: 240px
  padding: 0
  border: 0
  background: transparent
  font: inherit
  color: inherit
  text-align: center
  cursor: pointer
  -webkit-tap-highlight-color: transparent
  touch-action: manipulation
  transition: transform 120ms ease-out

  &:active:not(.closed)
    transform: scale(0.97)

  &.closed
    cursor: default
    opacity: 0.85

.medal-art
  position: relative
  display: block
  width: 100%

  img
    display: block
    width: 100%
    height: auto
    filter: drop-shadow(0 10px 14px rgba(60, 40, 10, 0.45))

.medal-art .medal-cup
  position: absolute
  right: -14%
  bottom: -6%
  width: 40%
  pointer-events: none

.medal-art .medal-lock
  position: absolute
  left: 50%
  top: 50%
  width: 30%
  transform: translate(-50%, -50%)
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35))

.medal-sub
  font-size: 0.9rem
  font-weight: 700
  color: var(--lk-muted)

.medal-progress
  display: flex
  align-items: center
  gap: 8px

.medal-points
  font-size: 0.9rem
  font-weight: 800
  color: var(--lk-text)

@media (prefers-reduced-motion: reduce)
  .dl-fill,
  .medal
    transition: none
</style>
