<script setup lang="ts">
/**
 * The start page: a hub that shows what the app can do and where the child stands.
 *   1. "Go on": one big card with the adventure the child is in (or the first one), so playing starts with one tap
 *   2. "Continue": the last book and the last picture (with a real cover when nothing was begun yet)
 *   3. the journey through the Bible, then the newest books
 *   4. last: the card for grown-ups (the shop, the sponsors, Lamby Plus)
 * (Anton 10.11.2026: the page began with advertising instead of playing; the three doors only repeated the bar below.)
 * The look follows the day/night theme (assets/css/theme.css). Support and shop links leave the app: they go through
 * `openExternal`, which asks the parents first. The design is neutral so that other publishers can have shelves, too.
 */
import { computed, onMounted, ref } from 'vue'
import { sizedImage } from '@/utils/sizedImage'
import { medalThumb, onThumbError } from '@/utils/medalThumb'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import AppHeader from '@/components/molecules/AppHeader.vue'
import useContentLanguage, { bookIn } from '@/use/useContentLanguage'
import HomeHero, { type HeroSlide } from '@/components/molecules/HomeHero.vue'
import HomeTileGrid from '@/components/molecules/HomeTileGrid.vue'
import { HOME_SHORTCUTS } from '@/data/homeShortcuts'
import { GAME_TILE_PREFIX, type HomeCard, type HomeTileId } from '@/utils/homeTiles'
import useBigGames from '@/use/useBigGames'
import { maxStarsOf } from '@/utils/bigGames'
import { boardsOf } from '@/utils/bilderMemory'
import useModels from '@/use/useModels'
import useApiBooks from '@/use/useApiBooks'
import useReadingProgress from '@/use/useReadingProgress'
import useAdventure from '@/use/useAdventure'
import useUserName from '@/use/useUserName'
import { listArtworks, type ArtworkMeta } from '@/use/useArtworks'
import { journeys } from '@/data/adventures'
import { sponsors } from '@/data/sponsors'
import { nextStageIndex } from '@/utils/adventureScore'
import { inBibleOrder, journeyToBegin, journeyToContinue } from '@/utils/continueJourney'
import { isColoringBook } from '@/utils/coloringBook'
import usePremium, { PLUS_UI } from '@/use/usePremium'
import { isJourneyPlusLocked } from '@/utils/adventureAccess'
import useAdventureLock from '@/use/useAdventureLock'
import { paintableArtworks } from '@/use/artworkAccess'
import SponsorLogo from '@/components/atoms/SponsorLogo.vue'
import PlusBadge from '@/components/atoms/PlusBadge.vue'
import { requireParent } from '@/use/useParentalGate'
import type { ApiBook, Locale } from '@/types/apiBook'
import { pickLocalizedImage } from '@/types/apiBook'
import { onImgFallback, withPlaceholder } from '@/utils/placeholder'
import { prependBaseUrl } from '@/utils/function'
import { contentLocale } from '@/utils/contentLocale'
import useGameWishes from '@/use/useGameWishes'

const { t, locale } = useI18n({ useScope: 'global' })
const router = useRouter()
const { lastReadId } = useModels()
const apiBooks = useApiBooks()
const { getPct } = useReadingProgress()
const adventure = useAdventure()
const { wishes, states: wishStates } = useGameWishes()
const bigGames = useBigGames()
// the memory has one board for every adventure that is in this build (its maximum of stars follows that)
const memoryBoards = boardsOf(journeys).length
const { plusOn } = usePremium()



const { lang } = useContentLanguage()
const allBooks = computed<ApiBook[]>(() => (apiBooks.state.all ?? []) as ApiBook[])

const artworks = ref<ArtworkMeta[]>([])

/**
 * The list of books is asked for after the first screen is drawn, not before: the start page does not wait for it (the shelves of the
 * last visit are kept on the device, see `bookListCache`, and the net only refreshes them).
 */
function afterFirstScreen(job: () => void) {
  const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  requestAnimationFrame(() => (idle ? idle(job, { timeout: 250 }) : setTimeout(job, 200)))
}

onMounted(() => {
  afterFirstScreen(() => void apiBooks.loadAllBooks())
  listArtworks()
    .then((list) => {
      // what was painted on a locked page is kept but not shown (see `artworkAccess`)
      // the tile on the start page goes on painting: only what can be painted on
      artworks.value = paintableArtworks(list)
    })
    .catch(() => {
      artworks.value = []
    })
})

// ── 1. welcome card ──────────────────────────────────────────────────────────

const { userName } = useUserName()

// The slides on top of the page: first the welcome (a short greeting, Anton 12.11.2026), then the library (29.12.2026: in the app, no longer the shop on the internet), Lamby Plus and the sponsors when there are some.
const slides = computed(() => {
  const list: HeroSlide[] = [
    {
      id: 'welcome',
      image: prependBaseUrl('images/bg/welcome-bg-1.webp'),
      title: t('app.home.welcomeTitle'),
      slogan: t('app.home.slogan'),
      text: userName.value ? t('app.home.welcomeShortName', { name: userName.value }) : t('app.home.welcomeShort')
    },
    { id: 'shop', image: prependBaseUrl('images/bg/welcome-bg-3.webp'), title: t('app.library.title'), text: t('app.library.slideText') }
  ]
  // Lamby Plus is the second slide (Anton 11.11.2026), the rest is on the Plus page. The app does not ask for gifts here any more
  // (Anton 10.11.2026): voluntary support is one small line at the end of the window for parents.
  if (PLUS_UI) {
    list.push({ id: 'plus', image: prependBaseUrl('images/bg/willkommen-plus-4.webp'), title: t('app.main.plusTitle'), text: t('app.main.plusText') })
  }
  if (sponsors.length) {
    list.push({ id: 'sponsors', image: prependBaseUrl('images/bg/welcome-bg-2.webp'), title: t('app.home.sponsorsTitle'), slogan: t('app.home.sponsorsShort'), text: t('app.home.sponsorsText') })
  }
  return list
})

const openSponsor = (id: string) => void router.push({ name: 'app-sponsor', params: { sponsorId: id } })

function openLibrary() {
  void router.push({ name: 'app-library' })
}

/** The way to the page for parents about Plus leads through the parental gate. */
async function openPlus() {
  if (!(await requireParent())) return
  void router.push({ name: 'app-plus' })
}

// ── the journey through the Bible (a row of medals to open an adventure) ─────

const { isWaiting, isClosed } = useAdventureLock()
const journeyTiles = computed(() =>
  inBibleOrder(journeys).map((j) => ({ id: j.id, title: j.title, image: prependBaseUrl(medalThumb(j.medal)), full: prependBaseUrl(j.medal), plus: isJourneyPlusLocked(j.id), waits: isWaiting(j.id) }))
)

function openJourney(id: string) {
  // not yet its turn: the list says what comes first
  if (isWaiting(id)) void router.push({ name: 'app-adventure', query: { locked: id } })
  else void router.push({ name: 'app-adventure-map', params: { journeyId: id } })
}

// ── 3. continue ──────────────────────────────────────────────────────────────

interface ResumeCard {
  id: 'adventure' | 'book' | 'picture' | 'games' | 'family'
  /** The small line above the title: book, painting or adventure. */
  kind: string
  title: string
  meta: string
  image: string
  /** 0–1, or -1 when there is nothing to measure yet. */
  progress: number
  empty: boolean
  /** The picture is a round medal: it stands whole on a soft blur of itself. */
  medal?: boolean
  go: () => void
}

/** The two pictures of the areas (small versions for the tiles; Anton chose them on 18.11.2026). */
const READ_AREA_IMAGE = prependBaseUrl('images/bg/lesen-geschichten-leben-klein.webp')
const lockImage = prependBaseUrl('images/abenteuer/ui/lock.webp')
const PAINT_AREA_IMAGE = prependBaseUrl('images/bg/malen-malbuch-klein.webp')

function bookTitle(book: ApiBook): string {
  return book.localizations?.[lang.value]?.title || book.localizations?.de?.title || ''
}

function bookPages(book: ApiBook): number {
  return book.localizations?.[lang.value]?.content?.length || book.localizations?.de?.content?.length || 0
}

const bookCard = computed<ResumeCard>(() => {
  const kind = t('app.home.kindBook')
  const book = lastReadId.value ? apiBooks.getById(lastReadId.value) : null
  if (!book) {
    // nothing read yet: the painted picture of the area (Jesus tells the children at the lake; Jesus sits left of the middle, the children right)
    return { id: 'book', kind, title: t('app.home.discoverBook'), meta: t('app.home.pickBook'), image: READ_AREA_IMAGE, focus: '50% 50%', progress: -1, empty: true, go: () => void router.push({ name: 'app-all-books' }) }
  }
  const total = bookPages(book)
  const pct = getPct(book.bookId, total)
  return {
    id: 'book',
    kind,
    title: bookTitle(book),
    meta: t('app.read.pageShort', { n: Math.max(1, Math.round(pct * total)), total }),
    image: withPlaceholder(sizedImage(pickLocalizedImage(book.previewImage, lang.value), 175)),
    progress: pct,
    empty: false,
    go: () => void router.push({ name: 'app-reader', params: { bookId: book.bookId } })
  }
})

const pictureCard = computed<ResumeCard>(() => {
  const kind = t('app.home.kindPicture')
  const list = [...artworks.value].sort((a, b) => b.updatedAt - a.updatedAt)
  const work = list.find((w) => !w.done) ?? list[0]
  const go = () => void router.push(work ? { name: 'app-coloring', query: { work: work.id } } : { name: 'app-coloring' })
  if (!work) {
    // nothing painted yet: the painted picture of the area (children's hands with crayons, the lamb, the window)
    return { id: 'picture', kind, title: t('app.home.discoverPicture'), meta: t('app.home.pickPicture'), image: PAINT_AREA_IMAGE, focus: '50% 50%', progress: -1, empty: true, go }
  }
  return { id: 'picture', kind, title: work.title, meta: t('app.home.begun'), image: work.thumb, progress: -1, empty: false, go }
})

/** The big card on top: the adventure the child is in; if none was begun, the first one. */
const hero = computed(() => {
  const begun = journeyToContinue(journeys, adventure.progressOf, isClosed)
  // none under way: the first adventure of the Bible that is open and not finished (a new child begins with Adam and Eve)
  const journey = begun ?? journeyToBegin(journeys, adventure.progressOf, isClosed)
  if (!journey) return null
  const total = journey.stages.length
  const next = begun ? (nextStageIndex(journey, adventure.progressOf(journey.id)) ?? 0) : 0
  return {
    begun: !!begun,
    title: journey.title,
    image: prependBaseUrl(journey.cover ?? journey.medal),
    // an adventure without a wide picture shows its round medal: whole, not cut off
    isMedal: !journey.cover,
    medal: prependBaseUrl(journey.medal),
    meta: t('app.home.chapterOf', { n: next + 1, total }),
    progress: next / total,
    go: () => void router.push({ name: 'app-adventure-map', params: { journeyId: journey.id } })
  }
})

/** The adventure the child is in (or the first one): one tap to play. */
const adventureCard = computed<ResumeCard>(() => {
  const h = hero.value
  const kind = t('app.home.kindAdventure')
  if (!h) return { id: 'adventure', kind, title: t('app.home.discoverAdventure'), meta: '', image: '', progress: -1, empty: true, go: () => void router.push({ name: 'app-adventure' }) }
  return { id: 'adventure', kind, title: h.title, meta: h.meta, image: h.image, medal: h.isMedal, progress: h.begun ? h.progress : -1, empty: !h.begun, go: h.go }
})

/** The games (leads to "My games"): the adventure games the stars have opened (the picture is the newest open one). */
const gamesCard = computed<ResumeCard>(() => {
  const w = wishes.value
  const states = wishStates.value
  const open = states.filter((s) => s.open)
  const shown = open[open.length - 1] ?? states[0]
  return {
    id: 'games',
    kind: t('app.home.kindGames'),
    title: t('app.home.gamesTitle'),
    // a free wish comes first ("You may pick a game!"), then the games open so far, else the way to the first wish
    meta: w.free > 0 ? t('app.bigGames.wishes', { n: w.free }, w.free) : open.length ? t('app.home.gamesOpen', { n: open.length, total: states.length }) : t('app.home.gamesNext', { n: w.missing }, w.missing),
    image: shown ? prependBaseUrl(shown.game.image) : '',
    progress: -1,
    empty: false,
    go: () => void router.push({ name: 'app-gameroom' })
  }
})

/** The family games (Anton, 17.11.2026: a card of their own): the painted symbol of the family, one tap to the page of the family games. */
const familyCard = computed<ResumeCard>(() => ({
  id: 'family',
  kind: t('app.bigGames.rooms.kindFamily'),
  title: t('app.family.hubTitle'),
  meta: t('app.bigGames.rooms.homeMeta'),
  image: prependBaseUrl('images/icons/kacheln/kachel-familie-c.webp'),
  medal: true,
  progress: -1,
  empty: false,
  go: () => void router.push({ name: 'app-family' })
}))

const cardIcon = (id: ResumeCard['id']) => (id === 'adventure' ? 'compass' : id === 'book' ? 'series' : id === 'picture' ? 'brush' : id === 'family' ? 'profile' : 'star')

/**
 * Every tile that can be on the page (Anton, 18.11.2026: the tiles can be moved, made small or wide, taken away and added): the five main tiles show
 * where the child stands, the others are shortcuts (see `data/homeShortcuts`). Which of them are shown, and in which order and size, is the layout
 * of the child (`useHomeLayout`).
 */
const tileCards = computed<Partial<Record<HomeTileId, HomeCard>>>(() => {
  const main: ResumeCard[] = [adventureCard.value, bookCard.value, pictureCard.value, gamesCard.value, familyCard.value]
  const out: Partial<Record<HomeTileId, HomeCard>> = {}
  for (const c of main) out[c.id] = { ...c, icon: cardIcon(c.id) }
  for (const [id, sc] of Object.entries(HOME_SHORTCUTS)) {
    // the tile of Plus only while Plus exists (a saved layout with it just leaves the place free)
    if (id === 'plus' && !PLUS_UI) continue
    out[id as HomeTileId] = {
      id: id as HomeTileId,
      kind: t(sc.kind),
      title: t(sc.title),
      meta: t(sc.meta),
      image: prependBaseUrl(sc.image),
      medal: true,
      progress: -1,
      empty: false,
      icon: sc.icon,
      go: () => (sc.to ? void router.push({ name: sc.to }) : void openPlus())
    }
  }
  // every adventure game on its own: open ones lead into the game (and show the stars won), closed ones lead to "My games", where they are picked
  for (const s of wishStates.value) {
    const id = `${GAME_TILE_PREFIX}${s.game.id}` as HomeTileId
    out[id] = {
      id,
      kind: t('app.home.kindGames'),
      title: t(`app.bigGames.${s.game.id}.title`),
      meta: s.open ? t('app.bigGames.levelStars', { n: bigGames.stars(s.game.id), max: maxStarsOf(s.game, memoryBoards) }) : t('app.bigGames.locked'),
      image: prependBaseUrl(s.game.image),
      progress: -1,
      empty: false,
      icon: 'star',
      go: () => void router.push(s.open ? { name: 'app-big-game', params: { gameId: s.game.id } } : { name: 'app-gameroom' })
    }
  }
  return out
})

// ── 4. new ───────────────────────────────────────────────────────────────────

const newBooks = computed<ApiBook[]>(() => {
  const now = Date.now()
  return allBooks.value
    .filter((b) => new Date(b.releaseDate).getTime() <= now && bookIn(b, lang.value))
    .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime())
    .slice(0, 10)
})

// a new book opens its page first (the picture, the five points, the short text); "To the book" there leads on into its area
function openBook(bookId: string) {
  void router.push({ name: 'app-book', params: { bookId } })
}
</script>

<template lang="pug">
  div(class="home")
    AppHeader

    main(class="home-body")
      //- first: Lamby Plus, the shop and the sponsors, as slides
      HomeHero(:slides="slides" :label="t('app.home.slideLabel')")
        template(#actions="{ id }")
          button(v-if="id === 'plus'" type="button" class="lk-btn hero-shop" @click="openPlus")
            span(class="hero-shop-label") {{ t('app.main.plusMore') }}
            ZIconography(name="chevron-right" :size="22")
          button(v-else-if="id === 'shop'" type="button" class="lk-btn hero-shop" @click="openLibrary")
            span(class="hero-shop-label") {{ t('app.library.slideButton') }}
            ZIconography(name="chevron-right" :size="22")
          template(v-else-if="id === 'sponsors'")
            button(v-for="sp in sponsors.slice(0, 3)" :key="sp.id" type="button" class="sponsor" :aria-label="sp.name" :data-sponsor="sp.id" @click="openSponsor(sp.id)")
              SponsorLogo(:sponsor="sp")
            button(type="button" class="lk-btn lk-btn--outline lk-btn--small sponsor-all" data-test="sponsors-all" @click="router.push({ name: 'app-sponsors' })") {{ t('app.home.seeAll') }}

      //- the tiles: the adventure, reading, painting, the games and the family, and what else the child has put here (a long press arranges them)
      HomeTileGrid(:cards="tileCards")
        template(#title)
          h2(class="block-title") {{ t('app.home.todayTitle') }}

      //- the journey through the Bible
      section(v-if="journeyTiles.length" class="block")
        div(class="block-head")
          div(class="block-titles")
            h2(class="block-title") {{ t('app.home.journeyTitle') }}
            p(class="block-sub") {{ t('app.home.journeySub') }}
          button(type="button" class="block-link" @click="router.push({ name: 'app-adventure' })")
            span {{ t('app.home.seeAll') }}
            ZIconography(name="chevron-right" :size="18")
        div(class="journey-row")
          button(v-for="j in journeyTiles" :key="j.id" type="button" :class="['journey-tile', { 'is-waiting': j.waits }]" @click="openJourney(j.id)")
            span(class="journey-art")
              img(:src="j.image" alt="" draggable="false" loading="lazy" @error="(e) => onThumbError(e, j.full)")
              span(v-if="j.plus" class="journey-plus")
                PlusBadge
              img(v-if="j.waits" :src="lockImage" alt="" class="journey-lock" draggable="false")
            span(class="journey-name") {{ j.title }}

      //- 4. new
      section(v-if="newBooks.length" class="block")
        div(class="block-head")
          h2(class="block-title") {{ t('app.home.newTitle') }}
          button(type="button" class="block-link" @click="router.push({ name: 'app-all-new-books' })")
            span {{ t('app.home.seeAll') }}
            ZIconography(name="chevron-right" :size="18")
        div(class="new-row")
          button(
            v-for="(book, i) in newBooks"
            :key="book.bookId"
            type="button"
            class="new-tile"
            @click="openBook(book.bookId)"
          )
            span(class="new-cover")
              img(
                :src="withPlaceholder(sizedImage(pickLocalizedImage(book.previewImage, lang), 120))"
                :alt="bookTitle(book)"
                loading="lazy"
                draggable="false"
                @error="onImgFallback"
              )
              span(v-if="i === 0" class="new-badge") {{ t('app.read.newBadge') }}
</template>

<style scoped lang="sass">
button
  -webkit-tap-highlight-color: transparent
  font-family: inherit

.home
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom, 0px))

.home-body
  max-width: 980px
  margin: 0 auto
  padding: 24px 16px 0
  display: flex
  flex-direction: column
  gap: 28px

.sponsor
  flex: none
  width: 60px
  padding: 0
  border: none
  border-radius: 18px
  background: transparent
  cursor: pointer

  &:focus-visible
    outline: 3px solid var(--lk-accent)
    outline-offset: 2px

.sponsor-all
  align-self: center
  margin-left: auto

.hero-shop
  width: 100%
  max-width: 340px
  // the button stands in the middle of the card and its words in the middle of the button
  margin: 0 auto
  justify-content: center
  gap: 10px
  padding: 0 20px

  :deep(.z-icon-outline)
    color: currentColor

.hero-shop-label
  flex: 0 1 auto
  text-align: center
  font-size: 1.1rem
  font-weight: 800

.hero-btn
  min-height: 44px
  padding: 0 18px
  border: none
  border-radius: var(--lk-r-btn)
  background: var(--lk-accent)
  color: var(--lk-on-accent)
  font-weight: 800
  font-size: 1rem
  cursor: pointer

// ── blocks ──
.block
  display: flex
  flex-direction: column
  gap: 10px

.block-head
  display: flex
  align-items: center
  justify-content: space-between

.block-title
  margin: 0
  font-weight: 800
  font-size: 1.4rem
  line-height: 1.2

.block-link
  flex: 0 0 auto
  white-space: nowrap
  display: inline-flex
  align-items: center
  gap: 2px
  min-height: 44px
  padding: 0 2px
  border: none
  background: transparent
  color: var(--lk-text)
  font-weight: 600
  font-size: 1rem
  cursor: pointer

// ── continue ──
// ── new ──
.new-row
  display: flex
  gap: 12px
  overflow-x: auto
  scroll-snap-type: x proximity
  margin: 0 -16px
  padding: 2px 16px 8px
  scroll-padding-left: 16px
  scrollbar-width: none

  &::-webkit-scrollbar
    display: none

.new-tile
  flex: 0 0 31%
  max-width: 190px
  scroll-snap-align: start
  border: none
  background: transparent
  padding: 0
  cursor: pointer

.new-cover
  position: relative
  display: block
  aspect-ratio: 3 / 4
  border-radius: var(--lk-r-cover)
  overflow: hidden
  background: var(--lk-surface-2)
  box-shadow: var(--lk-shadow)

  img
    width: 100%
    height: 100%
    object-fit: cover
    display: block

.new-badge
  position: absolute
  top: 8px
  left: 8px
  padding: 2px 8px
  border-radius: 6px
  background: var(--lk-new)
  color: #fff
  font-size: 0.75rem
  font-weight: 800
  letter-spacing: 0.04em

.block-titles
  min-width: 0

.block-sub
  margin: 0
  font-size: 0.9rem
  color: var(--lk-muted)

// ── the journey through the Bible ──
.journey-row
  display: flex
  gap: 12px
  overflow-x: auto
  scroll-snap-type: x proximity
  margin: 0 -16px
  padding: 4px 16px 10px
  scroll-padding-left: 16px
  scrollbar-width: none

  &::-webkit-scrollbar
    display: none

.journey-tile
  flex: 0 0 96px
  scroll-snap-align: start
  display: flex
  flex-direction: column
  align-items: center
  gap: 6px
  padding: 0
  border: none
  background: transparent
  color: var(--lk-text)
  cursor: pointer

// an adventure that is not yet its turn: grey, with a lock
.journey-tile.is-waiting
  .journey-art img:first-child
    filter: grayscale(1) opacity(0.55)

  .journey-name
    color: var(--lk-muted)

.journey-art .journey-lock
  position: absolute
  left: 50%
  top: 50%
  width: 40%
  height: auto
  transform: translate(-50%, -50%)
  filter: drop-shadow(0 3px 4px rgba(0, 0, 0, 0.35))

.journey-art
  position: relative
  display: block
  width: 96px
  height: 96px
  border-radius: 50%
  background: radial-gradient(circle at 50% 35%, var(--lk-surface), var(--lk-surface-2))
  border: 1px solid var(--lk-line)
  box-shadow: var(--lk-shadow)

  img
    display: block
    width: 100%
    height: 100%
    object-fit: contain
    border-radius: 50%

// the plate is as wide as it is (a box that sits at left 50% would only get half of the picture: the word was cut off)
.journey-plus
  position: absolute
  left: 50%
  bottom: -6px
  width: max-content
  transform: translateX(-50%)

.journey-name
  font-size: 0.85rem
  font-weight: 800
  line-height: 1.15
  text-align: center
  max-width: 96px

// ── tablet and wide ──
@media (min-width: 720px)
  .home-body
    padding: 24px 24px 0
    gap: 28px

  .new-row
    margin: 0 -28px
    padding-left: 28px
    padding-right: 28px
    scroll-padding-left: 28px
</style>
