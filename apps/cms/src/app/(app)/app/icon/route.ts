import sharp from 'sharp'
import { brand } from '../../../../lib/brand'

/**
 * App icon as PNG at any size. The client's logo when one is configured, otherwise a neutral
 * "edit" mark (drawn as shapes, so no fonts are needed on the server).
 */
export async function GET(req: Request) {
  const url = new URL(req.url)
  const size = Math.min(1024, Math.max(32, Number(url.searchParams.get('size')) || 192))
  const maskable = url.searchParams.get('maskable') === '1'
  const radius = maskable ? 0 : Math.round(size * 0.22)

  let png: Buffer | null = null
  if (brand.logoUrl) {
    try {
      const res = await fetch(brand.logoUrl)
      if (res.ok) {
        const logo = await sharp(Buffer.from(await res.arrayBuffer()))
          .resize(Math.round(size * (maskable ? 0.6 : 0.76)), Math.round(size * (maskable ? 0.6 : 0.76)), { fit: 'contain', background: '#ffffff00' })
          .png()
          .toBuffer()
        const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" rx="${radius}" fill="#ffffff"/></svg>`)
        png = await sharp(bg).composite([{ input: logo, gravity: 'center' }]).png().toBuffer()
      }
    } catch {
      png = null
    }
  }
  if (!png) {
    const pad = maskable ? size * 0.18 : size * 0.2
    const k = (size - pad * 2) / 24
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" rx="${radius}" fill="#1c1917"/>
      <g transform="translate(${pad} ${pad}) scale(${k})" fill="none" stroke="#f6f5f2" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M14 6l4 4"/><path d="M13 20h7" stroke="#f59e0b"/>
      </g>
    </svg>`
    png = await sharp(Buffer.from(svg)).png().toBuffer()
  }
  return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } })
}
