/** In-code fallback content for <Join>. Shown until an editor overrides it in the CMS. */
const A = '/assets/join'

export const joinDefaults = {
  titleA: 'Want to support us? ',
  titleB: 'Become an advocate? ',
  titleC: 'Have questions for us? ',
  ctaJoin: { label: 'Join the movement', href: '#', arrowSrc: `${A}/arrow-coral.svg` },
  ctaDonate: { label: 'Donate', href: '#', arrowSrc: `${A}/arrow-cream.svg` },
  links: [
    { id: 'partner', label: 'Partner with us', href: '#' },
    { id: 'chapter', label: 'Find a chapter', href: '#' },
    { id: 'newsletter', label: 'Get the newsletter', href: '#' },
  ],
  crowd: { src: `${A}/crowd.png`, alt: 'WePlanet supporters holding campaign signs' },
}

export type JoinContent = typeof joinDefaults
