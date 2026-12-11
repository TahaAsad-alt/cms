/** In-code fallback content for <Ticker>. Shown until an editor overrides it in the CMS. */
export const tickerDefaults = {
  items: [
    { id: 'campaigns', num: '72+', label: 'Campaigns' },
    { id: 'reports', num: 'XX', label: 'Reports' },
    { id: 'scientists', num: '75+', label: 'Scientists engaged' },
    { id: 'chapters', num: 'XX', label: 'Active chapter countries' },
    { id: 'media', num: 'XX', label: 'Media mentions' },
    { id: 'petition', num: '754,060', label: 'Petition signatures' },
  ],
}

export type TickerContent = typeof tickerDefaults
