/**
 * English texts of the adventure "The Homecoming: A New House for the LORD" (7 to 10 years): the same shape as `../heimkehr.ts`, only the words. Laid over the German data by `localize()`; the right answer is the first option,
 * exactly as in the German data. Names and wording follow the public-domain King James Version (Jeremiah 29, Ezra 1-6, Haggai 1); the stories are retold in our own words.
 * The source as a readable file: D:/Claude/Abenteuer-Heimkehr/ENGLISCH. Generated from the readable file by D:/Claude/Abenteuer-Heimkehr/tools/bauen_heimkehr.py (do not change by hand).
 */
import type { Journey } from '@/types/adventure'
import type { TextOverlay } from '../localize'

export const heimkehrEn: TextOverlay<Journey> = {
  title: 'The Homecoming: A New House for the LORD',
  subtitle: 'From Babylon back to Jerusalem, until the house is finished',
  gift: { title: 'The Foundation Stone' },
  stages: [
    {
      title: 'A Letter to Babylon',
      ref: 'Jeremiah 29:1.4–5.7.10–11.13–14',
      text: [
        'The people of Judah live in Babylon, far from Jerusalem. Nebuchadnezzar carried them away from there. Now the prophet Jeremiah writes them a letter from Jerusalem.',
        '“Thus says the LORD, the God of Israel: Build houses and live in them, and plant gardens and eat their fruit. Seek the peace of the city where I have caused you to be carried away, and pray to the LORD for it. For if it goes well with the city, it will go well with you.',
        '“When seventy years are completed at Babylon, I will bring you back to this place. For I know the thoughts that I think toward you, says the LORD: thoughts of peace and not of evil, to give you what you are waiting for.',
        '“You will seek me and find me. When you search for me with all your heart, I will be found by you.”'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'Who writes the letter?', options: ['the prophet Jeremiah', 'King Cyrus', 'the prophet Haggai'] },
        { q: 'What should the people in Babylon build and plant?', options: ['houses and gardens', 'walls and towers', 'altars and tents'] },
        { q: 'How many years until the LORD brings them back?', options: ['seventy years', 'twelve years', 'forty years'] }
      ]
    },
    {
      title: 'Cyrus Makes a Proclamation',
      ref: 'Ezra 1:1–4',
      text: [
        'In the first year of Cyrus king of Persia, the LORD stirs up the spirit of the king. So the word that the LORD spoke through Jeremiah comes true. Cyrus sends a proclamation throughout all his kingdom and puts it in writing:',
        '“Thus says Cyrus king of Persia: The LORD, the God of heaven, has given me all the kingdoms of the earth. He has charged me to build him a house at Jerusalem in Judah.',
        '“Whoever among you belongs to his people, may his God be with him, and let him go up to Jerusalem in Judah and build the house of the LORD, the God of Israel. He is the God who is in Jerusalem.',
        '“And whoever is left, wherever he is a stranger, let the people of his place help him with silver and gold, with goods and animals.”'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'Who is Cyrus?', options: ['the king of Persia', 'a prophet in Babylon', 'a priest in Jerusalem'] },
        { q: 'What did the LORD charge Cyrus to do?', options: ['to build him a house at Jerusalem', 'to build a wall around Babylon', 'to count the people of Judah'] },
        { q: 'With what should the people of his place help?', options: ['with silver and gold, with goods and animals', 'with bread and wine', 'with tents and wagons'] }
      ]
    },
    {
      title: 'They Rise Up',
      ref: 'Ezra 1:5–8.11; 2:1–2.64',
      text: [
        'Then the heads of the families of Judah and Benjamin rise up, with the priests and the Levites, everyone whose spirit God has stirred. They want to go up and build the house of the LORD in Jerusalem. All around them strengthen their hands with vessels of silver and gold, with goods and animals.',
        'King Cyrus brings out what Nebuchadnezzar took out of the house of the LORD in Jerusalem: the vessels of gold and silver. They are counted out to Sheshbazzar, the prince of Judah. There are five thousand and four hundred.',
        'Sheshbazzar brings them all up. From Babylon go Zerubbabel and Jeshua and forty-two thousand three hundred and sixty people to Jerusalem and Judah, every one to his own city.'
      ],
      task: {
        hint: 'The bowls are to go onto the cart. Always carry the top bowl to another place. A big bowl must never lie on a small one.',
        vesselMove: {
          rounds: [{ hint: 'Three bowls stand on the table.' }, { hint: 'Four bowls, spread over three places.' }]
        }
      },
      questions: [
        { q: 'Where did Nebuchadnezzar take the vessels from?', options: ['from the house of the LORD in Jerusalem', 'from the house of the king of Tyre', 'from the treasure of Darius'] },
        { q: 'To whom are the vessels counted out?', options: ['Sheshbazzar, the prince of Judah', 'the prophet Jeremiah', 'King Nebuchadnezzar'] }
      ]
    },
    {
      title: 'The Altar',
      ref: 'Ezra 3:1–2.4.6',
      text: [
        'When the seventh month comes, the children of Israel are in their cities. Then the people gather themselves together in Jerusalem as one man.',
        'Jeshua and his brothers the priests rise up, and with them Zerubbabel and his brothers. They build the altar of the God of Israel, as it is written in the law of Moses the man of God.',
        'They keep the feast of tabernacles, as it is written, and on the first day of the seventh month they begin to offer burnt offerings to the LORD. But the foundation of the temple is not yet laid.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'How do the people gather in Jerusalem?', options: ['as one man', 'in small groups', 'one after another'] },
        { q: 'What do Jeshua and Zerubbabel build?', options: ['the altar of the God of Israel', 'the wall of Jerusalem', 'a house for the king'] },
        { q: 'What is not yet laid?', options: ['the foundation of the temple', 'the altar', 'the floor of the court'] }
      ]
    },
    {
      title: 'The Foundation',
      ref: 'Ezra 3:7–8.10–13',
      text: [
        'The people who came home give money to the masons and the carpenters, and they have cedar wood brought from Lebanon, as Cyrus had commanded. In the second year after their coming to Jerusalem, Zerubbabel and Jeshua begin to build, with the priests and the Levites.',
        'When the builders lay the foundation of the temple of the LORD, the priests stand there in their robes with trumpets, and the Levites with cymbals. They praise the LORD and sing: “He is good, for his mercy endures for ever toward Israel.” And all the people shout with a great shout.',
        'But many of the old priests and Levites and heads of families, who had seen the first house, weep with a loud voice when the foundation of this house is laid before their eyes. Many others shout aloud for joy. The people cannot tell the noise of the shout of joy from the noise of the weeping, for the people shout so loudly that it is heard far away.'
      ],
      task: {
        hint: 'The big block is to go into the pit. Slide the prop stone under the beam and press. The block must rise to the golden line.',
        leverLift: {
          rounds: [{ hint: 'One block, one beam, one prop stone.' }, { hint: 'Two blocks. Try out the prop stone.' }]
        }
      },
      questions: [
        { q: 'Who weeps with a loud voice when the foundation is laid?', options: ['the old priests and Levites', 'the masons and carpenters', 'the children and the young men'] },
        { q: 'What can the people not tell apart?', options: ['the shout of joy and the sound of weeping', 'the trumpets and the cymbals', 'the priests and the Levites'] }
      ]
    },
    {
      title: 'The Work Stops',
      ref: 'Ezra 4:1–4.24',
      text: [
        'When the adversaries of Judah and Benjamin hear that the people who came home are building the temple to the LORD, the God of Israel, they come to Zerubbabel and to the heads of the families. “Let us build with you,” they say, “for we seek your God as you do, and we have sacrificed to him since the king of Assyria brought us up here.”',
        'Zerubbabel and Jeshua and the other heads of the families answer: “You have nothing to do with us in building a house to our God. We ourselves together will build to the LORD, the God of Israel, as King Cyrus of Persia has commanded us.”',
        'Then the adversaries weaken the hands of the people of Judah and trouble them in building. The work on the house of God in Jerusalem stops. It stands still until the second year of Darius.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'What do the adversaries of Judah and Benjamin say first?', options: ['Let us build with you.', 'Let us buy the house.', 'We bring you wood.'] },
        { q: 'What do Zerubbabel and Jeshua answer?', options: ['We ourselves will build to the LORD.', 'We gladly build together.', 'We will ask the king first.'] },
        { q: 'Until when does the work on the house of God stand still?', options: ['until the second year of Darius', 'until the first year of Cyrus', 'until the seventh month'] }
      ]
    },
    {
      title: 'Haggai and Zechariah',
      ref: 'Ezra 5:1–2; Haggai 1:1–2.4.8.12–14',
      text: [
        'In the second year of King Darius the prophets Haggai and Zechariah speak to the Jews in the name of the God of Israel.',
        'Haggai says: “Thus says the LORD: This people say, ‘The time has not come for the LORD’s house to be built.’ Is it time for you to live in your paneled houses while this house lies in ruins? Go up to the mountain and bring wood and build the house, and I will take pleasure in it.”',
        'Then Zerubbabel and Jeshua and all the rest of the people obey the words of the prophet Haggai. Haggai, who has the LORD’s message, speaks to the people: “I am with you, says the LORD.”',
        'The LORD stirs up the spirit of Zerubbabel and Jeshua and of all the people. They come and work again on the house of the LORD, and the prophets of God are with them and help them.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'Which prophets speak to the Jews?', options: ['Haggai and Zechariah', 'Jeremiah and Daniel', 'Isaiah and Elijah'] },
        { q: 'What should they bring from the mountain?', options: ['wood', 'stones', 'clay'] },
        { q: 'What does the LORD say through Haggai to the people?', options: ['I am with you.', 'Wait one more year.', 'Go back to Babylon.'] }
      ]
    },
    {
      title: 'The Letter to King Darius',
      ref: 'Ezra 5:3.6.11.13; 6:1–3.6–8',
      text: [
        'At that time Tatnai, the governor of the king, comes to Jerusalem. He asks the elders of the Jews: “Who has commanded you to build this house?”',
        'The elders answer: “We are the servants of the God of heaven and earth. In the first year of Cyrus the king, King Cyrus commanded that this house of God be built.” Tatnai writes about it to King Darius.',
        'Darius has the king’s records searched. At Achmetha, in the palace in the province of the Medes, a roll is found. In it is written: “In the first year of King Cyrus, King Cyrus made a decree that the house of God at Jerusalem be built.”',
        'Darius writes to Tatnai: “Keep far from them. Let them work on the house of God. Pay the costs for them out of the king’s goods, and do not hinder them.”'
      ],
      task: {
        hint: 'The scribes are looking for one particular roll on the shelves. The clues say what it looks like. Tap the roll that fits every clue.',
        rollShelf: {
          rounds: [{ hint: 'Six rolls, two clues. Tap a clue: whatever does not fit goes dark.' }, { hint: 'Twelve rolls, three clues. Now you have to compare on your own.' }]
        }
      },
      questions: [
        { q: 'Who comes to Jerusalem and asks who commanded the building?', options: ['Tatnai, the governor', 'King Darius', 'the prophet Haggai'] },
        { q: 'What is found at Achmetha?', options: ['a roll with the decree of Cyrus', 'a letter from Nebuchadnezzar', 'a chest of gold'] }
      ]
    },
    {
      title: 'The House Is Finished',
      ref: 'Ezra 6:13–16.18–19.22',
      text: [
        'Tatnai and his men do with diligence what Darius has written to them. The elders of the Jews build, and it goes well through the prophesying of the prophets Haggai and Zechariah.',
        'On the third day of the month Adar, in the sixth year of King Darius, the house is finished.',
        'The children of Israel, the priests, the Levites and the others who have come home from Babylon dedicate the house of God with joy. They set the priests and the Levites in their divisions, so that they serve God at Jerusalem, as it is written in the book of Moses.',
        'On the fourteenth day of the first month they keep the Passover. For seven days they keep the feast of unleavened bread with joy; for the LORD has made them joyful and has turned the heart of the king toward them, so that they are strengthened in the work of the house of God.'
      ],
      task: {
        hint: 'Put the missing word into the verse.',
        verse: {
          rounds: [
            { hint: 'Put the missing word into the verse.', parts: ['And kept the feast of unleavened ', ' seven days with joy.'], words: ['bread', 'jars', 'songs'] },
            { hint: 'Now two words are missing.', parts: ['And kept the ', ' of unleavened bread ', ' days with joy.'], words: ['feast', 'seven', 'house', 'fourteen'] }
          ]
        }
      },
      questions: [
        { q: 'In which year of King Darius is the house finished?', options: ['in the sixth year', 'in the first year', 'in the twelfth year'] },
        { q: 'Who has made them joyful?', options: ['the LORD', 'King Darius', 'the prophets'] }
      ]
    }
  ],
  exam: [
    { q: 'How many years until the LORD brings his people back?', options: ['seventy years', 'twelve years', 'forty years'] },
    { q: 'What did the LORD charge Cyrus to do?', options: ['to build him a house at Jerusalem', 'to build a wall around Babylon', 'to count the people of Judah'] },
    { q: 'What do Jeshua and Zerubbabel build in the seventh month?', options: ['the altar of the God of Israel', 'the wall of Jerusalem', 'a house for the king'] },
    { q: 'What can the people not tell apart?', options: ['the shout of joy and the sound of weeping', 'the trumpets and the cymbals', 'the priests and the Levites'] },
    { q: 'What does the LORD say through Haggai to the people?', options: ['I am with you.', 'Wait one more year.', 'Go back to Babylon.'] },
    { q: 'In which year of King Darius is the house finished?', options: ['in the sixth year', 'in the first year', 'in the twelfth year'] }
  ]
}

// the English recordings of the stories (voice Achernar, Gemini): geschichte-NN-en-vK.mp3 (K = version); a stage without a number in this list is read with the voice of the device
const ENGLISH_RECORDING_VERSION: Record<number, number> = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 1, 7: 1, 8: 3, 9: 1 }
heimkehrEn.stages!.forEach((s, i) => {
  const version = ENGLISH_RECORDING_VERSION[i + 1]
  if (version) s.audio = `audio/abenteuer/heimkehr/geschichte-${String(i + 1).padStart(2, '0')}-en-v${version}.mp3`
})
