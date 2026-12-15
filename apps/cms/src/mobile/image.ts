/**
 * Phone photos are often 4–12 MB: too big for the upload limit and slow on the website.
 * Shrink them in the browser before uploading (longest side 2560 px, good-quality JPEG or WebP).
 * GIFs and SVGs, and photos that are already small, are uploaded unchanged.
 */
const MAX_SIDE = 2560
const KEEP_BELOW = 1.5 * 1024 * 1024
export const MAX_UPLOAD = 4 * 1024 * 1024

export async function optimiseImage(file: File): Promise<{ blob: Blob; name: string }> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) return { blob: file, name: file.name }
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  } catch {
    return { blob: file, name: file.name } // the browser can't read it (e.g. HEIC on desktop): let the server try
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= KEEP_BELOW) {
    bitmap.close()
    return { blob: file, name: file.name }
  }
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return { blob: file, name: file.name }
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  // PNGs may have transparency: keep it with WebP; photos become JPEG
  const transparent = /png|webp/i.test(file.type)
  const type = transparent ? 'image/webp' : 'image/jpeg'
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85))
  if (!blob || blob.size >= file.size) return { blob: file, name: file.name }
  const name = file.name.replace(/\.[^.]+$/, '') + (transparent ? '.webp' : '.jpg')
  return { blob, name }
}

/** "IMG_2041.jpg" -> "IMG 2041" — a starting point for the description. */
export const altFromName = (name: string) => name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim()

export const formatBytes = (n?: number | null) => (!n ? '—' : n < 1024 * 1024 ? `${Math.round(n / 1024)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
