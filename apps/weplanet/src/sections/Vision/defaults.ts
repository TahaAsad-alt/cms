/** In-code fallback content for <Vision>. Shown until an editor overrides it in the CMS. */
const A = '/assets/vision'

export const visionDefaults = {
  titleA: 'Our ',
  titleB: 'Vision',
  pillar1Title: 'Liberate Nature',
  pillar1Body:
    'Abundant clean energy, modern agriculture and the fight against global poverty lay the foundations for giving land back to nature.',
  pillar2Title: 'Elevate Humanity',
  pillar2Body: 'Prosperity for 10 billion people, and more room for nature. We can have both, with science and innovation.',
  photo: { src: `${A}/figure.png`, alt: 'WePlanet speakers on stage' },
  cta: { label: 'Go to our FAQ', href: '#', arrowSrc: `${A}/arrow-cream.svg` },
}

export type VisionContent = typeof visionDefaults
