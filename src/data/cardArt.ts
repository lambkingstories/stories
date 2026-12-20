/**
 * The painted hero pictures of the adventure cards (paths below `public/`), by the id of the adventure. Every card has two: the front shows
 * the hero at the start of the story, the back the same hero at its end ("before" and "after"). An adventure without pictures shows its
 * medal on the card (and the lamb on its back) until they are painted.
 * (The list is written by `lambking-design/install_karten.py`.)
 */
export interface CardArt {
  front: string
  back: string
}

export const CARD_ART: Record<string, CardArt> = {
  'adam-eva': { front: 'images/abenteuer/adam-eva/karte-vorn.webp', back: 'images/abenteuer/adam-eva/karte-hinten.webp' },
  'babel': { front: 'images/abenteuer/babel/karte-vorn.webp', back: 'images/abenteuer/babel/karte-hinten-v2.webp' },
  'noah': { front: 'images/abenteuer/noah/karte-vorn.webp', back: 'images/abenteuer/noah/karte-hinten.webp' },
  'abraham': { front: 'images/abenteuer/abraham/karte-vorn.webp', back: 'images/abenteuer/abraham/karte-hinten.webp' },
  'jakob': { front: 'images/abenteuer/jakob/karte-vorn.webp', back: 'images/abenteuer/jakob/karte-hinten.webp' },
  'josef': { front: 'images/abenteuer/josef/karte-vorn.webp', back: 'images/abenteuer/josef/karte-hinten.webp' },
  'hiob': { front: 'images/abenteuer/hiob/karte-vorn.webp', back: 'images/abenteuer/hiob/karte-hinten.webp' },
  'mose': { front: 'images/abenteuer/mose/karte-vorn.webp', back: 'images/abenteuer/mose/karte-hinten.webp' },
  'wueste': { front: 'images/abenteuer/wueste/karte-vorn.webp', back: 'images/abenteuer/wueste/karte-hinten.webp' },
  'josua': { front: 'images/abenteuer/josua/karte-vorn.webp', back: 'images/abenteuer/josua/karte-hinten.webp' },
  'gideon': { front: 'images/abenteuer/gideon/karte-vorn.webp', back: 'images/abenteuer/gideon/karte-hinten.webp' },
  'rut': { front: 'images/abenteuer/rut/karte-vorn.webp', back: 'images/abenteuer/rut/karte-hinten.webp' },
  'samuel': { front: 'images/abenteuer/samuel/karte-vorn.webp', back: 'images/abenteuer/samuel/karte-hinten.webp' },
  'david': { front: 'images/abenteuer/david/karte-vorn.webp', back: 'images/abenteuer/david/karte-hinten.webp' },
  'salomo': { front: 'images/abenteuer/salomo/karte-vorn.webp', back: 'images/abenteuer/salomo/karte-hinten.webp' },
  'elia': { front: 'images/abenteuer/elia/karte-vorn.webp', back: 'images/abenteuer/elia/karte-hinten.webp' },
  'elisa': { front: 'images/abenteuer/elisa/karte-vorn.webp', back: 'images/abenteuer/elisa/karte-hinten.webp' },
  'jona': { front: 'images/abenteuer/jona/karte-vorn.webp', back: 'images/abenteuer/jona/karte-hinten.webp' },
  'daniel': { front: 'images/abenteuer/daniel/karte-vorn.webp', back: 'images/abenteuer/daniel/karte-hinten.webp' },
  'heimkehr': { front: 'images/abenteuer/heimkehr/karte-vorn.webp', back: 'images/abenteuer/heimkehr/karte-hinten.webp' },
  'ester': { front: 'images/abenteuer/ester/karte-vorn.webp', back: 'images/abenteuer/ester/karte-hinten.webp' },
  'nehemia': { front: 'images/abenteuer/nehemia/karte-vorn.webp', back: 'images/abenteuer/nehemia/karte-hinten.webp' },
  'propheten': { front: 'images/abenteuer/propheten/karte-vorn.webp', back: 'images/abenteuer/propheten/karte-hinten.webp' },
  'weihnachten': { front: 'images/abenteuer/weihnachten/karte-vorn.webp', back: 'images/abenteuer/weihnachten/karte-hinten.webp' },
  'taufe': { front: 'images/abenteuer/taufe/karte-vorn.webp', back: 'images/abenteuer/taufe/karte-hinten.webp' },
  'freunde': { front: 'images/abenteuer/freunde/karte-vorn.webp', back: 'images/abenteuer/freunde/karte-hinten.webp' },
  'wunder': { front: 'images/abenteuer/wunder/karte-vorn.webp', back: 'images/abenteuer/wunder/karte-hinten.webp' },
  'bergpredigt': { front: 'images/abenteuer/bergpredigt/karte-vorn.webp', back: 'images/abenteuer/bergpredigt/karte-hinten.webp' },
  'simson': { front: 'images/abenteuer/simson/karte-vorn-v7b.webp', back: 'images/abenteuer/simson/karte-hinten-v6.webp' },
  'johannes': { front: 'images/abenteuer/johannes/karte-vorn.webp', back: 'images/abenteuer/johannes/karte-hinten.webp' },
  'hiskia': { front: 'images/abenteuer/hiskia/karte-vorn.webp', back: 'images/abenteuer/hiskia/karte-hinten.webp' },
  'josia': { front: 'images/abenteuer/josia/karte-vorn.webp', back: 'images/abenteuer/josia/karte-hinten.webp' },
  'gleichnisse': { front: 'images/abenteuer/gleichnisse/karte-vorn.webp', back: 'images/abenteuer/gleichnisse/karte-hinten.webp' },
  'heilung': { front: 'images/abenteuer/heilung/karte-vorn.webp', back: 'images/abenteuer/heilung/karte-hinten.webp' },
  'ichbin': { front: 'images/abenteuer/ichbin/karte-vorn.webp', back: 'images/abenteuer/ichbin/karte-hinten.webp' },
  'letztewoche': { front: 'images/abenteuer/letztewoche/karte-vorn.webp', back: 'images/abenteuer/letztewoche/karte-hinten.webp' },
  'offenbarung': { front: 'images/abenteuer/offenbarung/karte-vorn.webp', back: 'images/abenteuer/offenbarung/karte-hinten.webp' },
  'ostern': { front: 'images/abenteuer/ostern/karte-vorn.webp', back: 'images/abenteuer/ostern/karte-hinten.webp' },
  'paulus': { front: 'images/abenteuer/paulus/karte-vorn.webp', back: 'images/abenteuer/paulus/karte-hinten.webp' },
  'paulusrom': { front: 'images/abenteuer/paulusrom/karte-vorn.webp', back: 'images/abenteuer/paulusrom/karte-hinten.webp' },
  'pfingsten': { front: 'images/abenteuer/pfingsten/karte-vorn.webp', back: 'images/abenteuer/pfingsten/karte-hinten.webp' },
  'sohn': { front: 'images/abenteuer/sohn/karte-vorn.webp', back: 'images/abenteuer/sohn/karte-hinten.webp' },
  'zachaeus': { front: 'images/abenteuer/zachaeus/karte-vorn.webp', back: 'images/abenteuer/zachaeus/karte-hinten.webp' }
}
