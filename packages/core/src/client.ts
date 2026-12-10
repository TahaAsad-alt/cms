import { EDIT_PARAM, type ContentMap, type ContentResponse } from '@cms/protocol'

export type CmsConfig = {
  /** Base URL of the CMS, e.g. https://cms.example.com */
  cmsUrl: string
  /** Site slug as configured in the CMS "Sites" collection */
  site: string
}

/**
 * Fetch published content (page + global keys merged) for a path.
 * Never throws: on failure returns {} so the site falls back to in-code defaults.
 */
export async function fetchContent(
  config: CmsConfig,
  path: string,
  init?: RequestInit & { next?: { tags?: string[]; revalidate?: number | false } },
): Promise<ContentMap> {
  try {
    const url = new URL('/api/content', config.cmsUrl)
    url.searchParams.set('site', config.site)
    url.searchParams.set('path', path)
    const res = await fetch(url, init)
    if (!res.ok) return {}
    const json = (await res.json()) as ContentResponse
    return json.content ?? {}
  } catch {
    return {}
  }
}

/** True when the page is loaded inside the CMS visual editor. */
export function isEditMode(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.self !== window.top && new URLSearchParams(window.location.search).has(EDIT_PARAM)
  } catch {
    return true // cross-origin access to window.top throws => we are framed
  }
}
