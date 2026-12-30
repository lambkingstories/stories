/**
 * "Lamby sagt Danke": the sponsors of Lamby (Anton 29.12.2026). Each one has a logo that can be tapped (last slide of the start page, page `/app/danke`) and a small page of
 * its own. It is a thank-you, no advertising: no prices, no offers, no opening hours and no link to the sponsor. The word "Sponsor" is always there, so that it is plain that
 * money was given. To add one: a square logo in `public/images/sponsors/` (at least 512 px, with permission) and an entry here. While the list is empty nothing is shown.
 */
type L3 = Record<'de' | 'en' | 'es', string>

export interface Sponsor {
  id: string
  name: string
  /** Path inside `public/`, square. */
  logo: string
  /** The main sponsor (stands first). */
  main?: boolean
  /** Who that is, in two or three short sentences for children. */
  who: L3
  /** What became possible, with thanks. Only what is true. */
  thanks: L3
}

export const sponsors: Sponsor[] = [
  {
    id: 'vera-bike',
    name: 'VERA-BIKE',
    logo: 'images/sponsors/vera-bike.webp',
    main: true,
    who: {
      de: 'VERA-BIKE ist ein Fahrradladen. Das Team verteilt Essen an Menschen, die wenig haben, und erzählt von Jesus.',
      en: 'VERA-BIKE is a bicycle shop. The team gives food to people who have little and tells them about Jesus.',
      es: 'VERA-BIKE es una tienda de bicicletas. El equipo reparte comida a personas que tienen poco y les habla de Jesús.'
    },
    thanks: {
      de: 'VERA-BIKE hat die Lamby-App bis jetzt finanziert. So konnten wir sie bauen. Herzlichen Dank!',
      en: 'VERA-BIKE has paid for the Lamby app so far. That is how we could build it. Thank you so much!',
      es: 'VERA-BIKE ha financiado la app de Lamby hasta ahora. Así pudimos crearla. ¡Muchas gracias!'
    }
  },
  {
    id: 'reach-kids',
    name: 'REACH Kids',
    logo: 'images/sponsors/reach-kids.webp',
    who: {
      de: 'REACH Kids ist ein christliches Angebot für Kinder in Trossingen. Beim Kinderfrühstück und im Bibelkreis lernen Kinder Jesus kennen.',
      en: 'REACH Kids is a Christian children’s ministry in Trossingen, Germany. At kids’ breakfasts and in the Bible club, children get to know Jesus.',
      es: 'REACH Kids es un ministerio cristiano para niños en Trossingen, Alemania. En el desayuno infantil y en el club bíblico, los niños conocen a Jesús.'
    },
    thanks: {
      de: 'REACH Kids hilft als Sponsor mit, dass es mit Lamby weitergeht. Herzlichen Dank!',
      en: 'As a sponsor, REACH Kids helps keep Lamby going. Thank you so much!',
      es: 'Como patrocinador, REACH Kids ayuda a que Lamby siga adelante. ¡Muchas gracias!'
    }
  }
]
