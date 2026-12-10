import type { Endpoint } from 'payload'
import { GLOBAL_PATH, type ContentMap, type ContentResponse } from '@cms/protocol'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

/**
 * GET /api/content?site=<slug>&path=/about
 * Public, cacheable delivery API: published page content merged with the site's global content.
 */
export const contentEndpoint: Endpoint = {
  path: '/content',
  method: 'get',
  handler: async (req) => {
    const url = new URL(req.url ?? '', 'http://localhost')
    const slug = url.searchParams.get('site')
    const path = url.searchParams.get('path') || '/'
    if (!slug) return Response.json({ error: 'site is required' }, { status: 400, headers: cors })

    const sites = await req.payload.find({ collection: 'sites', where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true })
    const site = sites.docs[0]
    if (!site) return Response.json({ error: 'unknown site' }, { status: 404, headers: cors })

    const pages = await req.payload.find({
      collection: 'pages',
      where: {
        and: [{ site: { equals: site.id } }, { path: { in: [path, GLOBAL_PATH] } }, { _status: { equals: 'published' } }],
      },
      depth: 0,
      limit: 2,
      draft: false,
      overrideAccess: true,
    })
    const global = pages.docs.find((d) => d.path === GLOBAL_PATH)
    const page = pages.docs.find((d) => d.path === path)
    const content: ContentMap = { ...((global?.content as ContentMap) ?? {}), ...((page?.content as ContentMap) ?? {}) }
    const body: ContentResponse = { site: slug, path, content, updatedAt: page?.updatedAt ?? global?.updatedAt }
    return Response.json(body, {
      headers: { ...cors, 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' },
    })
  },
}
