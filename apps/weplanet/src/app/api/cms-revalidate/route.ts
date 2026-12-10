import { revalidateTag } from 'next/cache'
import { cmsTags } from '@cms/react/server'
import { cms } from '@/lib/cms'

/** Called by the CMS after publishing. */
export async function POST(req: Request) {
  if (req.headers.get('x-cms-secret') !== (process.env.CMS_REVALIDATE_SECRET || '')) {
    return Response.json({ ok: false }, { status: 401 })
  }
  const { path } = (await req.json().catch(() => ({}))) as { path?: string }
  // global content (header/footer) affects every page
  const tags = !path || path === '__global' ? cmsTags(cms.site) : cmsTags(cms.site, path)
  for (const tag of tags) revalidateTag(tag, { expire: 0 }) // expire now: next visit gets fresh content
  return Response.json({ ok: true, revalidated: tags })
}
