import type { CSSProperties } from 'react'

/** In-code fallback content for <Media>. Shown until an editor overrides it in the CMS. */
const A = '/assets/media'

export type MediaLogo = {
  id: string
  name: string
  img: string
  href: string
  /** logo box size from the design */
  w: number
  h: number
  /** crop of the padded source png inside the box (percentages from Figma); omitted = contain */
  crop?: CSSProperties
  quote?: string
}

const logos: MediaLogo[] = [
  { id: 'nyt', name: 'The New York Times', img: `${A}/logo-0.png`, href: '#', w: 89, h: 67, quote: '' },
  { id: 'reuters', name: 'Reuters', img: `${A}/logo-1.png`, href: '#', w: 90, h: 50, quote: '“Give genes a chance”' },
  { id: 'times', name: 'The Times', img: `${A}/logo-2.png`, href: '#', w: 101, h: 50, crop: { width: '104.35%', height: '158.82%', left: '-1.94%', top: '-29.41%' }, quote: '“Give genes a chance”' },
  { id: 'telegraph', name: 'The Telegraph', img: `${A}/logo-3.png`, href: '#', w: 122, h: 50, crop: { width: '85.81%', height: '117.39%', left: '7.69%', top: '-8.7%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'lepoint', name: 'Le Point', img: `${A}/logo-4.png`, href: '#', w: 114, h: 48, crop: { width: '96.1%', height: '127.11%', left: '1.95%', top: '10.55%' }, quote: '“UK may ban veggie ‘burger’ and ‘sausage’ labels under EU trade deal”' },
  { id: 'svd', name: 'SvD', img: `${A}/logo-5.png`, href: '#', w: 109, h: 49, crop: { width: '61.16%', height: '102.04%', left: '19.72%', top: '16.33%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'euractiv', name: 'Euractiv', img: `${A}/logo-6.png`, href: '#', w: 125, h: 44, crop: { width: '94.66%', height: '151.52%', left: '3.59%', top: '3.03%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
  { id: 'press', name: 'Press', img: `${A}/logo-7.png`, href: '#', w: 128, h: 49, crop: { width: '92.69%', height: '136.05%', left: '1.57%', top: '12.93%' }, quote: '“Pot Noodle faces EU ‘flavour’ ban”' },
]

export const mediaDefaults = {
  titleA: 'WePlanet',
  titleB: 'in the media.',
  body: 'WePlanet’s campaigns and thought leaders in the news. Journalists come to us for evidence, data and people who can speak to it.',
  logos,
}

export type MediaContent = typeof mediaDefaults
