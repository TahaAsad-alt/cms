/** In-code fallback content for <BadIdeas>. Shown until an editor overrides it in the CMS. */
const A = '/assets/badideas'

const episode = { tag: 'Episode #47', date: 'Sep 28, 2026', title: 'Genomic techniques and gene editing', img: `${A}/thumb.png`, href: '#' }

export const badIdeasDefaults = {
  titleA: 'Saving the world from ',
  titleB: 'bad ideas',
  subtitle: 'The conversation the green movement isn’t having ',
  listenLabel: 'LISTEN ON:',
  platforms: [
    { id: 'youtube', name: 'YouTube', icon: `${A}/icon-youtube.svg`, w: 34, h: 25, href: '#' },
    { id: 'apple', name: 'Apple Podcasts', icon: `${A}/icon-podcasts.svg`, w: 34, h: 24, href: '#' },
    { id: 'spotify', name: 'Spotify', icon: `${A}/icon-spotify.svg`, w: 34, h: 24, href: '#' },
    { id: 'amazon', name: 'Amazon Music', icon: `${A}/icon-amazon.svg`, w: 34, h: 24, href: '#' },
    { id: 'pocketcasts', name: 'Pocket Casts', icon: `${A}/icon-pocketcasts.svg`, w: 24, h: 24, href: '#' },
  ],
  hostPhoto: { src: `${A}/host.png`, alt: 'Michael Shermer' },
  hostText:
    'The Michael Shermer Show is a series of long-form conversations between Dr. Michael Shermer and leading scientists, philosophers, historians, scholars',
  episodes: ['ep1', 'ep2', 'ep3', 'ep4', 'ep5', 'ep6'].map((id) => ({ id, ...episode })),
  cta: { label: 'Explore more Episodes', href: '#', arrowSrc: `${A}/arrow-green.svg` },
}

export type BadIdeasContent = typeof badIdeasDefaults
