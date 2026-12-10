import type { Endpoint } from 'payload'
import type { DiscoveredEntry } from '@cms/protocol'
import { canAccessSite } from '../lib/access'

/**
 * POST /api/registry  { site: id, path, entries }  — called by the visual editor when the site
 * reports the editable elements it renders. Merges new keys so they show up in the CMS (auto-registration).
 * GET /api/registry?site=<id>&path=/  — used by the form view.
 */
export const registryPost: Endpoint = {
  path: '/registry',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'unauthorized' }, { status: 401 })
    const body = (await req.json?.()) as { site: string | number; path: string; entries: DiscoveredEntry[] }
    if (!body?.site || !body.path || !Array.isArray(body.entries)) return Response.json({ error: 'bad request' }, { status: 400 })
    if (!canAccessSite(req, body.site)) return Response.json({ error: 'forbidden' }, { status: 403 })

    const existing = await req.payload.find({
      collection: 'registries',
      where: { and: [{ site: { equals: body.site } }, { path: { equals: body.path } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc = existing.docs[0]
    const byKey = new Map<string, DiscoveredEntry>(((doc?.entries as DiscoveredEntry[]) ?? []).map((e) => [e.key, e]))
    let changed = !doc
    for (const e of body.entries.slice(0, 5000)) {
      const prev = byKey.get(e.key)
      if (!prev || JSON.stringify(prev) !== JSON.stringify(e)) {
        byKey.set(e.key, e)
        changed = true
      }
    }
    if (!changed) return Response.json({ ok: true, count: byKey.size })
    const entries = [...byKey.values()]
    if (doc) await req.payload.update({ collection: 'registries', id: doc.id, data: { entries }, overrideAccess: true })
    else await req.payload.create({ collection: 'registries', data: { site: body.site as number, path: body.path, entries }, overrideAccess: true })
    return Response.json({ ok: true, count: entries.length })
  },
}

export const registryGet: Endpoint = {
  path: '/registry',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'unauthorized' }, { status: 401 })
    const url = new URL(req.url ?? '', 'http://localhost')
    const site = url.searchParams.get('site')
    const path = url.searchParams.get('path') || '/'
    if (!site || !canAccessSite(req, site)) return Response.json({ error: 'forbidden' }, { status: 403 })
    const res = await req.payload.find({
      collection: 'registries',
      where: { and: [{ site: { equals: site } }, { path: { equals: path } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    return Response.json({ entries: res.docs[0]?.entries ?? [] })
  },
}
