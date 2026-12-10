import type { PayloadRequest } from 'payload'

/** Tell the site to refresh after a publish (e.g. Next.js revalidateTag). Never throws. */
export async function revalidateSite(req: PayloadRequest, siteRef: unknown, path: string) {
  try {
    const siteId = typeof siteRef === 'object' && siteRef ? (siteRef as { id: string | number }).id : (siteRef as string | number)
    const site = await req.payload.findByID({ collection: 'sites', id: siteId, depth: 0, overrideAccess: true })
    if (!site?.revalidateUrl) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 5000)
    const res = await fetch(site.revalidateUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-cms-secret': site.revalidateSecret ?? '' },
      body: JSON.stringify({ site: site.slug, path }),
      signal: ctrl.signal,
    })
    clearTimeout(timer)
    req.payload.logger.info(`revalidate ${site.slug}${path} -> ${res.status}`)
  } catch (err) {
    req.payload.logger.warn(`revalidate failed: ${(err as Error).message}`)
  }
}
