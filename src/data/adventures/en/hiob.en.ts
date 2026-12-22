/**
 * English texts of the adventure "Job: My Eye Has Seen You" (7 to 10 years): the same shape as `../hiob.ts`, only the words. Laid over the German data by `localize()`; the right answer is the first option,
 * exactly as in the German data. Names and wording follow the public-domain King James Version (Job 1, 2, 19, 23, 38-42); the stories are retold in our own words.
 * The source as a readable file: D:/Claude/Abenteuer-Hiob/ENGLISCH. Generated from the readable file by D:/Claude/Abenteuer-Hiob/tools/bauen_hiob.py (do not change by hand).
 */
import type { Journey } from '@/types/adventure'
import type { TextOverlay } from '../localize'

export const hiobEn: TextOverlay<Journey> = {
  title: 'Job',
  subtitle: 'My eye has seen you',
  parentNote: 'Job tells of loss and illness, and also of the death of his children; best heard together, from age 8.',
  gift: { title: 'The House Full of Guests' },
  stages: [
    {
      title: 'A Man in the Land of Uz',
      ref: 'Job 1:1–5',
      text: [
        'In the land of Uz there lives a man named Job. He is blameless and upright, he fears God and turns away from evil. He has seven sons and three daughters.',
        'Job has seven thousand sheep and three thousand camels, and many oxen and she-donkeys, and many servants. He is the greatest of all the men of the east.',
        'His sons take turns holding a feast, each in his own house on his own day. They send for their three sisters, too, to eat and drink with them.',
        'When the days of the feasting are over, Job gets up early in the morning and offers a sacrifice for each of his children. So he does every time.'
      ],
      task: {
        hint: 'The yard needs water for the meal. Fill at the well, pour from one jug into the other, empty into the trough. In the big jug the water should reach exactly to the golden ring.',
        decant: {
          rounds: [{ hint: 'Two jugs, one golden ring.' }, { hint: 'The same jugs, the ring sits higher.' }]
        }
      },
      questions: [
        { q: 'How many sons and daughters does Job have?', options: ['seven sons and three daughters', 'three sons and seven daughters', 'twelve sons and one daughter'] },
        { q: 'Whom do Job’s sons invite to their feast?', options: ['their three sisters', 'their servants', 'their neighbors'] }
      ]
    },
    {
      title: 'Everything at Once',
      ref: 'Job 1:6, 8–9, 11–21',
      text: [
        'One day Satan comes before the LORD. The LORD asks, “Have you considered my servant Job? There is none like him.”',
        'Satan answers, “Does Job fear God for nothing? But put forth your hand now and touch all that he has.” The LORD says, “All that he has is in your power; only upon himself put not forth your hand.”',
        'A messenger comes to Job: “The oxen and the donkeys have been taken away.” A second: “Fire fell from heaven and burned up the sheep.” A third: “The camels are gone.” A fourth: “A great wind threw down the house where your sons and daughters were eating. They died.”',
        'Job gets up, tears his robe, falls down on the ground and worships: “Naked I came out of my mother’s womb, and naked I shall return. The LORD gave, and the LORD has taken away; blessed be the name of the LORD.”'
      ],
      task: { hint: 'This stage is serious. Listen well and answer the questions.' },
      questions: [
        { q: 'What does Job do when he has heard everything?', options: ['He gets up, tears his robe and falls on the ground.', 'He runs after the messengers.', 'He calls his servants together.'] },
        { q: 'What does Job say when he has heard everything?', options: ['The LORD gave, and the LORD has taken away.', 'The LORD has forgotten me.', 'I will take everything back.'] },
        { q: 'Whose name is blessed, says Job?', options: ['the name of the LORD', 'the name of the king', 'the name of his father'] }
      ]
    },
    {
      title: 'Job in the Ashes',
      ref: 'Job 2:7–10',
      text: [
        'Then Job becomes ill. Sore boils cover his whole body, painful places from the sole of his foot to the top of his head. He takes a potsherd and scrapes himself with it. Then he sits down in the ashes.',
        'Then his wife speaks to him. But he says to her, “Shall we receive good at the hand of God, and shall we not receive evil?”',
        'In all this Job does not say a word against God with his lips.'
      ],
      task: { hint: 'This stage is serious. Listen well and answer the questions.' },
      questions: [
        { q: 'Where does Job sit down?', options: ['in the ashes', 'on the roof', 'before the gate'] },
        { q: 'Who speaks to Job?', options: ['his wife', 'a friend', 'the king'] },
        { q: 'From whom have we received good, asks Job?', options: ['from God', 'from the neighbors', 'from the land'] }
      ]
    },
    {
      title: 'The Three Friends',
      ref: 'Job 2:11–13',
      text: [
        'Three friends of Job hear of all the evil that has come upon him: Eliphaz the Temanite, Bildad the Shuhite and Zophar the Naamathite. Each comes from his own place. They have agreed together to go to him, to mourn with him and to comfort him.',
        'When they lift up their eyes from afar, they do not know him. They lift up their voices and weep. Each one tears his robe, and they sprinkle dust upon their heads.',
        'Then they sit down with him on the ground, seven days and seven nights. They speak no word to him, for they see that his grief is very great.'
      ],
      task: { hint: 'This stage is serious. Listen well and answer the questions.' },
      questions: [
        { q: 'How many friends come to Job?', options: ['three', 'two', 'twelve'] },
        { q: 'How long do the friends sit with Job?', options: ['seven days and seven nights', 'three days and three nights', 'one day and one night'] },
        { q: 'Why do they say nothing to him?', options: ['They see that his grief is very great.', 'They are tired from the road.', 'They have to go on soon.'] }
      ]
    },
    {
      title: 'I Know That My Redeemer Lives',
      ref: 'Job 19:2, 21, 25–27; 23:3, 8–10',
      text: [
        'The friends talk with Job for a long time. Then Job answers, “How long will you vex my soul and break me in pieces with words? Have pity upon me, have pity upon me, O you my friends! For the hand of God has touched me.”',
        'Job says, “For I know that my redeemer lives, and that he shall stand at the latter day upon the earth. And though my skin is destroyed, yet in my flesh shall I see God. I shall see him for myself, and my eyes shall behold him, and not another.”',
        'Job answers once more, “Oh, that I knew where I might find God! I go forward, but he is not there; and backward, but I cannot perceive him. On the left hand I cannot behold him; he hides himself on the right hand, that I cannot see him. But he knows the way that I take.”'
      ],
      task: { hint: 'This stage is serious. Listen well and answer the questions.' },
      questions: [
        { q: 'What does Job ask of his friends?', options: ['They should have pity on him.', 'They should build him a house.', 'They should go home.'] },
        { q: 'What does Job know?', options: ['that his redeemer lives', 'that his friends are right', 'that his road has come to an end'] },
        { q: 'Who knows the way Job takes?', options: ['God', 'the king', 'the three friends'] }
      ]
    },
    {
      title: 'The LORD Answers out of the Storm',
      ref: 'Job 38:1, 4–5, 8–9, 11, 26–27, 41; 39:5–6',
      text: [
        'Then the LORD answers Job out of the whirlwind, “Where were you when I laid the foundations of the earth? Tell me, if you have understanding. Who has laid the measures of it?',
        '“Who shut up the sea with doors, when I made the cloud its garment and thick darkness a swaddling band for it, and said, ‘Hitherto shall you come, but no further; and here shall your proud waves be stayed?’',
        '“Who causes it to rain on the earth where no man is, on the wilderness where there is no man, to satisfy the waste and desolate ground and to make the bud of the tender herb spring forth? Who provides for the raven his food, when his young ones cry to God and wander for lack of food?',
        '“Who has set the wild donkey free, whose house I have made the wilderness and the barren land his dwelling?”'
      ],
      task: {
        hint: 'Put the missing word into the verse.',
        verse: {
          rounds: [
            { hint: 'Put the missing word into the verse.', parts: ['Who provideth for the ', ' his food? when his young ones cry unto God, they wander for lack of meat.'], words: ['raven', 'wolf', 'fish'] },
            { hint: 'Now two words are missing.', parts: ['Who ', ' for the raven his food? when his ', ' ones cry unto God, they wander for lack of meat.'], words: ['provideth', 'young', 'counteth', 'old'] }
          ]
        }
      },
      questions: [
        { q: 'Out of what does the LORD answer Job?', options: ['out of the whirlwind', 'out of the house', 'out of the fire'] },
        { q: 'According to the LORD, what is shut up with doors?', options: ['the sea', 'the mountain', 'the wilderness'] }
      ]
    },
    {
      title: 'My Eye Sees You',
      ref: 'Job 40:3–5; 42:1–3, 5',
      text: [
        'Job answers the LORD, “I will lay my hand upon my mouth. Once have I spoken, but I will not answer; yes, twice, but I will proceed no further.”',
        'Then Job answers the LORD once more, “I know that you can do everything, and that no thought can be held back from you. Therefore I have spoken what I did not understand, things too wonderful for me, which I did not know.',
        '“I had heard of you by the hearing of the ear, but now my eye sees you.”'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'Where does Job lay his hand?', options: ['upon his mouth', 'upon his heart', 'upon the ground'] },
        { q: 'Whom has Job’s eye seen now?', options: ['the LORD', 'the king', 'his friends'] },
        { q: 'What does Job recognize?', options: ['that the LORD can do everything', 'that he lives far away', 'that he can only do small things'] }
      ]
    },
    {
      title: 'The LORD Turns Job’s Trouble',
      ref: 'Job 42:7–14, 16–17',
      text: [
        'When the LORD has spoken with Job, he says to Eliphaz the Temanite, “My wrath is kindled against you and against your two friends, for you have not spoken of me what is right, as my servant Job has. He shall pray for you.”',
        'The friends go to Job, and Job prays for them. Then the LORD turns Job’s trouble and gives him twice as many sheep, camels, oxen and donkeys as he had before.',
        'All his brothers and all his sisters, and all who knew him before, come to him. They eat bread with him in his house and comfort him.',
        'Job has seven sons and three daughters. The first is called Jemima, the second Kezia and the third Kerenhappuch. Job lives a hundred and forty years more and sees his sons and his sons’ sons, four generations. Then he dies, old and full of days.'
      ],
      task: {
        hint: 'A stack of flatbreads lies on the board for the guests. The smallest should be on top and the biggest at the bottom. Tap a loaf: the paddle turns it over, with all the loaves above it.',
        breadTower: {
          rounds: [{ hint: 'Four loaves.' }, { hint: 'Five loaves.' }]
        }
      },
      questions: [
        { q: 'For whom does Job pray?', options: ['for his friends', 'for his servants', 'for the king'] },
        { q: 'How many animals does the LORD give Job?', options: ['twice as many as he had', 'half as many as he had', 'as many as he had'] }
      ]
    }
  ],
  exam: [
    { q: 'How many sons and daughters does Job have?', options: ['seven sons and three daughters', 'three sons and seven daughters', 'twelve sons and one daughter'] },
    { q: 'What does Job say when he has heard everything?', options: ['The LORD gave, and the LORD has taken away.', 'The LORD has forgotten me.', 'I will take everything back.'] },
    { q: 'How long do the friends sit with Job?', options: ['seven days and seven nights', 'three days and three nights', 'one day and one night'] },
    { q: 'What does Job know?', options: ['that his redeemer lives', 'that his friends are right', 'that his road has come to an end'] },
    { q: 'Whom has Job’s eye seen now?', options: ['the LORD', 'the king', 'his friends'] },
    { q: 'How many animals does the LORD give Job?', options: ['twice as many as he had', 'half as many as he had', 'as many as he had'] }
  ]
}

// the English recordings of the stories (voice Achernar, Gemini): geschichte-NN-en-vK.mp3 (K = version); a stage without a number in this list is read with the voice of the device
const ENGLISH_RECORDING_VERSION: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 2, 7: 1, 8: 4 }
hiobEn.stages!.forEach((s, i) => {
  const version = ENGLISH_RECORDING_VERSION[i + 1]
  if (version) s.audio = `audio/abenteuer/hiob/geschichte-${String(i + 1).padStart(2, '0')}-en-v${version}.mp3`
})
