import { brand } from '../../../../lib/brand'

/** Install details for phones and computers ("Add to Home Screen"). */
export function GET() {
  return Response.json(
    {
      name: brand.name,
      short_name: brand.name.length > 12 ? brand.name.split(/\s+/)[0] : brand.name,
      description: `Edit your website with ${brand.name}`,
      id: '/app',
      start_url: '/app',
      scope: '/app',
      display: 'standalone',
      orientation: 'any',
      background_color: '#f6f5f2',
      theme_color: '#f6f5f2',
      categories: ['productivity', 'business'],
      icons: [
        { src: '/app/icon?size=192', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/app/icon?size=512', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/app/icon?size=512&maskable=1', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Pages', url: '/app/pages' },
        { name: 'Photos', url: '/app/photos' },
      ],
    },
    { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=3600' } },
  )
}
