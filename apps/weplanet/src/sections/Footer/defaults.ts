/** In-code fallback content for <Footer>. Shown until an editor overrides it in the CMS. */
const A = '/assets/footer'

export const footerDefaults = {
  logo: { src: `${A}/logo.svg`, alt: 'WePlanet' },
  tagline: 'A global grassroots movement of scientists and citizens campaigning for scalable, science-backed solutions.',
  socials: [
    { id: 'youtube', name: 'YouTube', icon: `${A}/social-0.svg`, href: '#' },
    { id: 'linkedin', name: 'LinkedIn', icon: `${A}/social-1.svg`, href: '#' },
    { id: 'facebook', name: 'Facebook', icon: `${A}/social-2.svg`, href: '#' },
    { id: 'instagram', name: 'Instagram', icon: `${A}/social-3.svg`, href: '#' },
    { id: 'x', name: 'X', icon: `${A}/social-4.svg`, href: '#' },
    { id: 'tiktok', name: 'TikTok', icon: `${A}/social-5.svg`, href: '#' },
  ],
  columns: [
    {
      id: 'explore',
      title: 'Explore',
      links: [
        { id: 'missions', label: 'Missions', href: '#' },
        { id: 'campaigns', label: 'Campaigns', href: '#' },
        { id: 'impact', label: 'Impact', href: '#' },
        { id: 'library', label: 'Library', href: '#' },
      ],
    },
    {
      id: 'about',
      title: 'About',
      links: [
        { id: 'who-we-are', label: 'Who we are', href: '#' },
        { id: 'chapters', label: 'Chapters', href: '#' },
        { id: 'people', label: 'People', href: '#' },
        { id: 'work-with-us', label: 'Work with us', href: '#' },
      ],
    },
    {
      id: 'involved',
      title: 'Get involved',
      links: [
        { id: 'join', label: 'Join', href: '#' },
        { id: 'donate', label: 'Donate', href: '#' },
        { id: 'for-foundations', label: 'For foundations', href: '#' },
      ],
    },
  ],
  newsletterTitle: 'Join the movement',
  newsletterText: 'Join the optimistic environmentalists the planet needs.',
  newsletterPlaceholder: 'Your email',
  newsletterThanks: 'Thanks for joining!',
  copyright: '© 2026 WePlanet',
  legal: [
    { id: 'privacy-policy', label: 'Privacy policy', href: '#' },
    { id: 'cookie-policy', label: 'Cookie policy', href: '#' },
    { id: 'transparency', label: 'Transparency', href: '#' },
    { id: 'statutes', label: 'Statutes', href: '#' },
    { id: 'press-corner', label: 'Press corner', href: '#' },
  ],
  langCurrent: { label: 'English', href: '#' },
  langOther: { label: 'Nederlands', href: '#' },
}

export type FooterContent = typeof footerDefaults
