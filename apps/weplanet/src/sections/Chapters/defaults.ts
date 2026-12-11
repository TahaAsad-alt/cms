export type Chapter = {
  id: string
  name: string
  href: string
  /** position of the dot on the map, in % of the map box */
  x: number
  y: number
  flag?: string
}

const chapters: Chapter[] = [
  { id: 'alaska', name: 'Alaska', href: '#', x: 4.55, y: 15.81 },
  { id: 'canada', name: 'Canada', href: '#', x: 11.54, y: 21.64 },
  { id: 'usa', name: 'United States', href: '#', x: 19.32, y: 32.01 },
  { id: 'greenland', name: 'Greenland', href: '#', x: 32.02, y: 10.95 },
  { id: 'venezuela', name: 'Venezuela', href: '#', x: 25.82, y: 56.97 },
  { id: 'colombia', name: 'Colombia', href: '#', x: 20.51, y: 62.48 },
  { id: 'ecuador', name: 'Ecuador', href: '#', x: 19.08, y: 65.39 },
  { id: 'bolivia', name: 'Bolivia', href: '#', x: 22.97, y: 71.06 },
  { id: 'brazil', name: 'Brazil', href: '#', x: 28.92, y: 73.01 },
  { id: 'argentina', name: 'Argentina', href: '#', x: 22.73, y: 98.29 },
  { id: 'ghana', name: 'Ghana', href: '#', x: 42.73, y: 48.38 },
  { id: 'nigeria', name: 'Nigeria', href: '#', x: 47.26, y: 46.11 },
  { id: 'kenya', name: 'Kenya', href: '#', x: 58.85, y: 50.16 },
  { id: 'south-africa', name: 'South Africa', href: '#', x: 48.69, y: 72.36 },
  { id: 'germany', name: 'Germany', href: '#', x: 50.67, y: 16.46 },
  { id: 'mongolia', name: 'Mongolia', href: '#', x: 70.6, y: 26.49 },
  { id: 'south-korea', name: 'South Korea', href: '#', x: 80.2, y: 38.33 },
  { id: 'australia', name: 'Australia', href: '#', x: 78.69, y: 77.38, flag: '/assets/chapters/flag-au.png' },
]

/** In-code fallback content for <Chapters>. Shown until an editor overrides it in the CMS. */
export const chaptersDefaults = {
  titleA: 'Our ',
  titleB: 'chapters',
  map: { src: '/assets/chapters/world-map.svg', alt: 'World map' },
  chapters,
  /** chapter that is open when the section first renders */
  initialActive: 'australia',
  linkLabel: 'See our work',
  cta: { label: 'Find Your Chapter', href: '#' },
}

export type ChaptersContent = typeof chaptersDefaults
