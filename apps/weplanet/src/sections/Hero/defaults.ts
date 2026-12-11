/** In-code fallback content for <Hero>. Shown until an editor overrides it in the CMS. */
export const heroDefaults = {
  background: { src: '/assets/hero/hero-bg.png', mobileSrc: '/assets/hero/hero-bg-mobile.png', alt: '' },
  titleA: 'Defending the science we need ',
  titleB: 'to save our planet',
  body: '<p>WePlanet is a global network of citizens and scientists championing abundant energy, rewilding, new food technologies, and pragmatic, data-driven environmentalism.</p><p>We believe modern humanity and nature can flourish together.</p>',
  cta: { label: 'Join the movement', href: '#' },
  film: {
    thumb: '/assets/hero/film-thumb.png',
    title: 'WePlanet in 90 seconds',
    meta: 'Watch the film · 1:30',
    href: '#',
  },
}

export type HeroContent = typeof heroDefaults
