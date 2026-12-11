/** In-code fallback content for <Header>. Shown until an editor overrides it in the CMS. */
export const headerDefaults = {
  menuLabel: 'Menu',
  logo: { src: '/assets/header/logo-word.svg', alt: 'WePlanet' },
  langEn: { label: 'EN', href: '#' },
  langNl: { label: 'NL', href: '#' },
  cta: { label: 'Donate', href: '#' },
  nav: [
    { id: 'missions', label: 'Our missions', href: '#' },
    { id: 'campaigns', label: 'Campaigns', href: '#' },
    { id: 'chapters', label: 'Chapters', href: '#' },
    { id: 'reports', label: 'Reports', href: '#' },
    { id: 'about', label: 'About us', href: '#' },
    { id: 'involved', label: 'Get involved', href: '#' },
  ],
}

export type HeaderContent = typeof headerDefaults
