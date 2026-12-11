export type Pane = {
  id: string
  num: string
  titleA: string
  titleB: string
  subtitle?: string
  body: string
  cta: string
  href: string
  /** generated background: gradient glow under a noise grain (CSS background value) */
  glow: string
  bgColor: string
  bgOpacity: number
  bgOverlay: boolean
  cutout: string
  cutoutAlt: string
}

const panes: Pane[] = [
  {
    id: 'energy',
    num: '01 / 03',
    titleA: 'Energy',
    titleB: 'Abundance',
    body:
      '<p>Energy is the lifeblood of modern societies. To defossilize industry, power our heatpumps, electric cars, YouTube, Netflix, who knows how many data centres, and take carbon out of the air… we need clean power.</p>' +
      '<p><strong>We need energy abundance.</strong></p>' +
      '<p>Scarcity keeps energy expensive, stalls climate progress and leaves billions locked out of modern life. We can’t decarbonize by asking people to use less.</p>' +
      '<p><strong>Yet we’re still in a tug of war between nuclear and renewables, letting fossils fill the gap…</strong></p>',
    cta: 'Read more',
    href: '#',
    glow: 'linear-gradient(90deg, #a57df6 0%, #9e78ec 45%, #9770e3 100%)',
    bgColor: '#b18dff',
    bgOpacity: 1,
    bgOverlay: false,
    cutout: '/assets/panes/energy-cutout.png',
    cutoutAlt: 'Nuclear power plant cooling tower',
  },
  {
    id: 'food',
    num: '02 / 03',
    titleA: 'Reboot',
    titleB: 'Food',
    body:
      '<p>Food is how we shape the planet. Farming already covers half of the habitable land on Earth, and we will need to feed billions more people in the decades ahead.</p>' +
      '<p><strong>We need to reboot food.</strong></p>' +
      '<p>Science and innovation can help us grow more on less land, cut emissions and give space back to nature.</p>' +
      '<p><strong>Yet fear of new technologies keeps the best tools locked away…</strong></p>',
    cta: 'Read more',
    href: '#',
    glow: 'linear-gradient(90deg, #00664c 0%, #097c64 50%, #077860 100%)',
    bgColor: '#016c53',
    bgOpacity: 0.7,
    bgOverlay: true,
    cutout: '/assets/panes/food-cutout.png',
    cutoutAlt: 'Fruit tree',
  },
  {
    id: 'climate',
    num: '03 / 03',
    titleA: 'Stop',
    titleB: 'at 2°',
    subtitle: 'Stabilize Climate',
    body:
      '<p>Every tenth of a degree matters. Holding warming below 2° means cutting emissions fast while protecting the people and ecosystems most at risk.</p>' +
      '<p><strong>We need to stabilize the climate.</strong></p>' +
      '<p>That takes every clean technology we have, deployed at speed and at scale, not ideological fights over which ones are allowed.</p>' +
      '<p><strong>Yet the climate debate is still stuck on slogans instead of solutions…</strong></p>',
    cta: 'Read more',
    href: '#',
    glow: 'linear-gradient(90deg, #d34639 0%, #d74c42 50%, #d4483f 100%)',
    bgColor: '#e05a4e',
    bgOpacity: 0.8,
    bgOverlay: true,
    cutout: '/assets/panes/climate-cutout.png',
    cutoutAlt: 'Cracked, overheated Earth',
  },
]

/** In-code fallback content for <Panes>. Shown until an editor overrides it in the CMS. */
export const panesDefaults = {
  items: panes,
  expandLabel: 'Expand',
}

export type PanesContent = typeof panesDefaults
