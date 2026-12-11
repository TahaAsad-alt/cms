/**
 * Shared contract between the CMS (admin + API), the SDKs and the edit overlay.
 * Content is a flat map of stable keys -> typed values. Keys are dot paths,
 * e.g. "home.hero.title". Keys starting with "global." are site-wide (header/footer).
 * List items live under "<listKey>.<itemId>.<field>".
 */

export type TextValue = { type: 'text'; value: string }
export type RichTextValue = { type: 'richText'; value: string } // sanitized HTML subset
export type ImageValue = {
  type: 'image'
  src: string
  alt?: string
  width?: number
  height?: number
  srcSet?: string
  mediaId?: string | number
  /** Optional art-direction override for small screens */
  mobileSrc?: string
  mobileMediaId?: string | number
}
export type LinkValue = { type: 'link'; label?: string; href: string; newTab?: boolean }
export type ListItemRef = { id: string; /** default-item id this item was duplicated from */ base?: string }
export type ListValue = { type: 'list'; items: ListItemRef[] }

export type ContentValue = TextValue | RichTextValue | ImageValue | LinkValue | ListValue
export type ContentType = ContentValue['type']
export type ContentMap = Record<string, ContentValue>
/** A patch: null deletes a key */
export type ContentPatch = Record<string, ContentValue | null>

export const GLOBAL_PREFIX = 'global.'
export const GLOBAL_PATH = '__global'
export const EDIT_PARAM = 'cms-edit'

export const isGlobalKey = (key: string) => key.startsWith(GLOBAL_PREFIX)

export function listItemKey(listKey: string, itemId: string, field: string) {
  return `${listKey}.${itemId}.${field}`
}

export function applyPatch(content: ContentMap, patch: ContentPatch): ContentMap {
  const next = { ...content }
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) delete next[k]
    else next[k] = v
  }
  return next
}

/** Split a merged map into page-level and global content. */
export function splitContent(content: ContentMap) {
  const page: ContentMap = {}
  const global: ContentMap = {}
  for (const [k, v] of Object.entries(content)) (isGlobalKey(k) ? global : page)[k] = v
  return { page, global }
}

/** An element discovered on the page by the overlay (used to auto-register keys). */
export type DiscoveredEntry = { key: string; type: ContentType; value: ContentValue; label?: string }

/** Messages iframe (site) -> parent (CMS visual editor) */
export type SiteToEditorMessage =
  | { source: 'cms-site'; type: 'hello'; path: string; href: string }
  | { source: 'cms-site'; type: 'discovered'; entries: DiscoveredEntry[] }
  | {
      source: 'cms-site'
      type: 'select'
      key: string
      valueType: ContentType
      value?: ContentValue
      label?: string
      /** editable ancestors (e.g. the link around a selected icon), innermost first */
      parents?: { key: string; valueType: ContentType; label?: string }[]
    }
  | { source: 'cms-site'; type: 'change'; patch: ContentPatch }
  | { source: 'cms-site'; type: 'navigate'; path: string }
  | { source: 'cms-site'; type: 'history'; action: 'undo' | 'redo' }

/**
 * Words the on-page overlay shows, in the editor's language. Optional: the overlay has English
 * defaults, so older CMS versions and sites keep working.
 */
export type OverlayStrings = {
  item?: string
  moveUp?: string
  moveDown?: string
  duplicate?: string
  remove?: string
  /** content type names: text, richText, image, link, list */
  types?: Partial<Record<ContentType, string>>
  /** plain names for common field keys, e.g. { cta: 'Button', titleA: 'Title (part 1)' } */
  fields?: Record<string, string>
}

/** Messages parent (CMS visual editor) -> iframe (site) */
export type EditorToSiteMessage =
  | { source: 'cms-editor'; type: 'init'; content: ContentMap; ui?: OverlayStrings }
  | { source: 'cms-editor'; type: 'content'; content: ContentMap }
  | { source: 'cms-editor'; type: 'patch'; patch: ContentPatch }
  | { source: 'cms-editor'; type: 'focus'; key: string }
  | { source: 'cms-editor'; type: 'deselect' }

export function isSiteMessage(data: unknown): data is SiteToEditorMessage {
  return !!data && typeof data === 'object' && (data as { source?: string }).source === 'cms-site'
}
export function isEditorMessage(data: unknown): data is EditorToSiteMessage {
  return !!data && typeof data === 'object' && (data as { source?: string }).source === 'cms-editor'
}

/** Response of GET /api/content */
export type ContentResponse = { site: string; path: string; content: ContentMap; updatedAt?: string }

const ALLOWED_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'br', 'a', 'span', 'p', 'ul', 'ol', 'li', 'mark', 'sup', 'sub'])

/**
 * Very small allow-list HTML sanitizer that works without a DOM (server + client).
 * Keeps allowed tags, only href/target/rel on <a> and class on span/mark; strips everything else.
 */
export function sanitizeHtml(html: string): string {
  return html
    .replace(/<(script|style|iframe|object|embed|template)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<\/?([a-zA-Z0-9]+)([^>]*)>/g, (full, rawTag: string, attrs: string) => {
      const tag = rawTag.toLowerCase()
      if (!ALLOWED_TAGS.has(tag)) return ''
      if (full.startsWith('</')) return `</${tag}>`
      const kept: string[] = []
      const re = /([a-zA-Z-]+)\s*=\s*("([^"]*)"|'([^']*)')/g
      let m: RegExpExecArray | null
      while ((m = re.exec(attrs))) {
        const name = m[1].toLowerCase()
        const val = (m[3] ?? m[4] ?? '').replace(/"/g, '&quot;')
        if (tag === 'a' && (name === 'href' || name === 'target' || name === 'rel')) {
          if (name === 'href' && /^\s*(javascript|data|vbscript):/i.test(val)) continue
          kept.push(`${name}="${val}"`)
        } else if ((tag === 'span' || tag === 'mark') && name === 'class') kept.push(`class="${val}"`)
      }
      return `<${tag}${kept.length ? ' ' + kept.join(' ') : ''}>`
    })
}

export function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, '')
}

/**
 * Build keys under a prefix so one section component can be placed many times:
 *   const k = keyScope('home.hero'); k('title') // "home.hero.title"
 */
export function keyScope(prefix: string) {
  return (field: string) => (prefix ? `${prefix}.${field}` : field)
}
