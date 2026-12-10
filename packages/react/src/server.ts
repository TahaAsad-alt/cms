import { fetchContent, type CmsConfig } from '@cms/core'
import type { ContentMap } from '@cms/protocol'

/**
 * Server-side fetch for Next.js (App Router). Tagged so the CMS publish webhook can
 * revalidate exactly this page: tags `cms`, `cms:<site>` and `cms:<site>:<path>`.
 */
export function getCmsContent(config: CmsConfig, path: string, opts: { revalidate?: number | false } = {}): Promise<ContentMap> {
  return fetchContent(config, path, {
    next: { tags: ['cms', `cms:${config.site}`, `cms:${config.site}:${path}`], revalidate: opts.revalidate ?? 3600 },
  })
}

export function cmsTags(site: string, path?: string) {
  return path ? [`cms:${site}:${path}`] : [`cms:${site}`]
}
