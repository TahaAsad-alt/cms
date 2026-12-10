import {
  sanitizeHtml,
  type ContentMap,
  type ContentType,
  type ContentValue,
  type DiscoveredEntry,
  type ImageValue,
  type LinkValue,
  type ListValue,
} from '@cms/protocol'

/** Attribute contract shared by every integration (React components, plain HTML, other frameworks). */
export const ATTR = {
  key: 'data-cms-key',
  type: 'data-cms-type',
  label: 'data-cms-label',
  list: 'data-cms-list',
  item: 'data-cms-item',
  bg: 'data-cms-bg',
  src: 'data-cms-src',
  linkLabel: 'data-cms-link-label',
} as const

const q = (root: ParentNode, sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel))

/** Direct items of a list container (ignores items of nested lists). */
export function listItems(listEl: HTMLElement): HTMLElement[] {
  return q(listEl, `[${ATTR.item}]`).filter((el) => el.parentElement?.closest(`[${ATTR.list}]`) === listEl)
}

export function readDomValue(el: HTMLElement): ContentValue | undefined {
  const listKey = el.getAttribute(ATTR.list)
  if (listKey) {
    return { type: 'list', items: listItems(el).map((i) => ({ id: i.getAttribute(ATTR.item)! })) }
  }
  const type = el.getAttribute(ATTR.type) as ContentType | null
  switch (type) {
    case 'text':
      return { type, value: (el.textContent ?? '').trim() }
    case 'richText':
      return { type, value: sanitizeHtml(el.innerHTML.trim()) }
    case 'image': {
      if (el instanceof HTMLImageElement) {
        return { type, src: el.getAttribute('src') ?? '', alt: el.alt, width: el.width || undefined, height: el.height || undefined }
      }
      return { type, src: el.getAttribute(ATTR.src) ?? '' }
    }
    case 'link': {
      const labelEl = el.querySelector<HTMLElement>(`[${ATTR.linkLabel}]`)
      return {
        type,
        href: el.getAttribute('href') ?? '',
        label: ((labelEl ?? el).textContent ?? '').trim(),
        newTab: el.getAttribute('target') === '_blank',
      }
    }
    default:
      return undefined
  }
}

export function applyValue(el: HTMLElement, value: ContentValue) {
  switch (value.type) {
    case 'text':
      if (el.textContent !== value.value) el.textContent = value.value
      break
    case 'richText': {
      const html = sanitizeHtml(value.value)
      if (el.innerHTML !== html) el.innerHTML = html
      break
    }
    case 'image':
      applyImage(el, value)
      break
    case 'link':
      applyLink(el, value)
      break
  }
}

function applyImage(el: HTMLElement, v: ImageValue) {
  if (el instanceof HTMLImageElement) {
    if (v.src && el.getAttribute('src') !== v.src) el.src = v.src
    if (v.alt !== undefined) el.alt = v.alt
    if (v.srcSet) el.srcset = v.srcSet
    else el.removeAttribute('srcset')
    const picture = el.parentElement instanceof HTMLPictureElement ? el.parentElement : null
    const source = picture?.querySelector('source[data-cms-mobile]')
    if (source) source.setAttribute('srcset', v.mobileSrc || v.src)
  } else {
    el.setAttribute(ATTR.src, v.src)
    el.style.backgroundImage = v.src ? `url("${v.src}")` : ''
  }
}

function applyLink(el: HTMLElement, v: LinkValue) {
  if (v.href !== undefined) el.setAttribute('href', v.href)
  if (v.newTab) {
    el.setAttribute('target', '_blank')
    el.setAttribute('rel', 'noopener noreferrer')
  } else el.removeAttribute('target')
  if (v.label !== undefined) {
    const labelEl = el.querySelector<HTMLElement>(`[${ATTR.linkLabel}]`)
    if (labelEl) labelEl.textContent = v.label
    else if (el.children.length === 0) el.textContent = v.label
  }
}

/** Original item elements per list, kept so removed/duplicated items can always be re-created. */
const templates = new WeakMap<HTMLElement, Map<string, HTMLElement>>()

function rekey(el: HTMLElement, listKey: string, fromId: string, toId: string) {
  const from = `${listKey}.${fromId}.`
  const to = `${listKey}.${toId}.`
  el.setAttribute(ATTR.item, toId)
  for (const node of [el, ...q(el, `[${ATTR.key}],[${ATTR.list}]`)]) {
    for (const attr of [ATTR.key, ATTR.list]) {
      const v = node.getAttribute(attr)
      if (v?.startsWith(from)) node.setAttribute(attr, to + v.slice(from.length))
    }
  }
}

function applyList(listEl: HTMLElement, value: ListValue) {
  const listKey = listEl.getAttribute(ATTR.list)!
  const current = listItems(listEl)
  let tpl = templates.get(listEl)
  if (!tpl) {
    tpl = new Map(current.map((el) => [el.getAttribute(ATTR.item)!, el.cloneNode(true) as HTMLElement]))
    templates.set(listEl, tpl)
  }
  const byId = new Map(current.map((el) => [el.getAttribute(ATTR.item)!, el]))
  const anchor = current[0]?.parentElement ?? listEl
  const wanted: HTMLElement[] = []
  for (const ref of value.items) {
    let el = byId.get(ref.id)
    if (!el) {
      const baseId = ref.base ?? ref.id
      const source = tpl.get(baseId) ?? tpl.values().next().value
      if (!source) continue
      el = source.cloneNode(true) as HTMLElement
      rekey(el, listKey, source.getAttribute(ATTR.item)!, ref.id)
    }
    wanted.push(el)
  }
  for (const el of current) if (!wanted.includes(el)) el.remove()
  for (const el of wanted) anchor.appendChild(el)
}

/** Pristine (in-code) values per element, so removing a key from the content restores the default. */
const defaults = new WeakMap<HTMLElement, ContentValue>()

/**
 * Apply a content map to the DOM (used by plain-HTML / non-React integrations).
 * Lists first (outermost first) so cloned items exist before leaf values are set.
 */
export function applyContent(root: ParentNode, content: ContentMap, skip?: Element | null) {
  for (const listEl of q(root, `[${ATTR.list}]`)) {
    if (!defaults.has(listEl)) defaults.set(listEl, readDomValue(listEl)!)
    const v = content[listEl.getAttribute(ATTR.list)!] ?? defaults.get(listEl)
    if (v?.type === 'list') applyList(listEl, v)
  }
  for (const el of q(root, `[${ATTR.key}]`)) {
    if (!defaults.has(el)) {
      const d = readDomValue(el)
      if (d) defaults.set(el, d)
    }
    if (skip && (el === skip || skip.contains(el))) continue
    const v = content[el.getAttribute(ATTR.key)!] ?? defaults.get(el)
    if (v && v.type !== 'list') applyValue(el, v)
  }
}

/** Every editable element currently on the page, with its rendered value (= default when not in CMS). */
export function discover(root: ParentNode = document): DiscoveredEntry[] {
  const out = new Map<string, DiscoveredEntry>()
  for (const el of q(root, `[${ATTR.list}]`)) {
    const key = el.getAttribute(ATTR.list)!
    const value = readDomValue(el)
    if (value) out.set(key, { key, type: 'list', value, label: el.getAttribute(ATTR.label) ?? undefined })
  }
  for (const el of q(root, `[${ATTR.key}]`)) {
    const key = el.getAttribute(ATTR.key)!
    const value = readDomValue(el)
    if (value && !out.has(key)) out.set(key, { key, type: value.type, value, label: el.getAttribute(ATTR.label) ?? undefined })
  }
  return [...out.values()]
}

export function findByKey(key: string, root: ParentNode = document): HTMLElement | null {
  const esc = (globalThis.CSS?.escape ?? ((s: string) => s.replace(/"/g, '\\"')))(key)
  return root.querySelector<HTMLElement>(`[${ATTR.key}="${esc}"],[${ATTR.list}="${esc}"]`)
}
