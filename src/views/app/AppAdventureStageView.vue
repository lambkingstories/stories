<script setup lang="ts">
/**
 * One stage of an adventure (or the exam at the end): the text, the task, the questions, and the result with its stars.
 * The round picture at the top is the stage's scene cut out of the painted map. The coloring task opens the coloring screen and
 * comes back here (`?back=task`) with the stars it earned.
 */
import { noticeLambi } from '@/use/useLambiNotice'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, defineAsyncComponent } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import ZIconography from '@/components/atoms/ZIconography.vue'
import AppHeader from '@/components/molecules/AppHeader.vue'
import AdvButton from '@/components/atoms/AdvButton.vue'
import AdventureCount from '@/components/molecules/AdventureCount.vue'
import AdventureOverview, { type OverviewRow } from '@/components/molecules/AdventureOverview.vue'
import AdventureCardReveal from '@/components/molecules/AdventureCardReveal.vue'
import AdventureRewards from '@/components/molecules/AdventureRewards.vue'
import NewAwards from '@/components/molecules/NewAwards.vue'
import PlusBadge from '@/components/atoms/PlusBadge.vue'
import ExamPoints from '@/components/molecules/ExamPoints.vue'
import AdventureQuiz from '@/components/molecules/AdventureQuiz.vue'
const GameBuild = defineAsyncComponent(() => import('@/components/molecules/games/GameBuild.vue'))
const GameDots = defineAsyncComponent(() => import('@/components/molecules/games/GameDots.vue'))
const GameFly = defineAsyncComponent(() => import('@/components/molecules/games/GameFly.vue'))
const GameFind = defineAsyncComponent(() => import('@/components/molecules/games/GameFind.vue'))
const GameHarvest = defineAsyncComponent(() => import('@/components/molecules/games/GameHarvest.vue'))
const GameMemory = defineAsyncComponent(() => import('@/components/molecules/games/GameMemory.vue'))
const GameOrder = defineAsyncComponent(() => import('@/components/molecules/games/GameOrder.vue'))
const GameWater = defineAsyncComponent(() => import('@/components/molecules/games/GameWater.vue'))
const GameLights = defineAsyncComponent(() => import('@/components/molecules/games/GameLights.vue'))
const GameVerse = defineAsyncComponent(() => import('@/components/molecules/games/GameVerse.vue'))
const GameEcho = defineAsyncComponent(() => import('@/components/molecules/games/GameEcho.vue'))
const GameChannels = defineAsyncComponent(() => import('@/components/molecules/games/GameChannels.vue'))
const GameMirror = defineAsyncComponent(() => import('@/components/molecules/games/GameMirror.vue'))
const GameSow = defineAsyncComponent(() => import('@/components/molecules/games/GameSow.vue'))
const GameMissing = defineAsyncComponent(() => import('@/components/molecules/games/GameMissing.vue'))
const GameWipe = defineAsyncComponent(() => import('@/components/molecules/games/GameWipe.vue'))
const GameChain = defineAsyncComponent(() => import('@/components/molecules/games/GameChain.vue'))
const GameStack = defineAsyncComponent(() => import('@/components/molecules/games/GameStack.vue'))
const GameTrace = defineAsyncComponent(() => import('@/components/molecules/games/GameTrace.vue'))
const GameBalance = defineAsyncComponent(() => import('@/components/molecules/games/GameBalance.vue'))
const GameConstellation = defineAsyncComponent(() => import('@/components/molecules/games/GameConstellation.vue'))
const GameSlide = defineAsyncComponent(() => import('@/components/molecules/games/GameSlide.vue'))
const GameCrank = defineAsyncComponent(() => import('@/components/molecules/games/GameCrank.vue'))
const GameHold = defineAsyncComponent(() => import('@/components/molecules/games/GameHold.vue'))
const GameStew = defineAsyncComponent(() => import('@/components/molecules/games/GameStew.vue'))
const GameCross = defineAsyncComponent(() => import('@/components/molecules/games/GameCross.vue'))
const GameFocus = defineAsyncComponent(() => import('@/components/molecules/games/GameFocus.vue'))
const GameBeat = defineAsyncComponent(() => import('@/components/molecules/games/GameBeat.vue'))
const GameGlow = defineAsyncComponent(() => import('@/components/molecules/games/GameGlow.vue'))
const GameWeave = defineAsyncComponent(() => import('@/components/molecules/games/GameWeave.vue'))
const GameCloud = defineAsyncComponent(() => import('@/components/molecules/games/GameCloud.vue'))
const GameManna = defineAsyncComponent(() => import('@/components/molecules/games/GameManna.vue'))
const GameDiff = defineAsyncComponent(() => import('@/components/molecules/games/GameDiff.vue'))
const GameWords = defineAsyncComponent(() => import('@/components/molecules/games/GameWords.vue'))
const GameSneak = defineAsyncComponent(() => import('@/components/molecules/games/GameSneak.vue'))
const GameCave = defineAsyncComponent(() => import('@/components/molecules/games/GameCave.vue'))
const GameCue = defineAsyncComponent(() => import('@/components/molecules/games/GameCue.vue'))
const GameSwitch = defineAsyncComponent(() => import('@/components/molecules/games/GameSwitch.vue'))
const GameWinnow = defineAsyncComponent(() => import('@/components/molecules/games/GameWinnow.vue'))
const GameDew = defineAsyncComponent(() => import('@/components/molecules/games/GameDew.vue'))
const GameOverboard = defineAsyncComponent(() => import('@/components/molecules/games/GameOverboard.vue'))
const GameShore = defineAsyncComponent(() => import('@/components/molecules/games/GameShore.vue'))
const GameSacks = defineAsyncComponent(() => import('@/components/molecules/games/GameSacks.vue'))
const GameShade = defineAsyncComponent(() => import('@/components/molecules/games/GameShade.vue'))
const GameDays = defineAsyncComponent(() => import('@/components/molecules/games/GameDays.vue'))
const GameStatue = defineAsyncComponent(() => import('@/components/molecules/games/GameStatue.vue'))
const GameLamp = defineAsyncComponent(() => import('@/components/molecules/games/GameLamp.vue'))
const GameHours = defineAsyncComponent(() => import('@/components/molecules/games/GameHours.vue'))
const GameRavens = defineAsyncComponent(() => import('@/components/molecules/games/GameRavens.vue'))
const GameCaves = defineAsyncComponent(() => import('@/components/molecules/games/GameCaves.vue'))
const GameRain = defineAsyncComponent(() => import('@/components/molecules/games/GameRain.vue'))
const GameWhisper = defineAsyncComponent(() => import('@/components/molecules/games/GameWhisper.vue'))
const GameGlean = defineAsyncComponent(() => import('@/components/molecules/games/GameGlean.vue'))
const GameMeasure = defineAsyncComponent(() => import('@/components/molecules/games/GameMeasure.vue'))
const GameElders = defineAsyncComponent(() => import('@/components/molecules/games/GameElders.vue'))
const GameCradle = defineAsyncComponent(() => import('@/components/molecules/games/GameCradle.vue'))
const GameCoat = defineAsyncComponent(() => import('@/components/molecules/games/GameCoat.vue'))
const GameCows = defineAsyncComponent(() => import('@/components/molecules/games/GameCows.vue'))
const GameStone = defineAsyncComponent(() => import('@/components/molecules/games/GameStone.vue'))
const GameSearch = defineAsyncComponent(() => import('@/components/molecules/games/GameSearch.vue'))
const GameBaggage = defineAsyncComponent(() => import('@/components/molecules/games/GameBaggage.vue'))
const GameGather = defineAsyncComponent(() => import('@/components/molecules/games/GameGather.vue'))
const GameHarp = defineAsyncComponent(() => import('@/components/molecules/games/GameHarp.vue'))
const GameShepherd = defineAsyncComponent(() => import('@/components/molecules/games/GameShepherd.vue'))
const GamePebbles = defineAsyncComponent(() => import('@/components/molecules/games/GamePebbles.vue'))
const GameSling = defineAsyncComponent(() => import('@/components/molecules/games/GameSling.vue'))
const GameArrow = defineAsyncComponent(() => import('@/components/molecules/games/GameArrow.vue'))
const GameHem = defineAsyncComponent(() => import('@/components/molecules/games/GameHem.vue'))
const GameQuiet = defineAsyncComponent(() => import('@/components/molecules/games/GameQuiet.vue'))
const GameThrone = defineAsyncComponent(() => import('@/components/molecules/games/GameThrone.vue'))
const GameJars = defineAsyncComponent(() => import('@/components/molecules/games/GameJars.vue'))
const GameDive = defineAsyncComponent(() => import('@/components/molecules/games/GameDive.vue'))
const GameDecor = defineAsyncComponent(() => import('@/components/molecules/games/GameDecor.vue'))
const GameHonor = defineAsyncComponent(() => import('@/components/molecules/games/GameHonor.vue'))
const GameRide = defineAsyncComponent(() => import('@/components/molecules/games/GameRide.vue'))
const GamePost = defineAsyncComponent(() => import('@/components/molecules/games/GamePost.vue'))
const GamePeace = defineAsyncComponent(() => import('@/components/molecules/games/GamePeace.vue'))
const GameForge = defineAsyncComponent(() => import('@/components/molecules/games/GameForge.vue'))
const GameCrib = defineAsyncComponent(() => import('@/components/molecules/games/GameCrib.vue'))
const GameSign = defineAsyncComponent(() => import('@/components/molecules/games/GameSign.vue'))
const GameRoad = defineAsyncComponent(() => import('@/components/molecules/games/GameRoad.vue'))
const GameNet = defineAsyncComponent(() => import('@/components/molecules/games/GameNet.vue'))
const GameBoats = defineAsyncComponent(() => import('@/components/molecules/games/GameBoats.vue'))
const GameRoof = defineAsyncComponent(() => import('@/components/molecules/games/GameRoof.vue'))
const GameBail = defineAsyncComponent(() => import('@/components/molecules/games/GameBail.vue'))
const GameCrowd = defineAsyncComponent(() => import('@/components/molecules/games/GameCrowd.vue'))
const GameBundle = defineAsyncComponent(() => import('@/components/molecules/games/GameBundle.vue'))
const GameBread = defineAsyncComponent(() => import('@/components/molecules/games/GameBread.vue'))
const GameRow = defineAsyncComponent(() => import('@/components/molecules/games/GameRow.vue'))
const GameTurnBack = defineAsyncComponent(() => import('@/components/molecules/games/GameTurnBack.vue'))
const GameShout = defineAsyncComponent(() => import('@/components/molecules/games/GameShout.vue'))
const GameDig = defineAsyncComponent(() => import('@/components/molecules/games/GameDig.vue'))
const GameCoin = defineAsyncComponent(() => import('@/components/molecules/games/GameCoin.vue'))
const GameMeet = defineAsyncComponent(() => import('@/components/molecules/games/GameMeet.vue'))
const GameClimb = defineAsyncComponent(() => import('@/components/molecules/games/GameClimb.vue'))
const GameHalve = defineAsyncComponent(() => import('@/components/molecules/games/GameHalve.vue'))
const GameUnwrap = defineAsyncComponent(() => import('@/components/molecules/games/GameUnwrap.vue'))
const GamePrepare = defineAsyncComponent(() => import('@/components/molecules/games/GamePrepare.vue'))
const GameLamps = defineAsyncComponent(() => import('@/components/molecules/games/GameLamps.vue'))
const GameHelp = defineAsyncComponent(() => import('@/components/molecules/games/GameHelp.vue'))
const GameFischzug = defineAsyncComponent(() => import('@/components/molecules/games/GameFischzug.vue'))
const GameGraze = defineAsyncComponent(() => import('@/components/molecules/games/GameGraze.vue'))
const GameBotengang = defineAsyncComponent(() => import('@/components/molecules/games/GameBotengang.vue'))
const GameWanderweg = defineAsyncComponent(() => import('@/components/molecules/games/GameWanderweg.vue'))
const GameTischdecken = defineAsyncComponent(() => import('@/components/molecules/games/GameTischdecken.vue'))
const GameFensterlaeden = defineAsyncComponent(() => import('@/components/molecules/games/GameFensterlaeden.vue'))
const GameLichtweg = defineAsyncComponent(() => import('@/components/molecules/games/GameLichtweg.vue'))
const GameUmfuellen = defineAsyncComponent(() => import('@/components/molecules/games/GameUmfuellen.vue'))
const GameBrotturm = defineAsyncComponent(() => import('@/components/molecules/games/GameBrotturm.vue'))
const GameUmladen = defineAsyncComponent(() => import('@/components/molecules/games/GameUmladen.vue'))
const GameHebebaum = defineAsyncComponent(() => import('@/components/molecules/games/GameHebebaum.vue'))
const GameRollenregal = defineAsyncComponent(() => import('@/components/molecules/games/GameRollenregal.vue'))
const GameMauerwerk = defineAsyncComponent(() => import('@/components/molecules/games/GameMauerwerk.vue'))
const GameHerausnehmen = defineAsyncComponent(() => import('@/components/molecules/games/GameHerausnehmen.vue'))
const GameFesttafel = defineAsyncComponent(() => import('@/components/molecules/games/GameFesttafel.vue'))
const GameLaufwege = defineAsyncComponent(() => import('@/components/molecules/games/GameLaufwege.vue'))
const GameStadtmorgen = defineAsyncComponent(() => import('@/components/molecules/games/GameStadtmorgen.vue'))
const GameSonnenuhr = defineAsyncComponent(() => import('@/components/molecules/games/GameSonnenuhr.vue'))
const GameStollen = defineAsyncComponent(() => import('@/components/molecules/games/GameStollen.vue'))
const GameGebaerde = defineAsyncComponent(() => import('@/components/molecules/games/GameGebaerde.vue'))
const GameAbgeben = defineAsyncComponent(() => import('@/components/molecules/games/GameAbgeben.vue'))
const GameZeigen = defineAsyncComponent(() => import('@/components/molecules/games/GameZeigen.vue'))
const GameMeiden = defineAsyncComponent(() => import('@/components/molecules/games/GameMeiden.vue'))
const GameRaetsel = defineAsyncComponent(() => import('@/components/molecules/games/GameRaetsel.vue'))
const GameTorheben = defineAsyncComponent(() => import('@/components/molecules/games/GameTorheben.vue'))
const GameSelig = defineAsyncComponent(() => import('@/components/molecules/games/GameSelig.vue'))
const GameScheffel = defineAsyncComponent(() => import('@/components/molecules/games/GameScheffel.vue'))
const GameNahblick = defineAsyncComponent(() => import('@/components/molecules/games/GameNahblick.vue'))
const GameWehen = defineAsyncComponent(() => import('@/components/molecules/games/GameWehen.vue'))
const GameHirtenruf = defineAsyncComponent(() => import('@/components/molecules/games/GameHirtenruf.vue'))
const GameBaugrund = defineAsyncComponent(() => import('@/components/molecules/games/GameBaugrund.vue'))
const GameEinladen = defineAsyncComponent(() => import('@/components/molecules/games/GameEinladen.vue'))
const GameAusschau = defineAsyncComponent(() => import('@/components/molecules/games/GameAusschau.vue'))
const GameReigen = defineAsyncComponent(() => import('@/components/molecules/games/GameReigen.vue'))
const GameSchreiben = defineAsyncComponent(() => import('@/components/molecules/games/GameSchreiben.vue'))
const GameBriefe = defineAsyncComponent(() => import('@/components/molecules/games/GameBriefe.vue'))
const GameLob = defineAsyncComponent(() => import('@/components/molecules/games/GameLob.vue'))
const GamePalmen = defineAsyncComponent(() => import('@/components/molecules/games/GamePalmen.vue'))
const GamePerlentore = defineAsyncComponent(() => import('@/components/molecules/games/GamePerlentore.vue'))
const GameWandschatten = defineAsyncComponent(() => import('@/components/molecules/games/GameWandschatten.vue'))
const GameBeiseite = defineAsyncComponent(() => import('@/components/molecules/games/GameBeiseite.vue'))
const GameBretter = defineAsyncComponent(() => import('@/components/molecules/games/GameBretter.vue'))
const GameReisig = defineAsyncComponent(() => import('@/components/molecules/games/GameReisig.vue'))
const GameBesuch = defineAsyncComponent(() => import('@/components/molecules/games/GameBesuch.vue'))
const GameGerade = defineAsyncComponent(() => import('@/components/molecules/games/GameGerade.vue'))
const GameWiederfinden = defineAsyncComponent(() => import('@/components/molecules/games/GameWiederfinden.vue'))
const GameSegel = defineAsyncComponent(() => import('@/components/molecules/games/GameSegel.vue'))
const GamePurpur = defineAsyncComponent(() => import('@/components/molecules/games/GamePurpur.vue'))
const GameWerkstatt = defineAsyncComponent(() => import('@/components/molecules/games/GameWerkstatt.vue'))
const GameEselLaden = defineAsyncComponent(() => import('@/components/molecules/games/GameEselLaden.vue'))
const GameHebrontor = defineAsyncComponent(() => import('@/components/molecules/games/GameHebrontor.vue'))
const GameFestzug = defineAsyncComponent(() => import('@/components/molecules/games/GameFestzug.vue'))
const GameZeugen = defineAsyncComponent(() => import('@/components/molecules/games/GameZeugen.vue'))
const GameSprachen = defineAsyncComponent(() => import('@/components/molecules/games/GameSprachen.vue'))
const GameKoerbe = defineAsyncComponent(() => import('@/components/molecules/games/GameKoerbe.vue'))
const GameHuepfen = defineAsyncComponent(() => import('@/components/molecules/games/GameHuepfen.vue'))
const GameWagen = defineAsyncComponent(() => import('@/components/molecules/games/GameWagen.vue'))
const GameSpaehen = defineAsyncComponent(() => import('@/components/molecules/games/GameSpaehen.vue'))
const GameGarben = defineAsyncComponent(() => import('@/components/molecules/games/GameGarben.vue'))
const GameKeltern = defineAsyncComponent(() => import('@/components/molecules/games/GameKeltern.vue'))
const GameKuehenil = defineAsyncComponent(() => import('@/components/molecules/games/GameKuehenil.vue'))
const GameUmarmen = defineAsyncComponent(() => import('@/components/molecules/games/GameUmarmen.vue'))
const GameBegegnung = defineAsyncComponent(() => import('@/components/molecules/games/GameBegegnung.vue'))
const GameHandmuehle = defineAsyncComponent(() => import('@/components/molecules/games/GameHandmuehle.vue'))
const GameSiegel = defineAsyncComponent(() => import('@/components/molecules/games/GameSiegel.vue'))
const GameNaamanerde = defineAsyncComponent(() => import('@/components/molecules/games/GameNaamanerde.vue'))
const GameLaternen = defineAsyncComponent(() => import('@/components/molecules/games/GameLaternen.vue'))
const GameSpross = defineAsyncComponent(() => import('@/components/molecules/games/GameSpross.vue'))
const GameZionwege = defineAsyncComponent(() => import('@/components/molecules/games/GameZionwege.vue'))
const GameWunschkarten = defineAsyncComponent(() => import('@/components/molecules/games/GameWunschkarten.vue'))
const GameFloesse = defineAsyncComponent(() => import('@/components/molecules/games/GameFloesse.vue'))
const GameSchnitzen = defineAsyncComponent(() => import('@/components/molecules/games/GameSchnitzen.vue'))
const GameGranatapfel = defineAsyncComponent(() => import('@/components/molecules/games/GameGranatapfel.vue'))
const GameStufen = defineAsyncComponent(() => import('@/components/molecules/games/GameStufen.vue'))
const GameSchatzkammer = defineAsyncComponent(() => import('@/components/molecules/games/GameSchatzkammer.vue'))
const GameBecher = defineAsyncComponent(() => import('@/components/molecules/games/GameBecher.vue'))
const GamePfand = defineAsyncComponent(() => import('@/components/molecules/games/GamePfand.vue'))
const GameLaubhuetten = defineAsyncComponent(() => import('@/components/molecules/games/GameLaubhuetten.vue'))
const GameFroesche = defineAsyncComponent(() => import('@/components/molecules/games/GameFroesche.vue'))
const GameSaum = defineAsyncComponent(() => import('@/components/molecules/games/GameSaum.vue'))
const GameUfer = defineAsyncComponent(() => import('@/components/molecules/games/GameUfer.vue'))
const GameSchriftrolle = defineAsyncComponent(() => import('@/components/molecules/games/GameSchriftrolle.vue'))
const GameSchattenweg = defineAsyncComponent(() => import('@/components/molecules/games/GameSchattenweg.vue'))
const GameSonnenaufgang = defineAsyncComponent(() => import('@/components/molecules/games/GameSonnenaufgang.vue'))
const GameTor = defineAsyncComponent(() => import('@/components/molecules/games/GameTor.vue'))
const GameZepter = defineAsyncComponent(() => import('@/components/molecules/games/GameZepter.vue'))
const GameBoten = defineAsyncComponent(() => import('@/components/molecules/games/GameBoten.vue'))
const GameGebote = defineAsyncComponent(() => import('@/components/molecules/games/GameGebote.vue'))
const GameBachsteine = defineAsyncComponent(() => import('@/components/molecules/games/GameBachsteine.vue'))
const GameZaehlung = defineAsyncComponent(() => import('@/components/molecules/games/GameZaehlung.vue'))
const GameHirtenfeuer = defineAsyncComponent(() => import('@/components/molecules/games/GameHirtenfeuer.vue'))
const GameWeitersagen = defineAsyncComponent(() => import('@/components/molecules/games/GameWeitersagen.vue'))
const GameStern = defineAsyncComponent(() => import('@/components/molecules/games/GameStern.vue'))
const GameLot = defineAsyncComponent(() => import('@/components/molecules/games/GameLot.vue'))
const GameSitzplaetze = defineAsyncComponent(() => import('@/components/molecules/games/GameSitzplaetze.vue'))
const GameZwoelf = defineAsyncComponent(() => import('@/components/molecules/games/GameZwoelf.vue'))
const GameSynagoge = defineAsyncComponent(() => import('@/components/molecules/games/GameSynagoge.vue'))
const GameZehn = defineAsyncComponent(() => import('@/components/molecules/games/GameZehn.vue'))
const GameKinder = defineAsyncComponent(() => import('@/components/molecules/games/GameKinder.vue'))
const GameHundertfach = defineAsyncComponent(() => import('@/components/molecules/games/GameHundertfach.vue'))
const GameAnhalten = defineAsyncComponent(() => import('@/components/molecules/games/GameAnhalten.vue'))
const GameHerberge = defineAsyncComponent(() => import('@/components/molecules/games/GameHerberge.vue'))
const GameHeimtragen = defineAsyncComponent(() => import('@/components/molecules/games/GameHeimtragen.vue'))
const GameHeimweg = defineAsyncComponent(() => import('@/components/molecules/games/GameHeimweg.vue'))
const GameJugs = defineAsyncComponent(() => import('@/components/molecules/games/GameJugs.vue'))
const GameEnough = defineAsyncComponent(() => import('@/components/molecules/games/GameEnough.vue'))
const GameQuails = defineAsyncComponent(() => import('@/components/molecules/games/GameQuails.vue'))
const GameStaffs = defineAsyncComponent(() => import('@/components/molecules/games/GameStaffs.vue'))
const GameSerpent = defineAsyncComponent(() => import('@/components/molecules/games/GameSerpent.vue'))
const GameDonkey = defineAsyncComponent(() => import('@/components/molecules/games/GameDonkey.vue'))
const GameCommission = defineAsyncComponent(() => import('@/components/molecules/games/GameCommission.vue'))
const GameArms = defineAsyncComponent(() => import('@/components/molecules/games/GameArms.vue'))
const GameJudges = defineAsyncComponent(() => import('@/components/molecules/games/GameJudges.vue'))
const GameSignal = defineAsyncComponent(() => import('@/components/molecules/games/GameSignal.vue'))
const GameGrapes = defineAsyncComponent(() => import('@/components/molecules/games/GameGrapes.vue'))
const GameWord = defineAsyncComponent(() => import('@/components/molecules/games/GameWord.vue'))
const GameHush = defineAsyncComponent(() => import('@/components/molecules/games/GameHush.vue'))
const GameHide = defineAsyncComponent(() => import('@/components/molecules/games/GameHide.vue'))
const GameBake = defineAsyncComponent(() => import('@/components/molecules/games/GameBake.vue'))
const GamePack = defineAsyncComponent(() => import('@/components/molecules/games/GamePack.vue'))
const GameLower = defineAsyncComponent(() => import('@/components/molecules/games/GameLower.vue'))
const GameStep = defineAsyncComponent(() => import('@/components/molecules/games/GameStep.vue'))
const GameRings = defineAsyncComponent(() => import('@/components/molecules/games/GameRings.vue'))
const GameClues = defineAsyncComponent(() => import('@/components/molecules/games/GameClues.vue'))
const GameBirds = defineAsyncComponent(() => import('@/components/molecules/games/GameBirds.vue'))
const GameSilver = defineAsyncComponent(() => import('@/components/molecules/games/GameSilver.vue'))
const GameRelay = defineAsyncComponent(() => import('@/components/molecules/games/GameRelay.vue'))
const GameCatch = defineAsyncComponent(() => import('@/components/molecules/games/GameCatch.vue'))
const GameRing = defineAsyncComponent(() => import('@/components/molecules/games/GameRing.vue'))
const GameCairn = defineAsyncComponent(() => import('@/components/molecules/games/GameCairn.vue'))
const GameCycle = defineAsyncComponent(() => import('@/components/molecules/games/GameCycle.vue'))
const GameGuess = defineAsyncComponent(() => import('@/components/molecules/games/GameGuess.vue'))
const GameHerd = defineAsyncComponent(() => import('@/components/molecules/games/GameHerd.vue'))
const GamePuzzle = defineAsyncComponent(() => import('@/components/molecules/games/GamePuzzle.vue'))
const GameShare = defineAsyncComponent(() => import('@/components/molecules/games/GameShare.vue'))
const GameSort = defineAsyncComponent(() => import('@/components/molecules/games/GameSort.vue'))
const GameStones = defineAsyncComponent(() => import('@/components/molecules/games/GameStones.vue'))
const GameWay = defineAsyncComponent(() => import('@/components/molecules/games/GameWay.vue'))
import AdventureStars from '@/components/molecules/AdventureStars.vue'
import SoundPanel from '@/components/molecules/SoundPanel.vue'
import ReadAloud from '@/components/molecules/ReadAloud.vue'
import { journeyById, journeys } from '@/data/adventures'
import { inBibleOrder } from '@/utils/continueJourney'
import { albumCards, albumSetCard } from '@/utils/collection'
import { memoryVerseOf } from '@/data/memoryVerses'
import { JESUS_PATH } from '@/data/jesusPath'
import useFamilySave from '@/use/useFamilySave'
import useAwards from '@/use/useAwards'
import { adventureLanguage } from '@/use/adventureLanguage'
import { isJourneyPlusLocked } from '@/utils/adventureAccess'
import useAdventureLock from '@/use/useAdventureLock'
import useLambi from '@/use/useLambi'
import useAdventure from '@/use/useAdventure'
import usePremium from '@/use/usePremium'
import { isStagePlusLocked } from '@/utils/adventureAccess'
import { getArtwork, pageArtworkId } from '@/use/useArtworks'
import { prependBaseUrl } from '@/utils/function'
import useTaskProgress from '@/use/useTaskProgress'
import useButtonSounds from '@/use/useButtonSounds'
import useMusic from '@/use/useMusic'
import useSfx from '@/use/useSfx'
import { finalStars, maxPoints, medalFor, partialStars, pointsOf, quizStars, stageStarsOf, starAccount } from '@/utils/adventureScore'
import { jobNoteKey, paintJobsOf, readJobResults } from '@/utils/paintJobs'
import { clearViaStats, isViaStats } from '@/utils/adventureStats'
import useCelebration from '@/use/useCelebration'
import type { AdventureStage } from '@/types/adventure'

const { t } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()
const adv = useAdventure()

const journey = computed(() => journeyById(String(route.params.journeyId)))
const isExam = computed(() => route.params.stageId === 'pruefung')
const stage = computed<AdventureStage | undefined>(() =>
  isExam.value ? undefined : journey.value?.stages.find((s) => s.id === Number(route.params.stageId))
)

type Phase = 'text' | 'task' | 'painted' | 'bridge' | 'quiz' | 'result' | 'free'
/** The game of this stage played again as a reward from "My game room" (profile): no stars, no progress, no story and questions. */
const freePlay = computed(() => route.query.free === '1')
const startPhase = (): Phase => {
  // the exam that was done before: the child lands on the result again (the menu of the end of the adventure), "try again" starts the questions afresh
  if (isExam.value) return adv.progressOf(String(route.params.journeyId))?.exam ? 'result' : 'quiz'
  if (route.query.free === '1') return 'task'
  // back from the coloring screen: the finished picture ("done"), or on to the questions
  if (route.query.back === 'task') return route.query.done === '1' ? 'painted' : 'bridge'
  return 'text'
}
const phase = ref<Phase>(startPhase())
const progressOfStage = computed(() => (stage.value && journey.value ? adv.stageOf(journey.value.id, stage.value.id) : undefined))
/** The best stars of this stage so far (after the questions), and those of the game alone. */
const stageStars = computed(() => stageStarsOf(progressOfStage.value))
const bestGameStars = computed(() => progressOfStage.value?.gameStars ?? progressOfStage.value?.stars ?? 0)
/**
 * This try: the stars of its game and, after the questions, its final stars. The map keeps the best of all tries, but the result
 * page always says what THIS try earned (a try with a wrong answer never shows the three stars of an earlier, better one).
 */
const tryGame = ref<number | null>(route.query.back === 'task' && route.query.stars !== undefined ? Number(route.query.stars) : null)
const tryFinal = ref<number | null>(null)
/** The answers of this try, for the account on the result page (the same lines at every stage). */
const tryCorrect = ref(0)
const tryWrong = ref(0)
const gameStars = computed(() => tryGame.value ?? bestGameStars.value)
/** The lines of the account on the result page (never a negative number, only lines that say something). */
const account = computed(() => starAccount(gameStars.value, tryCorrect.value, tryWrong.value, isQuizStage.value))
const shownStars = computed(() => tryFinal.value ?? stageStars.value)
/** Stars the questions took away from the game's stars. */
const lostStars = computed(() => (phase.value === 'result' ? Math.max(0, gameStars.value - shownStars.value) : 0))
/** Stars the right answers brought back (the net gain of the questions). */
const gainedStars = computed(() => (phase.value === 'result' && tryFinal.value !== null ? Math.max(0, tryFinal.value - gameStars.value) : 0))
/** The last time the stage was finished it was the first time (then the map slides on to the next stage; a replay leaves the map where it is). */
const lastWasFirst = ref(false)
/** Which try this is: a new one starts the questions afresh. */
const attempt = ref(0)

/**
 * The tasks of the picture, drawn by chance every time the stage is entered anew (back from the painting screen they are the same ones, so
 * "keep painting" keeps them). Every task that is done is one star.
 */
const paintJobs = ref(
  stage.value?.task.kind === 'ausmalen'
    ? paintJobsOf(String(route.params.journeyId), Number(route.params.stageId), stage.value.task.jobs, stage.value.task.jobCount ?? 3, { redraw: route.query.back !== 'task' })
    : []
)
/** What the last "done" found for each task (in the order of the tasks): done, wrong tool or colour, not enough yet. */
const jobResults = computed(() => (phase.value === 'painted' ? readJobResults(String(route.params.journeyId), Number(route.params.stageId)) : []))
const paintRows = computed(() =>
  paintJobs.value.map((job, i) => {
    const status = jobResults.value[i]
    const key = status ? jobNoteKey(job, status) : null
    return { job, status, mark: status === 'met' ? '✓' : '✗', note: key ? t(key) : '' }
  })
)

/** The stars the painted picture earned (30 % of it painted: one, 40 %: two, 70 %: three). */
const paintedStars = computed(() => {
  const n = Number(route.query.stars)
  return Number.isFinite(n) ? Math.max(0, Math.min(3, Math.round(n))) : 3
})

const taskKind = computed(() => stage.value?.task.kind)
const hasCountGame = computed(() => taskKind.value === 'zaehlen' && (!!stage.value?.task.groups?.length || (!!stage.value?.task.image && !!stage.value.task.count)))
const isPaint = computed(() => taskKind.value === 'ausmalen' && !!stage.value?.task.image)
const isQuizStage = computed(() => taskKind.value === 'quiz')
const countN = computed(() => stage.value?.task.count ?? 0)
const gameTask = computed(() => stage.value?.task)
const taskImage = computed(() => stage.value?.task.image ?? '')
const taskImageOff = computed(() => stage.value?.task.imageOff)
const taskBackground = computed(() => stage.value?.task.background)
const questionsNow = computed(() => (isExam.value ? journey.value?.exam : stage.value?.questions) ?? [])
const questionsKey = computed(() => `${journey.value?.id}-${route.params.stageId}-${attempt.value}`)

const steps = computed(() => (isQuizStage.value ? ['text', 'quiz'] : ['text', 'task', 'quiz']) as Phase[])
const stepIndex = (p: Phase) => steps.value.indexOf(p === 'painted' ? 'task' : p === 'bridge' || p === 'result' ? 'quiz' : p)
/** How far the child has come: the index of the part that is on now; the parts before it are done. Reading the story again keeps it. */
const reached = ref(Math.max(0, stepIndex(startPhase())))
/** The questions have been started: they stay where they were when the child looks at the story in between. */
const quizStarted = ref(startPhase() === 'quiz')
/** Where the child came from when the story is read again (the way back arrow). */
const backFrom = ref<Phase | null>(null)

watch(phase, (p) => {
  reached.value = Math.max(reached.value, stepIndex(p))
  if (p === 'quiz') quizStarted.value = true
})

const stepState = (s: Phase): 'done' | 'now' | 'todo' => {
  const i = steps.value.indexOf(s)
  if (phase.value === 'result' || i < reached.value) return 'done'
  return i === reached.value ? 'now' : 'todo'
}
const stepLabel = (s: Phase) =>
  s === 'text' ? t('app.adventure.stepStory') : s === 'quiz' ? t('app.adventure.stepQuiz') : isPaint.value ? t('app.adventure.stepPaint') : t('app.adventure.stepGame')

const quizCorrect = computed(() => (stage.value && journey.value ? adv.stageOf(journey.value.id, stage.value.id)?.quizCorrect : undefined))

/** The parts of the stage one under the other, with what is done and what comes next. */
function overviewRows(withStars: boolean): OverviewRow[] {
  return steps.value.map((s) => {
    const state = stepState(s)
    const row: OverviewRow = { key: s, label: stepLabel(s), state }
    if (s === 'text' && state === 'done') row.detail = t('app.adventure.ovRead')
    if (s === 'task' && state === 'done') {
      if (withStars && gameStars.value > 0) row.stars = gameStars.value
      if (gameStars.value === 0) row.detail = t('app.adventure.ovSkipped')
    }
    if (s === 'quiz') {
      row.detail =
        phase.value === 'result' && quizCorrect.value !== undefined
          ? t('app.adventure.ovRight', { n: quizCorrect.value, total: questionsNow.value.length })
          : t('app.adventure.ovQuestions', { n: questionsNow.value.length })
    }
    return row
  })
}

const img = (path: string) => prependBaseUrl(path)
const ui = (name: string) => img(`images/abenteuer/ui/${name}.webp`)

/**
 * The arrow at the top: one step back. From the questions, the game or the overview it leads to the story, which can be read again
 * (its button then goes back to where the child came from); from the story itself, and from the end, it leads to the map.
 */
function onBack() {
  if (freePlay.value) {
    stopAll()
    void router.push({ name: 'app-games-stage' })
    return
  }
  if (isExam.value) {
    goMap()
    return
  }
  if (phase.value === 'result') {
    goMap(stage.value?.id, lastWasFirst.value)
    return
  }
  if (phase.value === 'text') {
    // a stage that was played before: the map stays where it was; a new one: the map shows where the child is
    goMap(progressOfStage.value?.done ? stage.value?.id : undefined)
    return
  }
  backFrom.value = phase.value === 'task' ? null : phase.value
  phase.value = 'text'
}

function fromText() {
  if (backFrom.value) {
    phase.value = backFrom.value
    backFrom.value = null
    return
  }
  toTask()
}

/** The big picture of the stage (one per stage, painted for the journey). */
const heroSrc = computed(() => (stage.value?.image ? img(stage.value.image) : ''))

const backLabel = computed(() => (freePlay.value ? t('app.adventure.backToRoom') : phase.value === 'text' || phase.value === 'result' ? t('app.adventure.backToMap') : t('app.adventure.back')))

/** The way back has been taken: the star tones of this page that are still to come are dropped. */
const leaving = ref(false)

/**
 * Back to the map. From a stage that was finished for the first time the map slides on to the next one and the way lights up
 * (`from`); from a stage that was played again, or when the child just leaves, the map stays at that stage (`at`).
 */
function goMap(stageId?: number, first = false) {
  const j = journey.value
  if (!j) return
  // the page is left in silence: what is still to ring (star tones, the fanfare of the result) stops, so that nothing rings into the next page
  leaving.value = true
  stopAll()
  // a stage (or the exam) that was played again from the statistics: the way back leads to the statistics
  if (isViaStats(j.id, isExam.value ? 'pruefung' : String(stage.value?.id ?? ''))) {
    clearViaStats()
    void router.replace({ name: 'app-adventure-stats', params: { journeyId: j.id } })
    return
  }
  const query: Record<string, string> = {}
  if (stageId) query[first ? 'from' : 'at'] = String(stageId)
  void router.replace({ name: 'app-adventure-map', params: { journeyId: j.id }, query })
}

/** The picture the child has just painted: the paint with the line art over it, as a small picture. */
const paintedSrc = ref('')

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () => reject(new Error('image'))
    el.src = src
  })
}

async function buildPainted() {
  const image = stage.value?.task.image
  if (!image) return
  const url = prependBaseUrl(image)
  const rec = await getArtwork(pageArtworkId(url, 1))
  if (!rec) return
  paintedSrc.value = rec.thumb
  let blobUrl = ''
  try {
    blobUrl = URL.createObjectURL(rec.drawing)
    const [line, paint] = await Promise.all([loadImage(url), loadImage(blobUrl)])
    const k = Math.min(1, 900 / Math.max(rec.width, rec.height))
    const c = document.createElement('canvas')
    c.width = Math.round(rec.width * k)
    c.height = Math.round(rec.height * k)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.drawImage(paint, 0, 0, c.width, c.height)
    ctx.globalCompositeOperation = 'multiply'
    ctx.drawImage(line, 0, 0, c.width, c.height)
    paintedSrc.value = c.toDataURL('image/webp', 0.86)
  } catch {
    // the small picture saved with the painting stays
  } finally {
    if (blobUrl) URL.revokeObjectURL(blobUrl)
  }
}

const { showUpsell } = usePremium()

/** The memory verse of the adventure, shown at its end; it stands on the back of the golden card (which the child has won once every stage has three stars). */
/** Awards that a finished stage or exam has brought (the line "new award" in the result). */
const stageAwards = useAwards()
const wonNow = ref<string[]>([])
watch(
  () => phase.value,
  (p) => {
    if (p === 'result') wonNow.value = stageAwards.check()
    else wonNow.value = []
  }
)

/** The coloring picture of the adventure is a present of the gold cup only (Anton, 17.11.2026): it opens in the coloring program. */
function paintGift() {
  const g = journey.value?.gift
  if (g) void router.push({ name: 'app-coloring', query: { source: g.image, type: 'image' } })
}

/** At the end of Easter: the way "Who is Jesus?" is offered quietly. */
const jesusText = computed(() => JESUS_PATH[adventureLanguage.value])
const memoryVerse = computed(() => (journey.value ? memoryVerseOf(journey.value.id, adventureLanguage.value) : null))
const cardWon = computed(() => {
  const j = journey.value
  if (!j) return false
  return albumSetCard(j, albumCards(j, (stageId) => adv.stageOf(j.id, stageId))).have
})

/** The next adventure in the order of the Bible (Anton, 17.11.2026: after Adam and Eve comes Noah, whether it is free or with Plus): shown at the end. */
const nextJourney = computed(() => {
  const j = journey.value
  if (!j) return null
  const order = inBibleOrder(journeys)
  const at = order.findIndex((x) => x.id === j.id)
  return (at >= 0 ? order[at + 1] : undefined) ?? null
})
const nextLocked = computed(() => !!nextJourney.value && isJourneyPlusLocked(nextJourney.value.id))
const { isWaiting, openedByFinishing } = useAdventureLock()
// at the end of an adventure: which ones it has opened (three of them, fewer when there are no more)
const opened = computed(() => (journey.value ? openedByFinishing(journey.value.id).map((j) => j.title) : []))
function openNext() {
  const n = nextJourney.value
  if (!n) return
  if (isWaiting(n.id)) void router.push({ name: 'app-adventure', query: { locked: n.id } })
  else if (nextLocked.value) showUpsell('adventure')
  else void router.push({ name: 'app-adventure-map', params: { journeyId: n.id } })
}

onMounted(() => {
  const j = journey.value
  // an adventure that is not yet its turn cannot be reached by a link either (the games of "Meine Spiele" are free to play)
  if (j && !freePlay.value && isWaiting(j.id)) {
    void router.replace({ name: 'app-adventure', query: { locked: j.id } })
    return
  }
  // a stage behind Lamby Plus cannot be reached by a link either: back to the map, with the Plus sheet
  const at = j && stage.value ? j.stages.indexOf(stage.value) : -1
  if (j && at >= 0 && !freePlay.value && isStagePlusLocked(j.id, at)) {
    showUpsell('adventure')
    void router.replace({ name: 'app-adventure-map', params: { journeyId: j.id } })
    return
  }
  if (phase.value === 'painted') void buildPainted()
})

/** A few lights around the finished picture (the painted star burst). */
const glints = [
  { left: '-4%', top: '6%', s: 0.9, d: 0 },
  { left: '92%', top: '2%', s: 1.1, d: 180 },
  { left: '98%', top: '48%', s: 0.8, d: 360 },
  { left: '-6%', top: '58%', s: 1, d: 120 },
  { left: '10%', top: '94%', s: 0.85, d: 300 },
  { left: '84%', top: '92%', s: 1.05, d: 60 }
]
const glintStyle = (g: { left: string; top: string; s: number; d: number }) => ({ left: g.left, top: g.top, '--s': String(g.s), animationDelay: `${g.d}ms` })

function toTask() {
  phase.value = isQuizStage.value ? 'quiz' : 'task'
}

/** A game that was not even begun earns no star (the questions can still bring some). */
function skipTask() {
  if (freePlay.value) {
    miniKept.clear()
    phase.value = 'free'
    return
  }
  if (keptQuiz.value) {
    finishKeptQuiz(0)
    return
  }
  tryGame.value = 0
  phase.value = 'bridge'
}

/** "My game room": play the same game once more (fresh), or go back to the profile. */
function playAgainFree() {
  progress.reset()
  gameKey.value++
  started.value = false
  phase.value = 'task'
}

// what the child did in the game: the share of the task that was done gives the stars of the button that goes on (two thirds 2 stars, 30 % one star);
// below that the game can only be skipped, and skipping earns no star
const progress = useTaskProgress()
// Lamby in the corner is glad about the steps in between (only while he comes along)
watch(
  () => progress.parts.value,
  (now, before) => now > before && useLambi().cheer('part')
)
watch(phase, (p) => {
  if (p === 'task') progress.reset()
})
const partStars = computed(() => Math.min(2, partialStars(progress.parts.value, progress.goal.value)))
const hasPart = computed(() => partStars.value > 0 && !progress.finished.value)

/** The games have a restart sign: a new key mounts the game afresh (round, mistakes and what was done begin again). */
const gameKey = ref(0)
const GAME_FIELDS = ['puzzle', 'way', 'harvest', 'memory', 'sort', 'find', 'share', 'build', 'dots', 'fly', 'order', 'water', 'lights', 'verse', 'echo', 'channels', 'mirror', 'sow', 'herd', 'missing', 'wipe', 'chain', 'stack', 'trace', 'balance', 'constellation', 'slide', 'crank', 'hold', 'guess', 'cycle', 'cairn', 'ring', 'catch', 'relay', 'silver', 'birds', 'clues', 'rings', 'step', 'lower', 'pack', 'bake', 'hide', 'hush', 'word', 'dew', 'winnow', 'swit', 'cue', 'cave', 'sneak', 'words', 'diff', 'manna', 'cloud', 'weave', 'glow', 'beat', 'focus', 'cross', 'stew', 'overboard', 'shore', 'sacks', 'shade', 'days', 'statue', 'lamp', 'hours', 'ravens', 'caves', 'rain', 'whisper', 'glean', 'measure', 'elders', 'cradle', 'coat', 'cows', 'stone', 'search', 'baggage', 'gather', 'harp', 'shepherd', 'pebbles', 'sling', 'arrow', 'hem', 'quiet', 'throne', 'jars', 'dive', 'decor', 'honor', 'ride', 'post', 'peace', 'forge', 'crib', 'sign', 'road', 'net', 'boats', 'roof', 'bail', 'crowd', 'bundle', 'bread', 'row', 'turnBack', 'shout', 'dig', 'coin', 'meet', 'climb', 'halve', 'unwrap', 'prepare', 'lamps', 'help','arms', 'judges', 'signal', 'grapes', 'jugs', 'enough', 'quails', 'staffs', 'serpent', 'donkey', 'commission', 'fischzug', 'graze', 'errand', 'wander', 'table', 'shutters', 'synagogue', 'ten', 'children', 'plumb', 'seats', 'twelve', 'census', 'fire', 'tell', 'star', 'stepStones', 'commandment', 'gateWatch', 'sceptre', 'riders', 'scroll', 'shadowWalk', 'sunrise', 'hemTouch', 'bankPath', 'frogFlick', 'cupCarry', 'pledges', 'booths', 'wishCards', 'rafts', 'carving', 'pomegranates', 'stairs', 'treasury', 'lanterns', 'shootGrow', 'zionPaths', 'handMill', 'sealTurn', 'earthLoad', 'sheavesBow', 'winePress', 'nileCows', 'embrace2', 'meeting', 'witness', 'tongues', 'fill', 'hop', 'chariot', 'peek', 'donkeyLoad', 'gateTime', 'festMarch', 'straightStreet', 'refind', 'sailTrim', 'dye', 'tentShop', 'wallShadows', 'quietSpot', 'planks', 'brushwood', 'visitors', 'write', 'letters', 'praise', 'palms', 'gates', 'lookout', 'dance', 'ground', 'invite', 'breeze', 'herdCall', 'blessed', 'lightStand', 'nearView', 'avoid', 'riddle', 'gateLift', 'gestures', 'giveAway', 'pointing', 'runRoutes', 'cityMorning', 'sundial', 'tunnel', 'wallwork', 'moneyOut', 'feastTable', 'vesselMove', 'leverLift', 'rollShelf', 'decant', 'breadTower', 'flame', 'yieldGame', 'halt', 'inn', 'carryHome', 'homeward'] as const
const hasGame = computed(() => hasCountGame.value || GAME_FIELDS.some((f) => !!gameTask.value?.[f]))
/** The page of a game (before and while it is played): the head is short (back, one line, the title once), so that the game begins high up. */
const gameMode = computed(() => phase.value === 'task' && hasGame.value)
/** A game begins only when the child taps "play" (many games run on their own clock: the text and the hint are read first). */
const started = ref(false)
watch(phase, (p) => {
  if (p === 'task') started.value = false
})
// a game of "Minispiele" that was begun can be taken up again from the page "Spielen"
const miniKept = useFamilySave<{ journeyId: string; stageId: number }>('mini')
function keepMini() {
  if (freePlay.value && journey.value && stage.value) miniKept.save({ journeyId: journey.value.id, stageId: stage.value.id })
}
function startGame() {
  started.value = true
  keepMini()
}

// Some games say the task themselves in their first round ("Runde 1: Lege die Bilder …"). Then the hint of the page is not shown a second time
// (the same sentence twice, and the game begins lower than it has to). Only the text is compared, the game itself is not touched.
const taskCardEl = ref<HTMLElement | null>(null)
const hintDouble = ref(false)
let hintWatch: MutationObserver | null = null
const squash = (x: string) => x.replace(/s+/g, ' ').trim().toLowerCase()
function checkHintDouble() {
  const card = taskCardEl.value
  const hint = squash(stage.value?.task.hint ?? '')
  if (!card || hint.length < 12) return
  const found = Array.from(card.children).some((c) => !c.classList.contains('stage-h2') && !c.classList.contains('stage-hint') && squash(c.textContent ?? '').includes(hint))
  if (!found) return
  hintDouble.value = true
  hintWatch?.disconnect()
}
watch(
  [started, gameKey],
  async ([on]) => {
    hintWatch?.disconnect()
    hintDouble.value = false
    if (!on) return
    await nextTick()
    checkHintDouble()
    if (!hintDouble.value && taskCardEl.value && typeof MutationObserver !== 'undefined') {
      hintWatch = new MutationObserver(checkHintDouble)
      hintWatch.observe(taskCardEl.value, { subtree: true, childList: true, characterData: true })
    }
  },
  { flush: 'post' }
)
onBeforeUnmount(() => hintWatch?.disconnect())
function restartGame() {
  progress.reset()
  gameKey.value++
  started.value = true
  keepMini()
}

function partTask() {
  // never for a game that is finished: its stars are already the result
  if (progress.finished.value || partStars.value <= 0) return
  taskDone(partStars.value)
}

function taskDone(stars: number) {
  if (!journey.value || !stage.value) return
  if (freePlay.value) {
    noticeLambi('game')
    miniKept.clear()
    phase.value = 'free'
    return
  }
  if (keptQuiz.value) {
    finishKeptQuiz(stars)
    return
  }
  tryGame.value = stars
  adv.recordStars(journey.value.id, stage.value.id, stars)
  phase.value = 'bridge'
}

/**
 * "Repeat only the game": the answers of the questions that were given just before stay, the game is played once more, and then the
 * child lands on the result again (no second round of questions). The stars are counted from the new game and the old answers.
 */
const keptQuiz = ref<{ correct: number; total: number } | null>(null)
function retryGame() {
  if (isExam.value || isQuizStage.value) return
  // the painting task goes through the painting screen and back (the page is left), so it is repeated with its questions
  if (isPaint.value) {
    retry()
    return
  }
  keptQuiz.value = { correct: tryCorrect.value, total: tryCorrect.value + tryWrong.value }
  tryGame.value = null
  tryFinal.value = null
  quizStarted.value = false
  reached.value = steps.value.indexOf('task')
  phase.value = 'task'
}
function finishKeptQuiz(stars: number) {
  const j = journey.value
  const s = stage.value
  const q = keptQuiz.value
  if (!j || !s || !q) return
  keptQuiz.value = null
  tryGame.value = stars
  adv.recordStars(j.id, s.id, stars)
  adv.recordQuiz(j.id, s.id, q.correct)
  tryCorrect.value = q.correct
  tryWrong.value = q.total - q.correct
  const f = finalStars(stars, q.correct, q.total - q.correct)
  tryFinal.value = f
  adv.recordFinal(j.id, s.id, f)
  lastWasFirst.value = false
  adv.completeStage(j.id, s.id)
  phase.value = 'result'
}

/** "Repeat only the quiz": the game of this try keeps its stars, the questions start afresh. */
function retryQuiz() {
  if (isExam.value) return
  // a quiz stage is only questions: a new try is the same as repeating them
  if (isQuizStage.value) {
    retry()
    return
  }
  tryGame.value = gameStars.value
  tryFinal.value = null
  tryCorrect.value = 0
  tryWrong.value = 0
  attempt.value++
  quizStarted.value = false
  reached.value = steps.value.indexOf('quiz')
  phase.value = 'quiz'
}

/** Play the stage again for more stars: the game (or the questions) start afresh; the best result stays on the map. */
function retry() {
  keptQuiz.value = null
  tryGame.value = null
  tryFinal.value = null
  tryCorrect.value = 0
  tryWrong.value = 0
  attempt.value++
  quizStarted.value = false
  if (isExam.value) {
    phase.value = 'quiz'
    return
  }
  const first = isQuizStage.value ? 'quiz' : 'task'
  reached.value = steps.value.indexOf(first)
  phase.value = first
}

function startPaint() {
  const j = journey.value
  const s = stage.value
  if (!j || !s?.task.image) return
  void router.push({
    name: 'app-coloring',
    query: { source: prependBaseUrl(s.task.image), type: 'image', adv: `${j.id}:${s.id}` }
  })
}

const { play, stopAll } = useSfx()

// the mini game music plays only while the game itself is open (never while the story is read, and not in the questions, on the star
// page or in the result: the star page of a game stops it, see AdventureStars); the piece fits the game (calm, medium, lively)
useButtonSounds()
const music = useMusic()
const gameKind = computed(() => {
  const g = gameTask.value
  if (hasCountGame.value) return 'count'
  if (g?.puzzle) return 'puzzle'
  if (g?.way) return 'way'
  if (g?.harvest) return 'harvest'
  if (g?.memory) return 'memory'
  if (g?.sort) return 'sort'
  if (g?.find) return 'find'
  if (g?.share) return 'share'
  if (g?.build) return g.build.ordered ? 'stones' : 'build'
  if (g?.dots) return 'dots'
  if (g?.fly) return 'fly'
  if (g?.order) return 'order'
  if (g?.water) return 'water'
  if (g?.lights) return 'lights'
  if (g?.verse) return 'verse'
  if (g?.echo) return 'echo'
  if (g?.channels) return 'channels'
  if (g?.mirror) return 'mirror'
  if (g?.sow) return 'sow'
  if (g?.herd) return 'herd'
  if (g?.missing) return 'missing'
  if (g?.wipe) return 'wipe'
  if (g?.chain) return 'chain'
  if (g?.stack) return 'stack'
  if (g?.trace) return 'trace'
  if (g?.balance) return 'balance'
  if (g?.constellation) return 'constellation'
  if (g?.slide) return 'slide'
  if (g?.crank) return 'crank'
  if (g?.hold) return 'hold'
  if (g?.stew) return 'stew'
  if (g?.cross) return 'cross'
  if (g?.focus) return 'focus'
  if (g?.beat) return 'beat'
  if (g?.glow) return 'glow'
  if (g?.weave) return 'weave'
  if (g?.cloud) return 'cloud'
  if (g?.manna) return 'manna'
  if (g?.diff) return 'diff'
  if (g?.words) return 'words'
  if (g?.sneak) return 'sneak'
  if (g?.cave) return 'cave'
  if (g?.cue) return 'cue'
  if (g?.swit) return 'swit'
  if (g?.winnow) return 'winnow'
  if (g?.dew) return 'dew'
  if (g?.word) return 'word'
  if (g?.hush) return 'hush'
  if (g?.hide) return 'hide'
  if (g?.bake) return 'bake'
  if (g?.pack) return 'pack'
  if (g?.lower) return 'lower'
  if (g?.step) return 'step'
  if (g?.rings) return 'rings'
  if (g?.clues) return 'clues'
  if (g?.birds) return 'birds'
  if (g?.silver) return 'silver'
  if (g?.relay) return 'relay'
  if (g?.catch) return 'catch'
  if (g?.ring) return 'ring'
  if (g?.cairn) return 'cairn'
  if (g?.cycle) return 'cycle'
  if (g?.guess) return 'guess'
  if (g?.overboard) return 'overboard'
  if (g?.shore) return 'shore'
  if (g?.sacks) return 'sacks'
  if (g?.shade) return 'shade'
  if (g?.days) return 'days'
  if (g?.statue) return 'statue'
  if (g?.lamp) return 'lamp'
  if (g?.hours) return 'hours'
  if (g?.ravens) return 'ravens'
  if (g?.caves) return 'caves'
  if (g?.rain) return 'rain'
  if (g?.whisper) return 'whisper'
  if (g?.glean) return 'glean'
  if (g?.measure) return 'measure'
  if (g?.elders) return 'elders'
  if (g?.cradle) return 'cradle'
  if (g?.coat) return 'coat'
  if (g?.cows) return 'cows'
  if (g?.stone) return 'stone'
  if (g?.search) return 'search'
  if (g?.baggage) return 'baggage'
  if (g?.gather) return 'gather'
  if (g?.harp) return 'harp'
  if (g?.shepherd) return 'shepherd'
  if (g?.pebbles) return 'pebbles'
  if (g?.sling) return 'sling'
  if (g?.arrow) return 'arrow'
  if (g?.hem) return 'hem'
  if (g?.quiet) return 'quiet'
  if (g?.throne) return 'throne'
  if (g?.jars) return 'jars'
  if (g?.dive) return 'dive'
  if (g?.decor) return 'decor'
  if (g?.honor) return 'honor'
  if (g?.ride) return 'ride'
  if (g?.post) return 'post'
  if (g?.peace) return 'peace'
  if (g?.forge) return 'forge'
  if (g?.crib) return 'crib'
  if (g?.sign) return 'sign'
  if (g?.road) return 'road'
  if (g?.net) return 'net'
  if (g?.boats) return 'boats'
  if (g?.roof) return 'roof'
  if (g?.bail) return 'bail'
  if (g?.crowd) return 'crowd'
  if (g?.bundle) return 'bundle'
  if (g?.bread) return 'bread'
  if (g?.row) return 'row'
  if (g?.turnBack) return 'turnBack'
  if (g?.shout) return 'shout'
  if (g?.dig) return 'dig'
  if (g?.coin) return 'coin'
  if (g?.meet) return 'meet'
  if (g?.climb) return 'climb'
  if (g?.halve) return 'halve'
  if (g?.unwrap) return 'unwrap'
  if (g?.prepare) return 'prepare'
  if (g?.lamps) return 'lamps'
  if (g?.help) return 'help'
  if (g?.jugs) return 'jugs'
  if (g?.enough) return 'enough'
  if (g?.quails) return 'quails'
  if (g?.staffs) return 'staffs'
  if (g?.serpent) return 'serpent'
  if (g?.donkey) return 'donkey'
  if (g?.commission) return 'commission'
  if (g?.arms) return 'arms'
  if (g?.judges) return 'judges'
  if (g?.signal) return 'signal'
  if (g?.grapes) return 'grapes'
  if (g?.fischzug) return 'fischzug'
  if (g?.graze) return 'graze'
  if (g?.errand) return 'errand'
  if (g?.wander) return 'wander'
  if (g?.table) return 'table'
  if (g?.shutters) return 'shutters'
  if (g?.synagogue) return 'synagogue'
  if (g?.ten) return 'ten'
  if (g?.children) return 'children'
  if (g?.plumb) return 'plumb'
  if (g?.seats) return 'seats'
  if (g?.twelve) return 'twelve'
  if (g?.census) return 'census'
  if (g?.fire) return 'fire'
  if (g?.tell) return 'tell'
  if (g?.star) return 'star'
  if (g?.stepStones) return 'stepStones'
  if (g?.commandment) return 'commandment'
  if (g?.gateWatch) return 'gateWatch'
  if (g?.sceptre) return 'sceptre'
  if (g?.riders) return 'riders'
  if (g?.scroll) return 'scroll'
  if (g?.shadowWalk) return 'shadowWalk'
  if (g?.sunrise) return 'sunrise'
  if (g?.hemTouch) return 'hemTouch'
  if (g?.bankPath) return 'bankPath'
  if (g?.frogFlick) return 'frogFlick'
  if (g?.cupCarry) return 'cupCarry'
  if (g?.pledges) return 'pledges'
  if (g?.booths) return 'booths'
  if (g?.wishCards) return 'wishCards'
  if (g?.rafts) return 'rafts'
  if (g?.carving) return 'carving'
  if (g?.pomegranates) return 'pomegranates'
  if (g?.stairs) return 'stairs'
  if (g?.treasury) return 'treasury'
  if (g?.lanterns) return 'lanterns'
  if (g?.shootGrow) return 'shootGrow'
  if (g?.zionPaths) return 'zionPaths'
  if (g?.handMill) return 'handMill'
  if (g?.sealTurn) return 'sealTurn'
  if (g?.earthLoad) return 'earthLoad'
  if (g?.sheavesBow) return 'sheavesBow'
  if (g?.winePress) return 'winePress'
  if (g?.nileCows) return 'nileCows'
  if (g?.embrace2) return 'embrace2'
  if (g?.meeting) return 'meeting'
  if (g?.witness) return 'witness'
  if (g?.tongues) return 'tongues'
  if (g?.fill) return 'fill'
  if (g?.hop) return 'hop'
  if (g?.chariot) return 'chariot'
  if (g?.peek) return 'peek'
  if (g?.donkeyLoad) return 'donkeyLoad'
  if (g?.gateTime) return 'gateTime'
  if (g?.festMarch) return 'festMarch'
  if (g?.straightStreet) return 'straightStreet'
  if (g?.refind) return 'refind'
  if (g?.sailTrim) return 'sailTrim'
  if (g?.dye) return 'dye'
  if (g?.tentShop) return 'tentShop'
  if (g?.wallShadows) return 'wallShadows'
  if (g?.quietSpot) return 'quietSpot'
  if (g?.planks) return 'planks'
  if (g?.brushwood) return 'brushwood'
  if (g?.visitors) return 'visitors'
  if (g?.write) return 'write'
  if (g?.letters) return 'letters'
  if (g?.praise) return 'praise'
  if (g?.palms) return 'palms'
  if (g?.gates) return 'gates'
  if (g?.lookout) return 'lookout'
  if (g?.dance) return 'dance'
  if (g?.ground) return 'ground'
  if (g?.invite) return 'invite'
  if (g?.breeze) return 'breeze'
  if (g?.herdCall) return 'herdCall'
  if (g?.blessed) return 'blessed'
  if (g?.lightStand) return 'lightStand'
  if (g?.nearView) return 'nearView'
  if (g?.avoid) return 'avoid'
  if (g?.riddle) return 'riddle'
  if (g?.gateLift) return 'gateLift'
  if (g?.gestures) return 'gestures'
  if (g?.giveAway) return 'giveAway'
  if (g?.pointing) return 'pointing'
  if (g?.runRoutes) return 'runRoutes'
  if (g?.cityMorning) return 'cityMorning'
  if (g?.sundial) return 'sundial'
  if (g?.tunnel) return 'tunnel'
  if (g?.wallwork) return 'wallwork'
  if (g?.moneyOut) return 'moneyOut'
  if (g?.feastTable) return 'feastTable'
  if (g?.vesselMove) return 'vesselMove'
  if (g?.leverLift) return 'leverLift'
  if (g?.rollShelf) return 'rollShelf'
  if (g?.decant) return 'decant'
  if (g?.breadTower) return 'breadTower'
  if (g?.flame) return 'flame'
  if (g?.yieldGame) return 'yieldGame'
  if (g?.halt) return 'halt'
  if (g?.inn) return 'inn'
  if (g?.carryHome) return 'carryHome'
  if (g?.homeward) return 'homeward'
  return undefined
})
watch(
  () => phase.value === 'task' && !isPaint.value && !!gameKind.value,
  (on) => (on ? music.playGame(gameKind.value, journey.value?.music, stage.value?.music) : music.stop('game')),
  { immediate: true }
)
onBeforeUnmount(() => music.stop('game'))

function quizDone(correct: number) {
  const j = journey.value
  if (!j) return
  if (isExam.value) {
    adv.recordExam(j.id, correct, j.exam.length)
    // the cup is celebrated when the exam result appears: bronze quietly, silver a little more, gold with fireworks (without a cup a gentle chime)
    if (medal.value) celebrateCup(medal.value)
    else window.setTimeout(() => play('result'), 300)
  } else if (stage.value) {
    adv.recordQuiz(j.id, stage.value.id, correct)
    const total = stage.value.questions.length
    tryCorrect.value = correct
    tryWrong.value = total - correct
    if (isQuizStage.value) {
      const q = quizStars(correct, total)
      tryFinal.value = q
      adv.recordStars(j.id, stage.value.id, q)
      adv.recordFinal(j.id, stage.value.id, q)
    } else {
      // every wrong answer takes one star of the game away
      const f = finalStars(gameStars.value, correct, total - correct)
      tryFinal.value = f
      adv.recordFinal(j.id, stage.value.id, f)
    }
    lastWasFirst.value = !adv.stageOf(j.id, stage.value.id)?.done
    adv.completeStage(j.id, stage.value.id)
  }
  phase.value = 'result'
}

const { celebrate: celebrateCup } = useCelebration()
const exam = computed(() => (journey.value ? adv.progressOf(journey.value.id)?.exam : undefined))
const total = computed(() => (journey.value ? pointsOf(adv.progressOf(journey.value.id)) : 0))
const max = computed(() => (journey.value ? maxPoints(journey.value) : 0))
const medal = computed(() => medalFor(total.value, max.value))
const cup = computed(() => (medal.value ? ui(`pokal-${medal.value === 'silver' ? 'silber' : medal.value}`) : ''))

const isLastStage = computed(() => !!journey.value && !!stage.value && stage.value.id === journey.value.stages.length)

/** The end of the adventure: the overview with the stars of all stages, the card, the cup and the picture to color (the child stays there as long as it likes). */
function toFinale() {
  const j = journey.value
  if (!j) return
  leaving.value = true
  stopAll()
  void router.replace({ name: 'app-adventure-stats', params: { journeyId: j.id }, query: { finale: '1' } })
}
</script>

<template lang="pug">
  div(v-if="journey && (stage || isExam)" class="stage")
    header(class="stage-head" :class="{ 'stage-head--game': gameMode }")
      AppHeader(v-if="!gameMode")
      div(class="stage-head-body")
        div(class="stage-top")
          button(type="button" class="stage-back lk-btn lk-btn--outline lk-btn--small" :aria-label="backLabel" @click="onBack")
            ZIconography(name="chevron-left" :size="20")
            span {{ backLabel }}
          SoundPanel
        p(class="stage-kind") {{ isExam ? t('app.adventure.exam') : t('app.adventure.stageOf', { n: stage?.id ?? 0, total: journey.stages.length }) }}{{ gameMode && stage ? ' · ' + stage.ref : '' }}
        h1(class="stage-title") {{ isExam ? t('app.adventure.examTitle', { title: journey.title }) : stage?.title }}
        p(v-if="stage && !gameMode" class="stage-ref") {{ stage.ref }}
        ol(v-if="stage && !freePlay && !gameMode" class="stage-steps")
          li(v-for="(s, k) in steps" :key="s" :class="stepState(s)")
            span(class="step-dot")
              ZIconography(v-if="stepState(s) === 'done'" name="check" :size="22")
              template(v-else) {{ k + 1 }}
            span(class="step-label") {{ stepLabel(s) }}
        //- while a game is played the big picture steps aside: the game gets the screen
        img(v-if="heroSrc && !freePlay && !gameMode" :src="heroSrc" alt="" class="stage-pic" draggable="false")

    main(class="stage-body" :class="{ 'stage-body--game': gameMode }")
      //- 1. the text
      section(v-if="phase === 'text' && stage" class="stage-card")
        ReadAloud(:key="stage.id" :text="stage.text" :audio="stage.audio")
        p(v-for="(p, i) in stage.text" :key="i" class="stage-text" :class="{ first: i === 0 }") {{ p }}
        //- an optional second picture after the story (AdventureStage.imageEnd)
        img(v-if="stage.imageEnd" :src="img(stage.imageEnd)" alt="" class="stage-pic stage-pic--end" data-test="stage-image-end" draggable="false")
        div(class="stage-actions stage-actions--pinned")
          div(class="stage-pin" data-test="pinned-next")
            AdvButton(tone="gold" @click="fromText") {{ backFrom ? t('app.adventure.next') : isQuizStage ? t('app.adventure.toQuestions') : t('app.adventure.toTask') }}

      //- 2. the task
      section(v-else-if="phase === 'task' && stage" ref="taskCardEl" class="stage-card" :class="{ 'stage-card--game': hasGame }")
        h2(v-show="!hintDouble" class="stage-h2") {{ t('app.adventure.task') }}
        p(v-show="!hintDouble" class="stage-hint" :class="{ 'stage-hint--run': hasGame && started }") {{ stage.task.hint }}
        ul(v-if="paintJobs.length" class="stage-jobs" :aria-label="t('app.adventure.paintJobsTitle')")
          li(v-for="(j, i) in paintJobs" :key="i" class="stage-job") {{ j.hint }}
        div(v-if="hasGame && !started" class="stage-ready")
          button(type="button" class="stage-play-big" :aria-label="t('app.adventure.playGame')" @click="startGame")
            svg(viewBox="0 0 24 24" width="56" height="56" fill="currentColor" aria-hidden="true")
              path(d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z")
          p(class="stage-ready-text") {{ t('app.adventure.readyHint') }}
        AdventureCount(:key="gameKey" v-else-if="hasCountGame" :count="countN" :image="taskImage" :image-off="taskImageOff" :background="taskBackground" :groups="gameTask?.groups" :question="gameTask?.question" @done="taskDone")
        GamePuzzle(:key="gameKey" v-else-if="gameTask?.puzzle" :game="gameTask.puzzle" @done="taskDone")
        GameWay(:key="gameKey" v-else-if="gameTask?.way" :game="gameTask.way" @done="taskDone")
        GameHarvest(:key="gameKey" v-else-if="gameTask?.harvest" :game="gameTask.harvest" @done="taskDone")
        GameMemory(:key="gameKey" v-else-if="gameTask?.memory" :game="gameTask.memory" @done="taskDone")
        GameSort(:key="gameKey" v-else-if="gameTask?.sort" :game="gameTask.sort" @done="taskDone")
        GameFind(:key="gameKey" v-else-if="gameTask?.find" :game="gameTask.find" @done="taskDone")
        GameShare(:key="gameKey" v-else-if="gameTask?.share" :game="gameTask.share" @done="taskDone")
        GameStones(:key="gameKey" v-else-if="gameTask?.build?.ordered" :game="gameTask.build" @done="taskDone")
        GameBuild(:key="gameKey" v-else-if="gameTask?.build" :game="gameTask.build" @done="taskDone")
        GameDots(:key="gameKey" v-else-if="gameTask?.dots" :game="gameTask.dots" @done="taskDone")
        GameFly(:key="gameKey" v-else-if="gameTask?.fly" :game="gameTask.fly" @done="taskDone")
        GameOrder(:key="gameKey" v-else-if="gameTask?.order" :game="gameTask.order" @done="taskDone")
        GameWater(:key="gameKey" v-else-if="gameTask?.water" :game="gameTask.water" @done="taskDone")
        GameLights(:key="gameKey" v-else-if="gameTask?.lights" :game="gameTask.lights" @done="taskDone")
        GameVerse(:key="gameKey" v-else-if="gameTask?.verse" :game="gameTask.verse" @done="taskDone")
        GameEcho(:key="gameKey" v-else-if="gameTask?.echo" :game="gameTask.echo" @done="taskDone")
        GameChannels(:key="gameKey" v-else-if="gameTask?.channels" :game="gameTask.channels" @done="taskDone")
        GameMirror(:key="gameKey" v-else-if="gameTask?.mirror" :game="gameTask.mirror" @done="taskDone")
        GameSow(:key="gameKey" v-else-if="gameTask?.sow" :game="gameTask.sow" @done="taskDone")
        GameHerd(:key="gameKey" v-else-if="gameTask?.herd" :game="gameTask.herd" @done="taskDone")
        GameMissing(:key="gameKey" v-else-if="gameTask?.missing" :game="gameTask.missing" @done="taskDone")
        GameWipe(:key="gameKey" v-else-if="gameTask?.wipe" :game="gameTask.wipe" @done="taskDone")
        GameChain(:key="gameKey" v-else-if="gameTask?.chain" :game="gameTask.chain" @done="taskDone")
        GameStack(:key="gameKey" v-else-if="gameTask?.stack" :game="gameTask.stack" @done="taskDone")
        GameTrace(:key="gameKey" v-else-if="gameTask?.trace" :game="gameTask.trace" @done="taskDone")
        GameBalance(:key="gameKey" v-else-if="gameTask?.balance" :game="gameTask.balance" @done="taskDone")
        GameConstellation(:key="gameKey" v-else-if="gameTask?.constellation" :game="gameTask.constellation" @done="taskDone")
        GameSlide(:key="gameKey" v-else-if="gameTask?.slide" :game="gameTask.slide" @done="taskDone")
        GameCrank(:key="gameKey" v-else-if="gameTask?.crank" :game="gameTask.crank" @done="taskDone")
        GameHold(:key="gameKey" v-else-if="gameTask?.hold" :game="gameTask.hold" @done="taskDone")
        GameStew(:key="gameKey" v-else-if="gameTask?.stew" :game="gameTask.stew" @done="taskDone")
        GameCross(:key="gameKey" v-else-if="gameTask?.cross" :game="gameTask.cross" @done="taskDone")
        GameFocus(:key="gameKey" v-else-if="gameTask?.focus" :game="gameTask.focus" @done="taskDone")
        GameBeat(:key="gameKey" v-else-if="gameTask?.beat" :game="gameTask.beat" @done="taskDone")
        GameGlow(:key="gameKey" v-else-if="gameTask?.glow" :game="gameTask.glow" @done="taskDone")
        GameWeave(:key="gameKey" v-else-if="gameTask?.weave" :game="gameTask.weave" @done="taskDone")
        GameCloud(:key="gameKey" v-else-if="gameTask?.cloud" :game="gameTask.cloud" @done="taskDone")
        GameManna(:key="gameKey" v-else-if="gameTask?.manna" :game="gameTask.manna" @done="taskDone")
        GameDiff(:key="gameKey" v-else-if="gameTask?.diff" :game="gameTask.diff" @done="taskDone")
        GameWords(:key="gameKey" v-else-if="gameTask?.words" :game="gameTask.words" @done="taskDone")
        GameSneak(:key="gameKey" v-else-if="gameTask?.sneak" :game="gameTask.sneak" @done="taskDone")
        GameCave(:key="gameKey" v-else-if="gameTask?.cave" :game="gameTask.cave" @done="taskDone")
        GameCue(:key="gameKey" v-else-if="gameTask?.cue" :game="gameTask.cue" @done="taskDone")
        GameSwitch(:key="gameKey" v-else-if="gameTask?.swit" :game="gameTask.swit" @done="taskDone")
        GameWinnow(:key="gameKey" v-else-if="gameTask?.winnow" :game="gameTask.winnow" @done="taskDone")
        GameDew(:key="gameKey" v-else-if="gameTask?.dew" :game="gameTask.dew" @done="taskDone")
        GameWord(:key="gameKey" v-else-if="gameTask?.word" :game="gameTask.word" @done="taskDone")
        GameHush(:key="gameKey" v-else-if="gameTask?.hush" :game="gameTask.hush" @done="taskDone")
        GameHide(:key="gameKey" v-else-if="gameTask?.hide" :game="gameTask.hide" @done="taskDone")
        GameBake(:key="gameKey" v-else-if="gameTask?.bake" :game="gameTask.bake" @done="taskDone")
        GamePack(:key="gameKey" v-else-if="gameTask?.pack" :game="gameTask.pack" @done="taskDone")
        GameLower(:key="gameKey" v-else-if="gameTask?.lower" :game="gameTask.lower" @done="taskDone")
        GameStep(:key="gameKey" v-else-if="gameTask?.step" :game="gameTask.step" @done="taskDone")
        GameRings(:key="gameKey" v-else-if="gameTask?.rings" :game="gameTask.rings" @done="taskDone")
        GameClues(:key="gameKey" v-else-if="gameTask?.clues" :game="gameTask.clues" @done="taskDone")
        GameBirds(:key="gameKey" v-else-if="gameTask?.birds" :game="gameTask.birds" @done="taskDone")
        GameSilver(:key="gameKey" v-else-if="gameTask?.silver" :game="gameTask.silver" @done="taskDone")
        GameRelay(:key="gameKey" v-else-if="gameTask?.relay" :game="gameTask.relay" @done="taskDone")
        GameCatch(:key="gameKey" v-else-if="gameTask?.catch" :game="gameTask.catch" @done="taskDone")
        GameRing(:key="gameKey" v-else-if="gameTask?.ring" :game="gameTask.ring" @done="taskDone")
        GameCairn(:key="gameKey" v-else-if="gameTask?.cairn" :game="gameTask.cairn" @done="taskDone")
        GameCycle(:key="gameKey" v-else-if="gameTask?.cycle" :game="gameTask.cycle" @done="taskDone")
        GameGuess(:key="gameKey" v-else-if="gameTask?.guess" :game="gameTask.guess" @done="taskDone")
        GameOverboard(:key="gameKey" v-else-if="gameTask?.overboard" :game="gameTask.overboard" @done="taskDone")
        GameShore(:key="gameKey" v-else-if="gameTask?.shore" :game="gameTask.shore" @done="taskDone")
        GameSacks(:key="gameKey" v-else-if="gameTask?.sacks" :game="gameTask.sacks" @done="taskDone")
        GameShade(:key="gameKey" v-else-if="gameTask?.shade" :game="gameTask.shade" @done="taskDone")
        GameDays(:key="gameKey" v-else-if="gameTask?.days" :game="gameTask.days" @done="taskDone")
        GameStatue(:key="gameKey" v-else-if="gameTask?.statue" :game="gameTask.statue" @done="taskDone")
        GameLamp(:key="gameKey" v-else-if="gameTask?.lamp" :game="gameTask.lamp" @done="taskDone")
        GameHours(:key="gameKey" v-else-if="gameTask?.hours" :game="gameTask.hours" @done="taskDone")
        GameRavens(:key="gameKey" v-else-if="gameTask?.ravens" :game="gameTask.ravens" @done="taskDone")
        GameCaves(:key="gameKey" v-else-if="gameTask?.caves" :game="gameTask.caves" @done="taskDone")
        GameRain(:key="gameKey" v-else-if="gameTask?.rain" :game="gameTask.rain" @done="taskDone")
        GameWhisper(:key="gameKey" v-else-if="gameTask?.whisper" :game="gameTask.whisper" @done="taskDone")
        GameGlean(:key="gameKey" v-else-if="gameTask?.glean" :game="gameTask.glean" @done="taskDone")
        GameMeasure(:key="gameKey" v-else-if="gameTask?.measure" :game="gameTask.measure" @done="taskDone")
        GameElders(:key="gameKey" v-else-if="gameTask?.elders" :game="gameTask.elders" @done="taskDone")
        GameCradle(:key="gameKey" v-else-if="gameTask?.cradle" :game="gameTask.cradle" @done="taskDone")
        GameCoat(:key="gameKey" v-else-if="gameTask?.coat" :game="gameTask.coat" @done="taskDone")
        GameCows(:key="gameKey" v-else-if="gameTask?.cows" :game="gameTask.cows" @done="taskDone")
        GameStone(:key="gameKey" v-else-if="gameTask?.stone" :game="gameTask.stone" @done="taskDone")
        GameSearch(:key="gameKey" v-else-if="gameTask?.search" :game="gameTask.search" @done="taskDone")
        GameBaggage(:key="gameKey" v-else-if="gameTask?.baggage" :game="gameTask.baggage" @done="taskDone")
        GameGather(:key="gameKey" v-else-if="gameTask?.gather" :game="gameTask.gather" @done="taskDone")
        GameHarp(:key="gameKey" v-else-if="gameTask?.harp" :game="gameTask.harp" @done="taskDone")
        GameShepherd(:key="gameKey" v-else-if="gameTask?.shepherd" :game="gameTask.shepherd" @done="taskDone")
        GamePebbles(:key="gameKey" v-else-if="gameTask?.pebbles" :game="gameTask.pebbles" @done="taskDone")
        GameSling(:key="gameKey" v-else-if="gameTask?.sling" :game="gameTask.sling" @done="taskDone")
        GameArrow(:key="gameKey" v-else-if="gameTask?.arrow" :game="gameTask.arrow" @done="taskDone")
        GameHem(:key="gameKey" v-else-if="gameTask?.hem" :game="gameTask.hem" @done="taskDone")
        GameQuiet(:key="gameKey" v-else-if="gameTask?.quiet" :game="gameTask.quiet" @done="taskDone")
        GameThrone(:key="gameKey" v-else-if="gameTask?.throne" :game="gameTask.throne" @done="taskDone")
        GameJars(:key="gameKey" v-else-if="gameTask?.jars" :game="gameTask.jars" @done="taskDone")
        GameDive(:key="gameKey" v-else-if="gameTask?.dive" :game="gameTask.dive" @done="taskDone")
        GameDecor(:key="gameKey" v-else-if="gameTask?.decor" :game="gameTask.decor" @done="taskDone")
        GameHonor(:key="gameKey" v-else-if="gameTask?.honor" :game="gameTask.honor" @done="taskDone")
        GameRide(:key="gameKey" v-else-if="gameTask?.ride" :game="gameTask.ride" @done="taskDone")
        GamePost(:key="gameKey" v-else-if="gameTask?.post" :game="gameTask.post" @done="taskDone")
        GamePeace(:key="gameKey" v-else-if="gameTask?.peace" :game="gameTask.peace" @done="taskDone")
        GameForge(:key="gameKey" v-else-if="gameTask?.forge" :game="gameTask.forge" @done="taskDone")
        GameCrib(:key="gameKey" v-else-if="gameTask?.crib" :game="gameTask.crib" @done="taskDone")
        GameSign(:key="gameKey" v-else-if="gameTask?.sign" :game="gameTask.sign" @done="taskDone")
        GameRoad(:key="gameKey" v-else-if="gameTask?.road" :game="gameTask.road" @done="taskDone")
        GameNet(:key="gameKey" v-else-if="gameTask?.net" :game="gameTask.net" @done="taskDone")
        GameBoats(:key="gameKey" v-else-if="gameTask?.boats" :game="gameTask.boats" @done="taskDone")
        GameRoof(:key="gameKey" v-else-if="gameTask?.roof" :game="gameTask.roof" @done="taskDone")
        GameBail(:key="gameKey" v-else-if="gameTask?.bail" :game="gameTask.bail" @done="taskDone")
        GameCrowd(:key="gameKey" v-else-if="gameTask?.crowd" :game="gameTask.crowd" @done="taskDone")
        GameBundle(:key="gameKey" v-else-if="gameTask?.bundle" :game="gameTask.bundle" @done="taskDone")
        GameBread(:key="gameKey" v-else-if="gameTask?.bread" :game="gameTask.bread" @done="taskDone")
        GameRow(:key="gameKey" v-else-if="gameTask?.row" :game="gameTask.row" @done="taskDone")
        GameTurnBack(:key="gameKey" v-else-if="gameTask?.turnBack" :game="gameTask.turnBack" @done="taskDone")
        GameShout(:key="gameKey" v-else-if="gameTask?.shout" :game="gameTask.shout" @done="taskDone")
        GameDig(:key="gameKey" v-else-if="gameTask?.dig" :game="gameTask.dig" @done="taskDone")
        GameCoin(:key="gameKey" v-else-if="gameTask?.coin" :game="gameTask.coin" @done="taskDone")
        GameMeet(:key="gameKey" v-else-if="gameTask?.meet" :game="gameTask.meet" @done="taskDone")
        GameClimb(:key="gameKey" v-else-if="gameTask?.climb" :game="gameTask.climb" @done="taskDone")
        GameHalve(:key="gameKey" v-else-if="gameTask?.halve" :game="gameTask.halve" @done="taskDone")
        GameUnwrap(:key="gameKey" v-else-if="gameTask?.unwrap" :game="gameTask.unwrap" @done="taskDone")
        GamePrepare(:key="gameKey" v-else-if="gameTask?.prepare" :game="gameTask.prepare" @done="taskDone")
        GameLamps(:key="gameKey" v-else-if="gameTask?.lamps" :game="gameTask.lamps" @done="taskDone")
        GameHelp(:key="gameKey" v-else-if="gameTask?.help" :game="gameTask.help" @done="taskDone")
        GameJugs(:key="gameKey" v-else-if="gameTask?.jugs" :game="gameTask.jugs" @done="taskDone")
        GameEnough(:key="gameKey" v-else-if="gameTask?.enough" :game="gameTask.enough" @done="taskDone")
        GameQuails(:key="gameKey" v-else-if="gameTask?.quails" :game="gameTask.quails" @done="taskDone")
        GameStaffs(:key="gameKey" v-else-if="gameTask?.staffs" :game="gameTask.staffs" @done="taskDone")
        GameSerpent(:key="gameKey" v-else-if="gameTask?.serpent" :game="gameTask.serpent" @done="taskDone")
        GameDonkey(:key="gameKey" v-else-if="gameTask?.donkey" :game="gameTask.donkey" @done="taskDone")
        GameCommission(:key="gameKey" v-else-if="gameTask?.commission" :game="gameTask.commission" @done="taskDone")
        GameArms(:key="gameKey" v-else-if="gameTask?.arms" :game="gameTask.arms" @done="taskDone")
        GameJudges(:key="gameKey" v-else-if="gameTask?.judges" :game="gameTask.judges" @done="taskDone")
        GameSignal(:key="gameKey" v-else-if="gameTask?.signal" :game="gameTask.signal" @done="taskDone")
        GameGrapes(:key="gameKey" v-else-if="gameTask?.grapes" :game="gameTask.grapes" @done="taskDone")
        GameFischzug(:key="gameKey" v-else-if="gameTask?.fischzug" :game="gameTask.fischzug" @done="taskDone")
        GameGraze(:key="gameKey" v-else-if="gameTask?.graze" :game="gameTask.graze" @done="taskDone")
        GameBotengang(:key="gameKey" v-else-if="gameTask?.errand" :game="gameTask.errand" @done="taskDone")
        GameWanderweg(:key="gameKey" v-else-if="gameTask?.wander" :game="gameTask.wander" @done="taskDone")
        GameTischdecken(:key="gameKey" v-else-if="gameTask?.table" :game="gameTask.table" @done="taskDone")
        GameFensterlaeden(:key="gameKey" v-else-if="gameTask?.shutters" :game="gameTask.shutters" @done="taskDone")
        GameSynagoge(:key="gameKey" v-else-if="gameTask?.synagogue" :game="gameTask.synagogue" @done="taskDone")
        GameZehn(:key="gameKey" v-else-if="gameTask?.ten" :game="gameTask.ten" @done="taskDone")
        GameKinder(:key="gameKey" v-else-if="gameTask?.children" :game="gameTask.children" @done="taskDone")
        GameLot(:key="gameKey" v-else-if="gameTask?.plumb" :game="gameTask.plumb" @done="taskDone")
        GameSitzplaetze(:key="gameKey" v-else-if="gameTask?.seats" :game="gameTask.seats" @done="taskDone")
        GameZwoelf(:key="gameKey" v-else-if="gameTask?.twelve" :game="gameTask.twelve" @done="taskDone")
        GameZaehlung(:key="gameKey" v-else-if="gameTask?.census" :game="gameTask.census" @done="taskDone")
        GameHirtenfeuer(:key="gameKey" v-else-if="gameTask?.fire" :game="gameTask.fire" @done="taskDone")
        GameWeitersagen(:key="gameKey" v-else-if="gameTask?.tell" :game="gameTask.tell" @done="taskDone")
        GameStern(:key="gameKey" v-else-if="gameTask?.star" :game="gameTask.star" @done="taskDone")
        GameBachsteine(:key="gameKey" v-else-if="gameTask?.stepStones" :game="gameTask.stepStones" @done="taskDone")
        GameGebote(:key="gameKey" v-else-if="gameTask?.commandment" :game="gameTask.commandment" @done="taskDone")
        GameTor(:key="gameKey" v-else-if="gameTask?.gateWatch" :game="gameTask.gateWatch" @done="taskDone")
        GameZepter(:key="gameKey" v-else-if="gameTask?.sceptre" :game="gameTask.sceptre" @done="taskDone")
        GameBoten(:key="gameKey" v-else-if="gameTask?.riders" :game="gameTask.riders" @done="taskDone")
        GameSchriftrolle(:key="gameKey" v-else-if="gameTask?.scroll" :game="gameTask.scroll" @done="taskDone")
        GameSchattenweg(:key="gameKey" v-else-if="gameTask?.shadowWalk" :game="gameTask.shadowWalk" @done="taskDone")
        GameSonnenaufgang(:key="gameKey" v-else-if="gameTask?.sunrise" :game="gameTask.sunrise" @done="taskDone")
        GameSaum(:key="gameKey" v-else-if="gameTask?.hemTouch" :game="gameTask.hemTouch" @done="taskDone")
        GameUfer(:key="gameKey" v-else-if="gameTask?.bankPath" :game="gameTask.bankPath" @done="taskDone")
        GameFroesche(:key="gameKey" v-else-if="gameTask?.frogFlick" :game="gameTask.frogFlick" @done="taskDone")
        GameBecher(:key="gameKey" v-else-if="gameTask?.cupCarry" :game="gameTask.cupCarry" @done="taskDone")
        GamePfand(:key="gameKey" v-else-if="gameTask?.pledges" :game="gameTask.pledges" @done="taskDone")
        GameLaubhuetten(:key="gameKey" v-else-if="gameTask?.booths" :game="gameTask.booths" @done="taskDone")
        GameWunschkarten(:key="gameKey" v-else-if="gameTask?.wishCards" :game="gameTask.wishCards" @done="taskDone")
        GameFloesse(:key="gameKey" v-else-if="gameTask?.rafts" :game="gameTask.rafts" @done="taskDone")
        GameSchnitzen(:key="gameKey" v-else-if="gameTask?.carving" :game="gameTask.carving" @done="taskDone")
        GameGranatapfel(:key="gameKey" v-else-if="gameTask?.pomegranates" :game="gameTask.pomegranates" @done="taskDone")
        GameStufen(:key="gameKey" v-else-if="gameTask?.stairs" :game="gameTask.stairs" @done="taskDone")
        GameSchatzkammer(:key="gameKey" v-else-if="gameTask?.treasury" :game="gameTask.treasury" @done="taskDone")
        GameLaternen(:key="gameKey" v-else-if="gameTask?.lanterns" :game="gameTask.lanterns" @done="taskDone")
        GameSpross(:key="gameKey" v-else-if="gameTask?.shootGrow" :game="gameTask.shootGrow" @done="taskDone")
        GameZionwege(:key="gameKey" v-else-if="gameTask?.zionPaths" :game="gameTask.zionPaths" @done="taskDone")
        GameHandmuehle(:key="gameKey" v-else-if="gameTask?.handMill" :game="gameTask.handMill" @done="taskDone")
        GameSiegel(:key="gameKey" v-else-if="gameTask?.sealTurn" :game="gameTask.sealTurn" @done="taskDone")
        GameNaamanerde(:key="gameKey" v-else-if="gameTask?.earthLoad" :game="gameTask.earthLoad" @done="taskDone")
        GameGarben(:key="gameKey" v-else-if="gameTask?.sheavesBow" :game="gameTask.sheavesBow" @done="taskDone")
        GameKeltern(:key="gameKey" v-else-if="gameTask?.winePress" :game="gameTask.winePress" @done="taskDone")
        GameKuehenil(:key="gameKey" v-else-if="gameTask?.nileCows" :game="gameTask.nileCows" @done="taskDone")
        GameUmarmen(:key="gameKey" v-else-if="gameTask?.embrace2" :game="gameTask.embrace2" @done="taskDone")
        GameBegegnung(:key="gameKey" v-else-if="gameTask?.meeting" :game="gameTask.meeting" @done="taskDone")
        GameZeugen(:key="gameKey" v-else-if="gameTask?.witness" :game="gameTask.witness" @done="taskDone")
        GameSprachen(:key="gameKey" v-else-if="gameTask?.tongues" :game="gameTask.tongues" @done="taskDone")
        GameKoerbe(:key="gameKey" v-else-if="gameTask?.fill" :game="gameTask.fill" @done="taskDone")
        GameHuepfen(:key="gameKey" v-else-if="gameTask?.hop" :game="gameTask.hop" @done="taskDone")
        GameWagen(:key="gameKey" v-else-if="gameTask?.chariot" :game="gameTask.chariot" @done="taskDone")
        GameSpaehen(:key="gameKey" v-else-if="gameTask?.peek" :game="gameTask.peek" @done="taskDone")
        GameEselLaden(:key="gameKey" v-else-if="gameTask?.donkeyLoad" :game="gameTask.donkeyLoad" @done="taskDone")
        GameHebrontor(:key="gameKey" v-else-if="gameTask?.gateTime" :game="gameTask.gateTime" @done="taskDone")
        GameFestzug(:key="gameKey" v-else-if="gameTask?.festMarch" :game="gameTask.festMarch" @done="taskDone")
        GameGerade(:key="gameKey" v-else-if="gameTask?.straightStreet" :game="gameTask.straightStreet" @done="taskDone")
        GameWiederfinden(:key="gameKey" v-else-if="gameTask?.refind" :game="gameTask.refind" @done="taskDone")
        GameSegel(:key="gameKey" v-else-if="gameTask?.sailTrim" :game="gameTask.sailTrim" @done="taskDone")
        GamePurpur(:key="gameKey" v-else-if="gameTask?.dye" :game="gameTask.dye" @done="taskDone")
        GameWerkstatt(:key="gameKey" v-else-if="gameTask?.tentShop" :game="gameTask.tentShop" @done="taskDone")
        GameWandschatten(:key="gameKey" v-else-if="gameTask?.wallShadows" :game="gameTask.wallShadows" @done="taskDone")
        GameBeiseite(:key="gameKey" v-else-if="gameTask?.quietSpot" :game="gameTask.quietSpot" @done="taskDone")
        GameBretter(:key="gameKey" v-else-if="gameTask?.planks" :game="gameTask.planks" @done="taskDone")
        GameReisig(:key="gameKey" v-else-if="gameTask?.brushwood" :game="gameTask.brushwood" @done="taskDone")
        GameBesuch(:key="gameKey" v-else-if="gameTask?.visitors" :game="gameTask.visitors" @done="taskDone")
        GameSchreiben(:key="gameKey" v-else-if="gameTask?.write" :game="gameTask.write" @done="taskDone")
        GameBriefe(:key="gameKey" v-else-if="gameTask?.letters" :game="gameTask.letters" @done="taskDone")
        GameLob(:key="gameKey" v-else-if="gameTask?.praise" :game="gameTask.praise" @done="taskDone")
        GamePalmen(:key="gameKey" v-else-if="gameTask?.palms" :game="gameTask.palms" @done="taskDone")
        GamePerlentore(:key="gameKey" v-else-if="gameTask?.gates" :game="gameTask.gates" @done="taskDone")
        GameAusschau(:key="gameKey" v-else-if="gameTask?.lookout" :game="gameTask.lookout" @done="taskDone")
        GameReigen(:key="gameKey" v-else-if="gameTask?.dance" :game="gameTask.dance" @done="taskDone")
        GameBaugrund(:key="gameKey" v-else-if="gameTask?.ground" :game="gameTask.ground" @done="taskDone")
        GameEinladen(:key="gameKey" v-else-if="gameTask?.invite" :game="gameTask.invite" @done="taskDone")
        GameWehen(:key="gameKey" v-else-if="gameTask?.breeze" :game="gameTask.breeze" @done="taskDone")
        GameHirtenruf(:key="gameKey" v-else-if="gameTask?.herdCall" :game="gameTask.herdCall" @done="taskDone")
        GameSelig(:key="gameKey" v-else-if="gameTask?.blessed" :game="gameTask.blessed" @done="taskDone")
        GameScheffel(:key="gameKey" v-else-if="gameTask?.lightStand" :game="gameTask.lightStand" @done="taskDone")
        GameNahblick(:key="gameKey" v-else-if="gameTask?.nearView" :game="gameTask.nearView" @done="taskDone")
        GameMeiden(:key="gameKey" v-else-if="gameTask?.avoid" :game="gameTask.avoid" @done="taskDone")
        GameRaetsel(:key="gameKey" v-else-if="gameTask?.riddle" :game="gameTask.riddle" @done="taskDone")
        GameTorheben(:key="gameKey" v-else-if="gameTask?.gateLift" :game="gameTask.gateLift" @done="taskDone")
        GameGebaerde(:key="gameKey" v-else-if="gameTask?.gestures" :game="gameTask.gestures" @done="taskDone")
        GameAbgeben(:key="gameKey" v-else-if="gameTask?.giveAway" :game="gameTask.giveAway" @done="taskDone")
        GameZeigen(:key="gameKey" v-else-if="gameTask?.pointing" :game="gameTask.pointing" @done="taskDone")
        GameLaufwege(:key="gameKey" v-else-if="gameTask?.runRoutes" :game="gameTask.runRoutes" @done="taskDone")
        GameStadtmorgen(:key="gameKey" v-else-if="gameTask?.cityMorning" :game="gameTask.cityMorning" @done="taskDone")
        GameSonnenuhr(:key="gameKey" v-else-if="gameTask?.sundial" :game="gameTask.sundial" @done="taskDone")
        GameStollen(:key="gameKey" v-else-if="gameTask?.tunnel" :game="gameTask.tunnel" @done="taskDone")
        GameMauerwerk(:key="gameKey" v-else-if="gameTask?.wallwork" :game="gameTask.wallwork" @done="taskDone")
        GameHerausnehmen(:key="gameKey" v-else-if="gameTask?.moneyOut" :game="gameTask.moneyOut" @done="taskDone")
        GameFesttafel(:key="gameKey" v-else-if="gameTask?.feastTable" :game="gameTask.feastTable" @done="taskDone")
        GameUmladen(:key="gameKey" v-else-if="gameTask?.vesselMove" :game="gameTask.vesselMove" @done="taskDone")
        GameHebebaum(:key="gameKey" v-else-if="gameTask?.leverLift" :game="gameTask.leverLift" @done="taskDone")
        GameRollenregal(:key="gameKey" v-else-if="gameTask?.rollShelf" :game="gameTask.rollShelf" @done="taskDone")
        GameUmfuellen(:key="gameKey" v-else-if="gameTask?.decant" :game="gameTask.decant" @done="taskDone")
        GameBrotturm(:key="gameKey" v-else-if="gameTask?.breadTower" :game="gameTask.breadTower" @done="taskDone")
        GameLichtweg(:key="gameKey" v-else-if="gameTask?.flame" :game="gameTask.flame" @done="taskDone")
        GameHundertfach(:key="gameKey" v-else-if="gameTask?.yieldGame" :game="gameTask.yieldGame" @done="taskDone")
        GameAnhalten(:key="gameKey" v-else-if="gameTask?.halt" :game="gameTask.halt" @done="taskDone")
        GameHerberge(:key="gameKey" v-else-if="gameTask?.inn" :game="gameTask.inn" @done="taskDone")
        GameHeimtragen(:key="gameKey" v-else-if="gameTask?.carryHome" :game="gameTask.carryHome" @done="taskDone")
        GameHeimweg(:key="gameKey" v-else-if="gameTask?.homeward" :game="gameTask.homeward" @done="taskDone")
        template(v-else-if="isPaint")
          img(:src="img(taskImage)" alt="" class="stage-paint" draggable="false")
          div(class="stage-actions")
            AdvButton(tone="gold" @click="startPaint") {{ t('app.adventure.paint') }}
        template(v-else)
          //- the other games are still to be built: nothing to play, so no star either
          div(class="stage-soon")
            p {{ t('app.adventure.soon') }}
          div(class="stage-actions")
            AdvButton(tone="gold" @click="taskDone(0)") {{ t('app.adventure.next') }}
        button(v-if="hasPart" type="button" class="stage-skip stage-part" @click="partTask") {{ t('app.adventure.partial', { n: partStars }, partStars) }}
        button(v-else-if="!progress.finished.value" type="button" class="stage-skip" @click="skipTask") {{ t('app.adventure.skip') }}
        //- the sign at the bottom: play the game again from the start (text and questions stay); before the start the big play button is the only way
        div(v-if="hasGame && started" class="stage-ctrl")
          button(type="button" class="stage-restart" :aria-label="t('app.adventure.restartGame')" :title="t('app.adventure.restartGame')" @click="restartGame")
            svg(viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true")
              path(d="M20 12a8 8 0 1 1-2.6-5.9")
              path(d="M20 4v5h-5")

      //- 2a. a reward game that is over: again, or back to the game room
      section(v-else-if="phase === 'free'" class="stage-card stage-result")
        h2(class="stage-h2") {{ t('app.adventure.freeDone') }}
        div(class="stage-actions")
          AdvButton(tone="gold" @click="playAgainFree") {{ t('app.adventure.playAgain') }}
          AdvButton(tone="blau" @click="onBack") {{ t('app.adventure.backToRoom') }}

      //- 2b. the finished picture, with a little shine
      section(v-else-if="phase === 'painted'" class="stage-card stage-result")
        h2(class="stage-h2") {{ t('app.adventure.bridgeTitle') }}
        div(class="painted")
          img(v-if="paintedSrc" :src="paintedSrc" alt="" class="painted-img" draggable="false")
          img(v-for="(g, k) in glints" :key="k" :src="ui('sternglanz')" alt="" class="glint" :style="glintStyle(g)" draggable="false")
        AdventureStars(:stars="paintedStars" :size="52" :celebrate="paintedStars > 0" :hush="leaving" class="burst-stars")
        ul(v-if="paintRows.length" class="painted-jobs" :aria-label="t('app.adventure.paintJobsTitle')")
          li(v-for="(r, i) in paintRows" :key="i" class="painted-job" :class="{ done: r.status === 'met', open: r.status && r.status !== 'met' }")
            span(class="painted-mark" aria-hidden="true") {{ r.mark }}
            span(class="painted-job-text")
              span {{ r.job.hint }}
              span(v-if="r.note" class="painted-note" :class="{ wrong: r.status === 'wrong' }" role="status") {{ r.note }}
              span(class="sr-only") {{ r.status === 'met' ? t('app.adventure.paintJobDone') : t('app.adventure.paintJobOpen') }}
        p(class="result-line") {{ paintedStars >= 3 || !paintRows.length ? (paintedStars > 0 ? t('app.adventure.paintedText') : t('app.adventure.paintedMore')) : t('app.adventure.paintedLess') }}
        div(class="stage-actions")
          //- the child may always go on painting: what is painted stays (the picture is kept), and the next "done" counts again
          AdvButton(:tone="paintedStars === 0 ? 'gold' : 'blau'" @click="startPaint") {{ t('app.adventure.paintOn') }}
          AdvButton(:tone="paintedStars === 0 ? 'blau' : 'gold'" @click="phase = 'quiz'") {{ t('app.adventure.next') }}

      //- 3. the overview between the game and the questions: the game is done, the stage is not
      section(v-else-if="phase === 'bridge'" class="stage-card stage-result")
        //- no praise for a game that was skipped
        h2(class="stage-h2") {{ gameStars ? t('app.adventure.bridgeTitle') : t('app.adventure.bridgeTitleSkipped') }}
        p(class="result-line") {{ gameStars ? t('app.adventure.bridgeText') : t('app.adventure.bridgeSkipped') }}
        AdventureOverview(:rows="overviewRows(true)")
        div(class="stage-actions stage-actions--pinned")
          div(class="stage-pin" data-test="pinned-next")
            AdvButton(tone="gold" @click="phase = 'quiz'") {{ t('app.adventure.toQuestions') }}

      //- 4. the questions (they stay where they were when the story is read in between)
      section(v-if="quizStarted && phase !== 'result'" v-show="phase === 'quiz'" class="stage-card")
        AdventureQuiz(:key="questionsKey" :questions="questionsNow" @done="quizDone")

      //- 5. the result
      section(v-if="phase === 'result'" class="stage-card stage-result")
        template(v-if="isExam")
          h2(class="stage-h2") {{ t('app.adventure.examDone') }}
          img(v-if="cup" :src="cup" alt="" class="result-cup" :class="`cup-${medal}`" draggable="false")
          p(v-if="medal" class="result-medal") {{ t(`app.adventure.medal_${medal}`) }}
          p(class="result-points") {{ t('app.adventure.points', { n: total, max }) }}
          p(class="result-line") {{ t('app.adventure.examRight', { n: exam?.correct ?? 0, total: exam?.total ?? 0 }) }}
          p(v-if="!medal" class="result-line") {{ t('app.adventure.noMedal') }}
          //- 1. the points: the stars and the right answers add up to the cup
          ExamPoints(v-if="journey" :journey="journey")
          //- 2. what was won: card, stage games, adventure game, the coloring picture of the gold cup
          AdventureRewards(v-if="journey" :journey="journey" exam @gift="paintGift")
          //- 3. the awards just won, as pictures
          NewAwards(:ids="wonNow")
          //- 4. the memory verse of the adventure
          div(v-if="memoryVerse" class="verse-slip")
            span(class="verse-kicker") {{ t('app.adventure.verseKicker') }}
            blockquote(class="verse-text") {{ memoryVerse.text }}
            span(class="verse-ref") {{ memoryVerse.ref }}
            p(class="verse-card") {{ cardWon ? t('app.adventure.verseOnCard') : t('app.adventure.verseWinCard') }}
          p(v-if="journey?.id === 'ostern'" class="result-line result-plus") {{ jesusText.homeCardText }}
          //- the adventures this one has opened, so that there is always something to choose
          p(v-if="opened.length" class="result-line" data-test="newly-open") {{ t('app.adventure.openedByThis', { titles: opened.join(', ') }) }}
          //- 5. the next adventure, in the order of the Bible
          button(v-if="nextJourney" type="button" class="next-adv" data-test="next-adventure" @click="openNext")
            img(:src="prependBaseUrl(nextJourney.cover ?? nextJourney.medal)" alt="" class="next-adv-img" draggable="false")
            span(class="next-adv-text")
              span(class="next-adv-kicker") {{ t('app.bigGames.result.nextHead') }}
              span(class="next-adv-title") {{ nextJourney.title }}
              PlusBadge(v-if="nextLocked" class="next-adv-plus")
              span(v-else class="next-adv-go") {{ t('app.bigGames.result.nextButton') }}
          div(class="stage-actions")
            AdvButton(tone="gold" data-test="to-finale" @click="toFinale") {{ t('app.adventure.toOverview') }}
            AdvButton(v-if="journey?.id === 'ostern'" tone="gold" @click="router.push({ name: 'app-jesus' })") {{ jesusText.homeCardTitle }}
            div(class="stage-actions-row")
              AdvButton(tone="blau" @click="retry") {{ t('app.adventure.retry') }}
              AdvButton(tone="blau" @click="goMap()") {{ t('app.adventure.backToMap') }}
          //- the card lights up (once) when it has just been won
          AdventureCardReveal(v-if="journey" :journey="journey")
        template(v-else)
          //- no star at all: a friendly sentence instead of "Stage done!" (nothing was lost, the stage can be tried again)
          h2(class="stage-h2") {{ shownStars === 0 ? t('app.adventure.stageTryAgain') : t('app.adventure.stageDone') }}
          AdventureStars(:stars="shownStars" :size="60" celebrate :hush="leaving" class="burst-stars")
          p(v-if="shownStars > 0" class="result-line") {{ t('app.adventure.starsEarned', { n: shownStars }, shownStars) }}
          //- the way on stands right under the stars: nobody has to scroll down the long list of rewards to find it
          div(class="stage-actions")
            AdvButton(tone="gold" data-test="result-next" @click="goMap(stage?.id, lastWasFirst)") {{ isLastStage ? t('app.adventure.toExam') : t('app.adventure.backToMap') }}
          //- the account of the stars, only the lines that say something; nothing is shown as a minus number
          ul(v-if="account.game > 0 || account.right > 0 || account.taken > 0" class="account")
            li(v-if="account.game > 0" class="account-row")
              span {{ t('app.adventure.accGame') }}
              strong {{ account.game }}
            li(v-if="account.right > 0" class="account-row")
              span {{ t('app.adventure.accRight') }}
              strong {{ account.right }}
            li(v-if="account.taken > 0" class="account-row minus")
              span {{ t('app.adventure.accWrong') }}
              strong {{ account.taken }}
          //- everything the stars give, in one place: stars of the adventure, collector card, mini game, bonus game, cup
          AdventureRewards(v-if="journey && stage" :journey="journey" :stage-id="stage.id" slim)
          //- the last stage: the collector card of the adventure is won, it lights up
          AdventureCardReveal(v-if="journey && isLastStage" :journey="journey")
          NewAwards(:ids="wonNow")
          AdventureOverview(:rows="overviewRows(false)")
          div(class="stage-actions")
            //- repeat the questions, or the game: each one alone (a quiz stage has just the questions; the painting task is repeated with its questions)
            div(class="stage-actions-row")
              AdvButton(tone="blau" data-test="retry-quiz" @click="retryQuiz") {{ t('app.adventure.retryQuiz') }}
              AdvButton(v-if="!isQuizStage && (isPaint || hasGame)" tone="blau" data-test="retry-game" @click="retryGame") {{ t('app.adventure.retryGame') }}

  div(v-else class="stage stage-missing")
    p {{ t('app.adventure.notFound') }}
    AdvButton(tone="gold" @click="goMap()") {{ t('app.adventure.backToMap') }}
</template>

<style scoped lang="sass">
$ink: var(--lk-text)

.stage
  min-height: 100vh
  background: var(--lk-bg)
  color: var(--lk-text)
  padding-bottom: calc(110px + env(safe-area-inset-bottom, 0px))

.stage-head-body
  max-width: 640px
  margin: 0 auto
  padding: 0 16px

.stage-top
  display: flex
  align-items: center
  justify-content: space-between
  gap: 8px

.stage-back
  gap: 4px
  padding: 0 18px 0 10px
  // blue like every other button of the adventure (Anton, 28.10.2026)
  background: var(--lk-accent)
  border-color: transparent
  color: var(--lk-on-accent)

  :deep(.z-icon-outline)
    color: currentColor

.stage-kind
  margin: 14px 0 0
  color: var(--lk-muted)
  font-size: 1.1rem

.stage-title
  margin: 2px 0 0
  font-weight: 800
  font-size: 1.9rem
  line-height: 1.12

// the head of a game page: back and sound, then one line (stage and Bible place) and the title once
.stage-head--game
  padding-top: calc(env(safe-area-inset-top, 0px) + 8px)

  .stage-kind
    margin: 8px 0 0
    font-size: 0.95rem

  .stage-title
    margin: 0
    font-size: 1.5rem

.stage-ref
  margin: 4px 0 0
  font-size: 1rem
  font-weight: 600
  color: var(--lk-muted)

// the three steps: story, task, questions
.stage-steps
  display: flex
  align-items: flex-start
  justify-content: space-between
  list-style: none
  margin: 16px 0 0
  padding: 0
  position: relative

  &::before
    content: ''
    position: absolute
    left: 12%
    right: 12%
    top: 21px
    height: 2px
    background: var(--lk-line)

  li
    position: relative
    flex: 1
    display: flex
    flex-direction: column
    align-items: center
    gap: 6px

.step-dot
  width: 44px
  height: 44px
  border-radius: 50%
  display: flex
  align-items: center
  justify-content: center
  background: var(--lk-surface)
  border: 2px solid var(--lk-line)
  color: var(--lk-muted)
  font-weight: 800
  font-size: 1.1rem

  :deep(.z-icon-outline)
    color: currentColor

.step-label
  font-size: 1rem
  font-weight: 600
  color: var(--lk-muted)

.done .step-dot
  background: var(--lk-accent)
  border-color: var(--lk-accent)
  color: var(--lk-on-accent)

.now .step-dot
  border-color: var(--lk-accent)
  color: var(--lk-text)

.now .step-label
  color: var(--lk-text)
  font-weight: 800

.stage-pic
  display: block
  width: 100%
  aspect-ratio: 3 / 2
  object-fit: cover
  margin: 16px 0 0
  border-radius: var(--lk-r-group)
  background: var(--lk-surface-2)
  box-shadow: var(--lk-shadow)

  // the second picture after the story (AdventureStage.imageEnd)
  &--end
    margin: 14px 0 4px

.stage-body
  max-width: 640px
  margin: 0 auto
  padding: 14px 16px 0

.stage-card
  padding: 20px 18px
  border-radius: var(--lk-r-group)
  background: var(--lk-surface)
  border: 1px solid var(--lk-line)
  box-shadow: var(--lk-shadow)

// a game gets nearly the whole width of the phone (Anton, 25.10.2026: "die Spiele größer darstellen, dass man besser spielen kann")
.stage-body--game
  padding-left: 4px
  padding-right: 4px

.stage-card--game
  padding: 12px 4px 16px

  > .stage-h2, > .stage-hint, > .stage-jobs
    padding-left: 14px
    padding-right: 14px

.stage-text
  margin: 0 0 16px
  font-size: 1.3rem
  font-weight: 700
  line-height: 1.5

.stage-h2
  margin: 0 0 6px
  font-weight: 800
  font-size: 1.5rem

.stage-jobs
  margin: 6px 0 0
  padding: 0
  list-style: none
  text-align: center

.stage-job
  margin: 3px 0
  font-weight: 800
  color: #8a5a00

.painted-jobs
  margin: 6px auto 0
  padding: 0
  list-style: none
  width: min(100%, 420px)
  text-align: left

.painted-job
  display: flex
  gap: 10px
  align-items: flex-start
  padding: 6px 4px
  font-weight: 700

.painted-mark
  flex: none
  width: 1.6em
  height: 1.6em
  border-radius: 50%
  display: inline-flex
  align-items: center
  justify-content: center
  font-weight: 900
  background: #ddd
  color: #fff

.painted-job.done .painted-mark
  background: #2fae54

.painted-job.open .painted-mark
  background: #c0392b

.painted-job-text
  display: flex
  flex-direction: column

.painted-note
  font-size: 1rem
  font-weight: 700
  color: #5f4f35

  &.wrong
    color: #a3321f

.sr-only
  position: absolute
  width: 1px
  height: 1px
  overflow: hidden
  clip: rect(0 0 0 0)

.stage-hint
  margin: 0 0 14px
  font-size: 1.1rem
  color: var(--lk-muted)

// the page of a game: "Aufgabe" is a small label over its sentence, the game gets the room
.stage-card--game > .stage-h2
  margin: 0 0 2px
  font-size: 0.75rem
  letter-spacing: 0.08em
  text-transform: uppercase
  color: var(--lk-muted)

.stage-card--game > .stage-hint
  margin: 0 0 8px
  font-size: 1.05rem
  line-height: 1.3
  color: var(--lk-text)

  &.stage-hint--run
    font-size: 0.95rem
    margin-bottom: 4px
    color: var(--lk-muted)

.stage-actions
  display: flex
  flex-direction: column
  align-items: center
  gap: 10px
  margin-top: 10px

// the one button that goes on (to the task, to the questions) stays in sight over the tab bar, so that nobody has to scroll down to find it
// (feedback of a tester, 1.12.2026). The place in the page stays (the text never ends under the button); the button itself is fixed
// at the bottom of the screen, with a soft fade behind it so that the text under it stays readable. (`sticky` does not work here: the
// page scrolls in `html` and `body` at once.)
.stage-actions--pinned
  min-height: 76px

.stage-pin
  position: fixed
  left: 0
  right: 0
  bottom: calc(var(--lk-tabbar-h, 90px) + env(safe-area-inset-bottom, 0px))
  z-index: 20
  display: flex
  justify-content: center
  padding: 22px 16px 8px
  pointer-events: none
  background: linear-gradient(to top, var(--lk-bg) 55%, transparent)

  > *
    pointer-events: auto

.stage-paint
  display: block
  width: min(100%, 320px)
  margin: 0 auto 10px
  border-radius: 12px
  background: #fff
  border: 2px solid rgba(212, 168, 62, 0.55)

.stage-soon
  padding: 22px 14px
  border: 2px dashed rgba(212, 168, 62, 0.7)
  border-radius: 16px
  text-align: center
  font-weight: 700
  color: var(--lk-muted)

  p
    margin: 0

.account
  list-style: none
  margin: 6px 0 4px
  padding: 0
  width: 100%
  max-width: 320px
  align-self: center

.account-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  padding: 6px 4px
  border-bottom: 1px solid var(--lk-line)
  font-size: 1rem

  &.minus
    color: #a93d2e

.stage-part
  font-weight: 800

.stage-ctrl
  display: flex
  justify-content: center
  gap: 18px
  margin: 8px 0 0

.stage-ctrl .stage-restart
  margin: 0

.stage-play
  display: flex
  align-items: center
  justify-content: center
  width: 48px
  height: 48px
  padding: 0 0 0 2px
  border: 1.5px solid var(--lk-accent)
  border-radius: 50%
  cursor: pointer
  background: var(--lk-accent)
  border-color: var(--lk-accent)
  color: var(--lk-on-accent)

  &:disabled
    opacity: 0.35
    cursor: default

  &.pulse
    animation: stage-pulse 1400ms ease-in-out infinite

.stage-ready
  display: flex
  flex-direction: column
  align-items: center
  gap: 10px
  padding: 18px 14px
  margin: 6px 4px 0
  border-radius: var(--lk-r-group)
  background: var(--lk-surface-2)
  border: 2px dashed var(--lk-line)

.stage-play-big
  width: 96px
  height: 96px
  display: flex
  align-items: center
  justify-content: center
  padding: 0 0 0 6px
  border: 0
  border-radius: 50%
  background: var(--lk-accent)
  color: var(--lk-on-accent)
  box-shadow: var(--lk-shadow)
  cursor: pointer
  animation: stage-pulse 1400ms ease-in-out infinite

.stage-ready-text
  margin: 0
  text-align: center
  font-weight: 700
  color: var(--lk-muted)

@keyframes stage-pulse
  0%, 100%
    transform: scale(1)
  50%
    transform: scale(1.08)

@media (prefers-reduced-motion: reduce)
  .stage-play, .stage-play-big
    animation: none

// a phone on its side: the play button and its sentence are smaller, so that they fit above the tab bar
@media (max-height: 450px)
  .stage-ready
    gap: 6px
    padding: 8px 14px

  .stage-play-big
    width: 68px
    height: 68px

    svg
      width: 36px
      height: 36px

.stage-restart
  display: flex
  align-items: center
  justify-content: center
  width: 44px
  height: 44px
  margin: 8px auto 0
  padding: 0
  border: 1.5px solid var(--lk-line)
  border-radius: 50%
  // solid, so that it can be seen on any page
  background: var(--lk-surface)
  color: var(--lk-text)
  cursor: pointer

  &:hover,
  &:focus-visible
    border-color: var(--lk-accent)

// every button of a game is blue (the accent: petrol by day, gold by night) and the same size (Anton, 28.10.2026): the text buttons are one capsule of
// 56 px, the round signs and the arrow keys are one blue as well. "Tipp", "Hilfe", "Von vorn", "Überspringen" are no longer white.
.stage-card--game :deep(.adv-btn),
.stage-card--game :deep(.ca-btn),
.stage-card--game :deep(.rg-btn),
.stage-card--game :deep(.bd-zoom),
.stage-card--game .stage-skip
  min-width: 240px
  min-height: 56px
  padding: 0 24px
  border: 1px solid transparent
  border-radius: 999px
  background: var(--lk-accent)
  color: var(--lk-on-accent)
  font-size: 1rem
  font-weight: 600
  line-height: 1.2
  box-shadow: none

  &:disabled
    opacity: 0.5

// the two choices side by side (Jakob 8) share the row
.stage-card--game :deep(.ca-btn)
  min-width: 0
  flex: 1

.stage-card--game :deep(.rn-btn),
.stage-card--game :deep(.cv-key)
  background: var(--lk-accent)
  border-color: var(--lk-accent)
  color: var(--lk-on-accent)

.stage-card--game .stage-restart
  background: var(--lk-accent)
  border-color: var(--lk-accent)
  color: var(--lk-on-accent)

// the read-aloud button of the story is blue, too
.stage-card :deep(.ra .adv-btn)
  background: var(--lk-accent)
  border-color: transparent
  color: var(--lk-on-accent)

.stage-card :deep(.ra-icon)
  filter: brightness(0) invert(1)

// the small buttons under a game ("Weiter (1 Stern)", "Überspringen"): a solid pill with a fine line, centred, as high as a finger
.stage-skip
  display: flex
  align-items: center
  justify-content: center
  width: fit-content
  max-width: 100%
  margin: 12px auto 0
  padding: 0 22px
  min-height: 44px
  border: 1.5px solid var(--lk-line)
  border-radius: 999px
  background: var(--lk-surface)
  color: var(--lk-text)
  font: inherit
  font-weight: 700
  cursor: pointer

  &:hover,
  &:focus-visible
    border-color: var(--lk-accent)

.stage-result
  text-align: center

.result-cup
  display: block
  margin: 8px auto

  &.cup-bronze
    height: 150px

  &.cup-silver
    height: 200px

  &.cup-gold
    height: 290px

  filter: drop-shadow(0 10px 12px rgba(60, 40, 10, 0.4))

.result-medal
  margin: 0
  font-weight: 800
  font-size: 1.5rem

.result-points
  margin: 6px 0 2px
  font-weight: 800
  font-size: 2rem
  color: var(--lk-text)

// the memory verse at the end of an adventure: a card-like slip
.verse-slip
  display: flex
  flex-direction: column
  align-items: center
  gap: 8px
  margin: 14px 0
  padding: 16px 18px
  border: 1.5px solid var(--lk-gold, #e6b840)
  border-radius: 22px
  background: var(--lk-accent-soft)
  text-align: center

.verse-kicker
  font-size: 0.78rem
  font-weight: 800
  letter-spacing: 0.08em
  text-transform: uppercase
  color: var(--lk-muted)

// the next adventure: one card with its picture, the name and what the tap does
.next-adv
  display: flex
  align-items: center
  gap: 14px
  width: 100%
  margin: 12px 0
  padding: 8px 14px 8px 8px
  border: 1.5px solid var(--lk-line)
  border-radius: 22px
  background: var(--lk-surface)
  box-shadow: var(--lk-shadow)
  color: var(--lk-text)
  font: inherit
  text-align: left
  cursor: pointer
  -webkit-tap-highlight-color: transparent

  &:active
    transform: scale(0.98)

.next-adv-img
  flex: none
  width: 104px
  height: 72px
  border-radius: 14px
  object-fit: cover
  background: var(--lk-surface-2)

.next-adv-text
  display: flex
  flex-direction: column
  gap: 2px
  min-width: 0

.next-adv-kicker
  font-size: 0.78rem
  font-weight: 800
  letter-spacing: 0.08em
  text-transform: uppercase
  color: var(--lk-muted)

.next-adv-title
  font-size: 1.15rem
  font-weight: 800
  line-height: 1.2

.next-adv-go
  font-size: 0.92rem
  font-weight: 800
  color: var(--lk-accent)

.next-adv-plus
  align-self: flex-start
  margin-top: 2px

.stage-actions-row
  display: flex
  flex-wrap: wrap
  justify-content: center
  gap: 10px

.verse-text
  margin: 0
  font-size: 1.2rem
  font-weight: 700
  line-height: 1.4
  color: var(--lk-text)

.verse-ref
  font-weight: 800
  color: var(--lk-text)

.verse-card
  margin: 4px 0 0
  font-size: 0.92rem
  color: var(--lk-muted)

.result-line
  margin: 8px 0
  font-size: 1.05rem
  color: var(--lk-muted)

  &.result-plus
    color: var(--lk-text)
    font-weight: 700

  &.lost
    color: #a93d2e
    font-weight: 700

.burst-stars
  margin: 10px 0 18px

// the halo of three stars needs room above and below
.painted ~ .burst-stars
  margin: 26px 0 30px

// the finished picture on a little paper, with lights that flash up around it
.painted
  position: relative
  width: min(100%, 300px)
  margin: 8px auto 4px

.painted-img
  display: block
  width: 100%
  min-height: 120px
  border-radius: 12px
  background: #fff
  border: 2px solid rgba(212, 168, 62, 0.7)
  box-shadow: 0 10px 24px -10px rgba(60, 40, 10, 0.55)
  animation: painted-in 700ms cubic-bezier(0.2, 1.3, 0.4, 1) both

.glint
  position: absolute
  width: calc(46px * var(--s, 1))
  height: auto
  margin: -23px 0 0 -23px
  pointer-events: none
  opacity: 0
  animation: glint-flash 1800ms ease-in-out 3 both

@keyframes painted-in
  from
    opacity: 0
    transform: scale(0.85) rotate(-2deg)

@keyframes glint-flash
  0%
    opacity: 0
    transform: scale(0.2) rotate(0)
  35%
    opacity: 1
    transform: scale(1.1) rotate(40deg)
  70%
    opacity: 0.8
    transform: scale(0.8) rotate(80deg)
  100%
    opacity: 0
    transform: scale(0.3) rotate(120deg)

@media (prefers-reduced-motion: reduce)
  .painted-img
    animation: none

  .glint
    display: none

.stage-missing
  display: grid
  place-content: center
  gap: 14px
  text-align: center
  padding: 24px
</style>
