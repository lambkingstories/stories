/**
 * English texts of the adventure "Josiah: The Book in the House of the LORD" (7 to 10 years): the same shape as `../josia.ts`, only the words. Laid over the German data by `localize()`; the right answer is the first option,
 * exactly as in the German data. Names and wording follow the public-domain King James Version (2 Kings 22-23, 2 Chronicles 34-35); the stories are retold in our own words.
 * The source as a readable file: D:/Claude/Abenteuer-Josia/ENGLISCH. Generated from the readable file by D:/Claude/Abenteuer-Josia/tools/bauen_josia.py (do not change by hand).
 */
import type { Journey } from '@/types/adventure'
import type { TextOverlay } from '../localize'

export const josiaEn: TextOverlay<Journey> = {
  title: 'Josiah: The Book in the House of the LORD',
  subtitle: 'From the child on the throne to the great Passover',
  gift: { title: 'The Book in the House of the LORD' },
  stages: [
    {
      title: 'A Child Becomes King',
      ref: '2 Kings 22:1–2; 2 Chronicles 34:3',
      text: [
        'Josiah is eight years old when he becomes king. His mother’s name is Jedidah. For thirty-one years he reigns as king in Jerusalem.',
        'Josiah does what is right in the sight of the LORD. He walks in all the way of his forefather David and turns aside neither to the right hand nor to the left.',
        'In the eighth year since he became king, Josiah is still young. Then he begins to seek the God of his forefather David.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'How old is Josiah when he becomes king?', options: ['eight years', 'twelve years', 'twenty-five years'] },
        { q: 'How many years does Josiah reign in Jerusalem?', options: ['thirty-one years', 'twenty-nine years', 'eight years'] },
        { q: 'Whom does Josiah begin to seek?', options: ['the God of his forefather David', 'the king of Assyria', 'the prophet Isaiah'] }
      ]
    },
    {
      title: 'The House of the LORD Is Repaired',
      ref: '2 Kings 22:3–7; 2 Chronicles 34:12',
      text: [
        'In the eighteenth year since Josiah became king, he sends Shaphan the scribe to the house of the LORD. “Go up to Hilkiah the high priest,” says the king. “Let him count the money that the keepers of the door have gathered from the people. It goes to the workmen who have the oversight of the house of the LORD.',
        '“They give it to the carpenters, the builders and the masons, and to those who buy timber and hewn stone. For the house needs mending, and they shall repair it.”',
        'The king asks no reckoning of them, for they deal faithfully. The men work on the house. Over them are set Levites to set the work forward, and other Levites who have skill with instruments of music.'
      ],
      task: {
        hint: 'The wall has a gap. Lay the pieces into it. No joint may lie exactly above another joint.',
        wallwork: {
          rounds: [{ hint: 'Three pieces, one gap.' }, { hint: 'Four pieces. Now there are joints above and below.' }]
        }
      },
      questions: [
        { q: 'Whom does the king send to the house of the LORD?', options: ['the scribe Shaphan', 'a runner from Judah', 'the prophet Jeremiah'] },
        { q: 'What do the men buy with the money?', options: ['timber and hewn stone', 'bread and wine', 'sheep and oxen'] }
      ]
    },
    {
      title: 'The Book in the House of the LORD',
      ref: '2 Kings 22:8–10; 2 Chronicles 34:14',
      text: [
        'When the money is brought out that was brought into the house of the LORD, Hilkiah the high priest finds a book of the law of the LORD given by Moses.',
        'Hilkiah says to Shaphan the scribe, “I have found the book of the law in the house of the LORD.” He gives the book to Shaphan, and Shaphan reads it.',
        'Shaphan goes to the king and brings him word: “Your servants have gathered the money that was found in the house, and have delivered it into the hand of those who do the work, who have the oversight of the house of the LORD.”',
        'Then Shaphan says, “Hilkiah the priest has given me a book.” And Shaphan reads it before the king.'
      ],
      task: {
        hint: 'The money is taken out. Tap a little bag. It goes out where its loop points, if nothing is in the way.',
        moneyOut: {
          rounds: [{ hint: 'Eleven little bags lie in the chest.' }, { hint: 'Sixteen pieces, flat baskets too.' }]
        }
      },
      questions: [
        { q: 'Who finds the book?', options: ['Hilkiah the high priest', 'Shaphan the scribe', 'King Josiah'] },
        { q: 'Who reads the book before the king?', options: ['Shaphan', 'Hilkiah', 'Josiah'] }
      ]
    },
    {
      title: 'The King Tears His Clothes',
      ref: '2 Kings 22:11–13',
      text: [
        'When the king hears the words of the book of the law, he tears his clothes.',
        'Then he commands Hilkiah the priest, Shaphan the scribe and three other men: “Go, inquire of the LORD for me, and for the people, and for all Judah, concerning the words of this book that has been found.',
        '“For great is the wrath of the LORD that is kindled against us, because our fathers have not listened to the words of this book, to do all that is written in it.”'
      ],
      task: { hint: 'This stage is serious. Listen well and answer the questions.' },
      questions: [
        { q: 'What does the king do when he hears the words of the book of the law?', options: ['He tears his clothes.', 'He runs out of the house.', 'He writes a letter.'] },
        { q: 'Whom are the men to ask?', options: ['the LORD', 'the scribe', 'all the people'] },
        { q: 'What have the fathers not done?', options: ['They have not listened to the words of this book.', 'They have not built the house.', 'They have not asked the king.'] }
      ]
    },
    {
      title: 'Huldah the Prophetess',
      ref: '2 Kings 22:14–20',
      text: [
        'Hilkiah, Shaphan and the three other men go to Huldah the prophetess. She lives in Jerusalem, in the second part of the city. The men talk with her.',
        'Huldah speaks: “Thus says the LORD God of Israel: I will bring evil upon this place and upon its people. For they have forsaken me and burned incense to other gods.',
        'But tell the king of Judah, who sent you: Your heart was tender, and you humbled yourself before the LORD. You tore your clothes and wept before me. Therefore I have heard you, says the LORD.',
        'I will gather you to your fathers, and you shall be gathered into your grave in peace.” And the men bring the king word again.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'To whom do the men go?', options: ['to Huldah the prophetess', 'to the prophet Isaiah', 'to Shaphan the scribe'] },
        { q: 'Where does Huldah live?', options: ['in Jerusalem', 'in Egypt', 'in Nineveh'] },
        { q: 'What has the king done, says the LORD?', options: ['He has torn his clothes and wept.', 'He has built a new house.', 'He has given much silver.'] }
      ]
    },
    {
      title: 'Everyone Hears the Book',
      ref: '2 Kings 23:1–3',
      text: [
        'The king sends, and all the elders of Judah and of Jerusalem gather to him. Then he goes up into the house of the LORD. All the men of Judah go with him, and all the inhabitants of Jerusalem, the priests, the prophets and all the people, both small and great.',
        'The king reads in their ears all the words of the book of the covenant that was found in the house of the LORD.',
        'Then he stands by the pillar and makes a covenant before the LORD: they shall walk after the LORD and keep his commandments with all their heart and all their soul, and do what is written in this book. And all the people stand to the covenant.'
      ],
      task: {
        hint: 'Put the missing word into the verse.',
        verse: {
          rounds: [
            { hint: 'Put the missing word into the verse.', parts: ['And he read in their ears all the words of the ', ' of the covenant which was found in the house of the LORD.'], words: ['book', 'letter', 'song'] },
            { hint: 'Now two words are missing.', parts: ['And he read in their ears all the ', ' of the book of the covenant which was ', ' in the house of the LORD.'], words: ['words', 'found', 'songs', 'lost'] }
          ]
        }
      },
      questions: [
        { q: 'Who comes to the house of the LORD?', options: ['all the people, small and great', 'only the priests', 'only the elders'] },
        { q: 'What does the king do by the pillar?', options: ['He makes a covenant with the LORD.', 'He gathers money.', 'He keeps a feast.'] }
      ]
    },
    {
      title: 'The House Is Cleared',
      ref: '2 Kings 23:4, 12; 2 Chronicles 34:5',
      text: [
        'The king commands Hilkiah the high priest, the priests next to him and the keepers of the door: they shall bring out of the temple of the LORD all the vessels that were made for Baal and for other gods.',
        'The priests and the keepers carry the vessels out of the house of the LORD, out before the city of Jerusalem.',
        'The altars that Manasseh made in the two courts of the house of the LORD the king breaks down too.',
        'So Josiah cleanses Judah and Jerusalem.'
      ],
      task: { hint: 'Listen well and answer the questions.' },
      questions: [
        { q: 'What are the priests to bring out of the house of the LORD?', options: ['the vessels made for Baal and for other gods', 'the book of the covenant', 'the money of the workmen'] },
        { q: 'Where do they carry the vessels?', options: ['out before the city of Jerusalem', 'up to Mount Zion', 'into the king’s house'] },
        { q: 'What does the king break down?', options: ['the altars that Manasseh made in the two courts', 'the wall of the city', 'the houses of the overseers'] }
      ]
    },
    {
      title: 'The Great Passover',
      ref: '2 Kings 23:21–23, 25; 2 Chronicles 35:2, 15, 17',
      text: [
        'The king commands all the people: “Keep the Passover to the LORD your God, as it is written in this book of the covenant.”',
        'Josiah sets the priests in their charges and encourages them to the service of the house of the LORD. The singers stand in their place, and the porters wait at every gate. The children of Israel who are present keep the Passover at that time, and the feast of unleavened bread seven days.',
        'There has not been such a Passover kept from the days of the judges, nor in all the days of the kings. In the eighteenth year of King Josiah this Passover is kept to the LORD in Jerusalem.',
        'Like unto Josiah there was no king before him, that turned to the LORD with all his heart, and with all his soul, and with all his might, according to all the law of Moses.'
      ],
      task: {
        hint: 'The feast is being laid. Put one kind on every place. In every row and every column each kind may stand only once.',
        feastTable: {
          foods: [{ label: 'flat bread' }, { label: 'olives' }, { label: 'jug' }, { label: 'herbs' }],
          rounds: [{ hint: 'Three kinds: bread, olives and a jug.' }, { hint: 'Four kinds: the herbs as well.' }]
        }
      },
      questions: [
        { q: 'What does the king command the people?', options: ['Keep the Passover to the LORD.', 'Build a new wall.', 'Bring me silver.'] },
        { q: 'In which year of King Josiah is this Passover kept?', options: ['in the eighteenth year', 'in the first year', 'in the twelfth year'] }
      ]
    }
  ],
  exam: [
    { q: 'How old is Josiah when he becomes king?', options: ['eight years', 'twelve years', 'twenty-five years'] },
    { q: 'Who finds the book?', options: ['Hilkiah the high priest', 'Shaphan the scribe', 'King Josiah'] },
    { q: 'What does the king do when he hears the words of the book of the law?', options: ['He tears his clothes.', 'He runs out of the house.', 'He writes a letter.'] },
    { q: 'To whom do the men go?', options: ['to Huldah the prophetess', 'to the prophet Isaiah', 'to Shaphan the scribe'] },
    { q: 'Who comes to the house of the LORD?', options: ['all the people, small and great', 'only the priests', 'only the elders'] },
    { q: 'What does the king command the people?', options: ['Keep the Passover to the LORD.', 'Build a new wall.', 'Bring me silver.'] }
  ]
}

// the English recordings of the stories (voice Achernar, Gemini): geschichte-NN-en-vK.mp3 (K = version); a stage without a number in this list is read with the voice of the device
const ENGLISH_RECORDING_VERSION: Record<number, number> = { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 2 }
josiaEn.stages!.forEach((s, i) => {
  const version = ENGLISH_RECORDING_VERSION[i + 1]
  if (version) s.audio = `audio/abenteuer/josia/geschichte-${String(i + 1).padStart(2, '0')}-en-v${version}.mp3`
})
