export type RGBA = { r: number; g: number; b: number; a: number }

export type TagStyle = 'food' | 'energy' | 'climate'

export type Article = {
  id: string
  tag: string
  tagStyle: TagStyle
  title: string
  meta: string
  href: string
  thumb: string
  shadow?: RGBA
  /** colour overlays on the thumbnail */
  tint?: 'green' | 'warm'
}

const articles: Article[] = [
  { id: 'genomic', tag: 'Reboot Food', tagStyle: 'food', title: 'New genomic techniques and gene editing', meta: 'Blog · 8 min read', href: '#', thumb: '/assets/conversations/thumb-1.png', shadow: { r: 0, g: 0.20392157137393951, b: 0.1764705926179886, a: 1 }, tint: 'green' },
  { id: 'taxonomy', tag: 'Energy Abundance', tagStyle: 'energy', title: 'Nuclear energy and the EU taxonomy', meta: 'Press · 4 min read', href: '#', thumb: '/assets/conversations/thumb-2.png', shadow: { r: 0.250980406999588, g: 0.13333334028720856, b: 0.3803921639919281, a: 1 } },
  { id: 'cooking', tag: 'Stop at 2°', tagStyle: 'climate', title: 'Just Stop Cooking: the case for clean cooking', meta: 'Report · 6 min read', href: '#', thumb: '/assets/conversations/thumb-3.png', tint: 'warm' },
  { id: 'genomic-2', tag: 'Reboot Food', tagStyle: 'food', title: 'New genomic techniques and gene editing', meta: 'Blog · 6 min read', href: '#', thumb: '/assets/conversations/thumb-4.png', shadow: { r: 0.42352941632270813, g: 0.35686275362968445, b: 0.6039215922355652, a: 1 }, tint: 'green' },
]

/** In-code fallback content for <Conversations>. Shown until an editor overrides it in the CMS. */
export const conversationsDefaults = {
  titleA: 'The conversations ',
  titleB: 'the green movement isn\'t having',
  intro: 'Position papers, reports, press and podcasts. The science behind every campaign, in plain language.',
  cta: { label: 'Explore the library', href: '#' },
  articles,
  featured: {
    image: { src: '/assets/conversations/featured.png', alt: 'Students raising their hands in a classroom' },
    tag: 'Reboot Food',
    title: 'Reprehenderit in voluptae velit esse cillum dolore nulla pariatur.',
    excerpt: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    meta: 'Report · 6 min read',
    href: '#',
  },
}

export type ConversationsContent = typeof conversationsDefaults
