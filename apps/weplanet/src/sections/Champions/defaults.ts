/** In-code fallback content for <Champions>. Shown until an editor overrides it in the CMS. */
type Tone = 'purple' | 'deep'

type Card = { id: string; title: string; meta: string; img: string; mobileImg?: string; href: string; tone: Tone; lighten: boolean }

const cards: Card[] = [
  { id: 'genes', title: 'Give Genes a Chance', meta: 'Case file · Open letter, 37 Nobel laureates', img: '/assets/champions/card-genes.png', href: '#', tone: 'purple', lighten: true },
  { id: 'dontstop', title: 'Don’t Stop Me Now', meta: 'Case file · Belgium', img: '/assets/champions/card-dontstop.png', mobileImg: '/assets/champions/card-dontstop-mobile.png', href: '#', tone: 'purple', lighten: true },
  { id: 'burgers', title: 'Save Our Burgers', meta: 'Case file', img: '/assets/champions/card-burgers.png', href: '#', tone: 'deep', lighten: false },
]

export const championsDefaults = {
  titleA: 'Science needs ',
  titleB: 'champions',
  lead: "Science, technology, and modern progress need advocates. When a technology loses its social license, its potential to benefit humanity remains locked away. Our mission is to combat misinformation and defend and champion the solutions and science we need to scale up, whether it's in climate, food or ecology.",
  body: "We are committed to fighting both doomerism that paralyzes action and denial that rejects the urgency of the planet's ecological crisis.",
  cta: { label: 'Meet the people', href: '#' },
  cards,
}

export type ChampionsContent = typeof championsDefaults
