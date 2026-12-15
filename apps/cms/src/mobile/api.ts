import { GLOBAL_PATH, type ContentMap, type ContentValue, type DiscoveredEntry, type ImageValue } from '@cms/protocol'

/** Talks to the CMS's own REST API with the signed-in user's cookie. Same origin, so no tokens to manage. */

export type Role = 'admin' | 'owner' | 'editor'
export type Me = { id: number | string; email: string; name?: string | null; role: Role; sites?: (number | string | { id: number | string })[] }
export type Site = { id: number | string; name: string; slug: string; previewUrl: string; sectionNames?: { key: string; name: string }[] | null }
export type PageDoc = { id: number | string; path: string; title?: string; content?: ContentMap; _status?: 'draft' | 'published'; updatedAt?: string; site?: number | string }
export type MediaDoc = {
  id: number | string
  url: string
  alt?: string | null
  filename?: string
  filesize?: number | null
  mimeType?: string | null
  width?: number | null
  height?: number | null
  site?: number | string | null
  createdAt?: string
  sizes?: Record<string, { url?: string | null; width?: number | null } | undefined>
}
export type Member = { id: number | string; email: string; name?: string | null; role: Role; sites?: (number | string | { id: number | string; name?: string })[]; updatedAt?: string }
export type VersionDoc = { id: number | string; parent: number | string; updatedAt: string; createdAt: string; autosave?: boolean; latest?: boolean; version: PageDoc }

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

/** Raised on 401 so the shell can send the person back to the sign-in screen. */
export const AUTH_EVENT = 'cms-app:unauthorized'

export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {}
  let res: Response
  try {
    res = await fetch(url, {
      credentials: 'include',
      ...rest,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      headers: { ...(json !== undefined ? { 'content-type': 'application/json' } : {}), ...(rest.headers ?? {}) },
    })
  } catch {
    throw new ApiError(navigator.onLine ? 'Network error' : 'offline', 0)
  }
  const body = await res.json().catch(() => ({}))
  if (res.status === 401 && !url.includes('/login') && !url.includes('/me')) window.dispatchEvent(new Event(AUTH_EVENT))
  if (!res.ok) throw new ApiError(body?.errors?.[0]?.message ?? body?.error ?? body?.message ?? `Request failed (${res.status})`, res.status)
  return body as T
}

const qs = (o: Record<string, string | number | boolean | undefined>) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString()

export const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number | string }).id : (v as number | string))

// ---------------------------------------------------------------- auth
export const getMe = () => api<{ user: Me | null; exp?: number }>('/api/users/me').then((r) => r)
export const login = (email: string, password: string) => api<{ user: Me; exp: number }>('/api/users/login', { method: 'POST', json: { email, password } })
export const logout = () => api('/api/users/logout', { method: 'POST' }).catch(() => {})
export const refreshToken = () => api<{ exp: number }>('/api/users/refresh-token', { method: 'POST' })
export const forgotPassword = (email: string) => api('/api/users/forgot-password', { method: 'POST', json: { email } })

// ---------------------------------------------------------------- sites & pages
export const listSites = () => api<{ docs: Site[] }>(`/api/sites?${qs({ limit: 200, depth: 0, sort: 'name' })}`).then((r) => r.docs)

export async function listPages(siteId: Site['id']): Promise<PageDoc[]> {
  const r = await api<{ docs: PageDoc[] }>(`/api/pages?${qs({ 'where[site][equals]': siteId, limit: 500, depth: 0, draft: true, sort: '-updatedAt' })}`)
  return r.docs
}

/** The latest saved (draft) version of a page, or null if it was never edited. */
export async function findDraft(siteId: Site['id'], path: string): Promise<PageDoc | null> {
  const r = await api<{ docs: PageDoc[] }>(
    `/api/pages?${qs({ 'where[and][0][site][equals]': siteId, 'where[and][1][path][equals]': path, draft: true, depth: 0, limit: 1 })}`,
  )
  return r.docs[0] ?? null
}

/** What visitors see now: the published version, or null if it was never published. */
export async function findPublished(id: PageDoc['id']): Promise<PageDoc | null> {
  const doc = await api<PageDoc>(`/api/pages/${id}?${qs({ depth: 0, draft: false })}`).catch(() => null)
  return doc && doc._status === 'published' ? doc : null
}

export async function writePage(siteId: Site['id'], path: string, doc: PageDoc | null, content: ContentMap, publish: boolean): Promise<PageDoc> {
  const q = qs({ draft: !publish, depth: 0 })
  const body: Record<string, unknown> = { content }
  if (publish) body._status = 'published'
  if (doc) return (await api<{ doc: PageDoc }>(`/api/pages/${doc.id}?${q}`, { method: 'PATCH', json: body })).doc
  return (await api<{ doc: PageDoc }>(`/api/pages?${q}`, { method: 'POST', json: { ...body, site: siteId, path, _status: publish ? 'published' : 'draft' } })).doc
}

export async function getRegistry(siteId: Site['id'], path: string): Promise<DiscoveredEntry[]> {
  const r = await api<{ entries: DiscoveredEntry[] }>(`/api/registry?${qs({ site: siteId, path })}`).catch(() => ({ entries: [] }))
  return r.entries ?? []
}

export const postRegistry = (siteId: Site['id'], path: string, entries: DiscoveredEntry[]) =>
  api('/api/registry', { method: 'POST', json: { site: siteId, path, entries } }).catch(() => {})

export async function listVersions(pageId: PageDoc['id']): Promise<VersionDoc[]> {
  const r = await api<{ docs: VersionDoc[] }>(`/api/pages/versions?${qs({ 'where[parent][equals]': pageId, sort: '-updatedAt', limit: 40, depth: 0 })}`)
  return r.docs
}

// ---------------------------------------------------------------- media
export async function listMedia(siteId: Site['id'], q = ''): Promise<MediaDoc[]> {
  const p: Record<string, string | number> = {
    limit: 300,
    depth: 0,
    sort: '-createdAt',
    'where[or][0][site][equals]': siteId,
    'where[or][1][site][exists]': 'false',
  }
  const r = await api<{ docs: MediaDoc[] }>(`/api/media?${qs(p)}`)
  const needle = q.trim().toLowerCase()
  return needle ? r.docs.filter((d) => `${d.filename ?? ''} ${d.alt ?? ''}`.toLowerCase().includes(needle)) : r.docs
}

export async function uploadMedia(file: Blob, name: string, siteId: Site['id'], alt: string): Promise<MediaDoc> {
  const fd = new FormData()
  fd.append('file', file, name)
  fd.append('_payload', JSON.stringify({ alt, site: siteId }))
  return (await api<{ doc: MediaDoc }>('/api/media', { method: 'POST', body: fd })).doc
}

export const updateMedia = (id: MediaDoc['id'], data: Partial<MediaDoc>) => api<{ doc: MediaDoc }>(`/api/media/${id}`, { method: 'PATCH', json: data }).then((r) => r.doc)
export const deleteMedia = (id: MediaDoc['id']) => api(`/api/media/${id}`, { method: 'DELETE' })

/** Absolute URL of a media file, for use on the website (which lives on another domain). */
export const absUrl = (u?: string | null) => (!u ? '' : /^https?:/.test(u) ? u : `${window.location.origin}${u}`)

/** Turn an uploaded photo into an image content value (absolute URLs + responsive srcSet). */
export function imageFromMedia(doc: MediaDoc, cur: ImageValue | undefined, slot: 'src' | 'mobileSrc' = 'src'): ImageValue {
  const base: ImageValue = cur ?? { type: 'image', src: '' }
  if (slot === 'mobileSrc') return { ...base, mobileSrc: absUrl(doc.url), mobileMediaId: doc.id }
  const sizes = Object.values(doc.sizes ?? {}).filter((s) => s?.url && s.width) as { url: string; width: number }[]
  const srcSet = [...sizes.map((s) => `${absUrl(s.url)} ${s.width}w`), doc.width ? `${absUrl(doc.url)} ${doc.width}w` : ''].filter(Boolean).join(', ')
  return {
    ...base,
    type: 'image',
    src: absUrl(doc.url),
    mediaId: doc.id,
    width: doc.width ?? undefined,
    height: doc.height ?? undefined,
    srcSet: srcSet || undefined,
    alt: base.alt || doc.alt || '',
  }
}

/** Which pages use which photo (by media id or file address), from the saved content of every page. */
export function mediaUsage(pages: PageDoc[]): Map<string, PageDoc[]> {
  const out = new Map<string, PageDoc[]>()
  const add = (k: string, p: PageDoc) => {
    const list = out.get(k) ?? []
    if (!list.includes(p)) list.push(p)
    out.set(k, list)
  }
  for (const p of pages) {
    for (const v of Object.values(p.content ?? {}) as ContentValue[]) {
      if (v?.type !== 'image') continue
      if (v.mediaId != null) add(`id:${v.mediaId}`, p)
      if (v.mobileMediaId != null) add(`id:${v.mobileMediaId}`, p)
      const file = (u?: string) => u?.split('?')[0].split('/').pop()
      if (file(v.src)) add(`file:${file(v.src)}`, p)
      if (file(v.mobileSrc)) add(`file:${file(v.mobileSrc)}`, p)
    }
  }
  return out
}

export const usageOf = (usage: Map<string, PageDoc[]>, m: MediaDoc) => {
  const set = new Set([...(usage.get(`id:${m.id}`) ?? []), ...(m.filename ? usage.get(`file:${m.filename}`) ?? [] : [])])
  return [...set]
}

// ---------------------------------------------------------------- team
export const listMembers = () => api<{ docs: Member[] }>(`/api/users?${qs({ limit: 300, depth: 0, sort: 'name' })}`).then((r) => r.docs)
export const invite = (data: { name: string; email: string; role: Role; sites: (number | string)[] }) =>
  api<{ ok: boolean; emailed: boolean; password?: string }>('/api/invite', { method: 'POST', json: data })
export const resendInvite = (id: Member['id']) => api('/api/resend-invite', { method: 'POST', json: { id } })
export const updateUser = (id: Member['id'], data: Record<string, unknown>) => api<{ doc: Member }>(`/api/users/${id}`, { method: 'PATCH', json: data }).then((r) => r.doc)
export const deleteUser = (id: Member['id']) => api(`/api/users/${id}`, { method: 'DELETE' })

export { GLOBAL_PATH }
