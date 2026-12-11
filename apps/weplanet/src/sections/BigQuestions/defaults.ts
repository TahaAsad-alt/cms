export type RGBA = { r: number; g: number; b: number; a: number }

const SHADOW_GREEN: RGBA = { r: 0.003921568859368563, g: 0.42352941632270813, b: 0.32549020648002625, a: 1 }
const SHADOW_DEEP_GREEN: RGBA = { r: 0, g: 0.20392157137393951, b: 0.1764705926179886, a: 1 }
const SHADOW_PURPLE: RGBA = { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 }

export type Card = {
  id: string
  tag: string
  title: string
  mission: string
  kind: string
  body: string
  cta: string
  href: string
  img: string
  imgPos?: string
  /** duotone shadow colour; undefined = full-colour photo */
  shadow?: RGBA
  bg: string
  accent: string
  button: string
  buttonText: string
}

const BODY = 'Science-led conversations about the future of food. We believe modern humanity and nature.'

const cards: Card[] = [
  { id: 'krilling', tag: '#StopTheKrilling', title: 'Stop the Krilling', mission: 'Stop at 2°', kind: 'Live', body: BODY, cta: 'Read more', href: '#', img: '/assets/questions/krill.png', imgPos: '0% 50%', shadow: SHADOW_GREEN, bg: '#00342d', accent: '#73e491', button: '#016c53', buttonText: '#fffcf5' },
  { id: 'genes', tag: '#GiveGenesAChance', title: 'Give Genes a Chance', mission: 'Energy abundance', kind: 'Petition', body: BODY, cta: 'Read more', href: '#', img: '/assets/questions/genes.png', shadow: SHADOW_PURPLE, bg: '#1d023c', accent: '#b18dff', button: '#b18dff', buttonText: '#fffcf5' },
  { id: 'waste', tag: '#WhatAWaste', title: 'What a Waste', mission: 'Petition', kind: 'Open letter', body: BODY, cta: 'Read more', href: '#', img: '/assets/questions/waste.png', bg: '#260d17', accent: '#e05a4e', button: '#e05a4e', buttonText: '#fffcf5' },
  { id: 'dontstop', tag: '#Don’tStopMeNnow', title: 'Don’t Stop Me now', mission: 'Energy Abundance', kind: 'Event', body: BODY, cta: 'Read more', href: '#', img: '/assets/questions/dontstop.png', shadow: SHADOW_PURPLE, bg: '#351a50', accent: '#b18dff', button: '#b18dff', buttonText: '#fffcf5' },
  { id: 'rebootfood', tag: '#Reboot Food', title: 'Reboot Food', mission: 'Reboot Food', kind: 'Open letter', body: BODY, cta: 'Read more', href: '#', img: '/assets/questions/food.png', shadow: SHADOW_DEEP_GREEN, bg: '#002815', accent: '#73e491', button: '#016c53', buttonText: '#fffcf5' },
]

/** In-code fallback content for <BigQuestions>. Shown until an editor overrides it in the CMS. */
export const bigQuestionsDefaults = {
  titleA: 'Big questions.',
  titleB: 'Collective action.',
  cards,
  find: {
    eyebrow: 'More ways to take part',
    title: 'Find a campaign that matters to you.',
    body: 'Browse campaigns, petition and events across our network.',
    cta: { label: 'View all campaigns', href: '#' },
  },
}

export type BigQuestionsContent = typeof bigQuestionsDefaults
