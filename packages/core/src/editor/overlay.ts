/**
 * In-page visual editing overlay. Runs inside the site when it is framed by the CMS
 * visual editor (?cms-edit). Framework-agnostic: it only relies on data-cms-* attributes.
 *
 *  - hover outlines + labels on every editable element
 *  - click text / rich text to edit inline (contenteditable)
 *  - click images / links to edit them in the CMS side panel
 *  - list items get a toolbar: move up/down, duplicate, remove
 *
 * The parent (CMS) owns the draft and persistence; the overlay sends patches up and
 * receives content down via postMessage.
 */
import {
  isEditorMessage,
  sanitizeHtml,
  type ContentPatch,
  type ContentType,
  type OverlayStrings,
  type ContentValue,
  type EditorToSiteMessage,
  type ListValue,
  type SiteToEditorMessage,
} from '@cms/protocol'
import type { ContentStore } from '../store'
import { ATTR, discover, findByKey, listItems, readDomValue } from '../dom'

export type EditorOptions = {
  store: ContentStore
  /** Restrict which CMS origin may drive the editor (recommended in production). */
  editorOrigin?: string
  /** Current page path, defaults to location.pathname */
  path?: string
}

const EDITABLE = `[${ATTR.key}]`
const ACCENT = '#6d4aff'

let started = false

export function startEditor(opts: EditorOptions): () => void {
  if (started || typeof window === 'undefined' || window.parent === window) return () => {}
  started = true
  const { store } = opts
  let parentOrigin: string | null = opts.editorOrigin ?? null

  const post = (msg: SiteToEditorMessage) => window.parent.postMessage(msg, parentOrigin ?? '*')

  // ---------- UI (shadow DOM so site CSS can't break it) ----------
  const host = document.createElement('div')
  host.setAttribute('data-cms-overlay', '')
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483646;'
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
      .box{position:fixed;border:1.5px dashed ${ACCENT};border-radius:3px;pointer-events:none;display:none;transition:all .06s}
      .box.sel{border-style:solid;border-width:2px;box-shadow:0 0 0 4px ${ACCENT}22}
      .tag{position:fixed;font:600 11px/1 system-ui,sans-serif;color:#fff;background:${ACCENT};padding:4px 6px;border-radius:4px;pointer-events:none;display:none;white-space:nowrap;max-width:320px;overflow:hidden;text-overflow:ellipsis}
      .bar{position:fixed;display:none;gap:2px;background:#16121f;border-radius:6px;padding:3px;pointer-events:auto;box-shadow:0 4px 14px #0004}
      .bar button{all:unset;cursor:pointer;color:#fff;font:600 12px system-ui;padding:5px 7px;border-radius:4px;display:inline-flex;align-items:center;gap:5px}
      .bar button:hover{background:${ACCENT}}
      .bar .lbl{color:#a99cff;font:600 11px system-ui;padding:5px 6px}
    </style>
    <div class="box hover"></div><div class="tag hover-tag"></div>
    <div class="box sel"></div><div class="tag sel-tag"></div>
    <div class="bar">
      <span class="lbl">Item</span>
      <button data-act="up" title="Move up / left" aria-label="Move up"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button>
      <button data-act="down" title="Move down / right" aria-label="Move down"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M19 12l-7 7-7-7"/></svg></button>
      <button data-act="dup" title="Duplicate" aria-label="Duplicate"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>Duplicate</span></button>
      <button data-act="del" title="Remove" aria-label="Remove"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg></button>
    </div>`
  document.documentElement.appendChild(host)
  const $ = <T extends HTMLElement>(s: string) => shadow.querySelector<T>(s)!
  const hoverBox = $('.box.hover'),
    hoverTag = $('.hover-tag'),
    selBox = $('.box.sel'),
    selTag = $('.sel-tag'),
    bar = $('.bar')

  const pageStyle = document.createElement('style')
  pageStyle.textContent = `${EDITABLE}{cursor:pointer}[${ATTR.key}][contenteditable]{cursor:text;outline:none!important}`
  document.head.appendChild(pageStyle)

  let hovered: HTMLElement | null = null
  let selected: HTMLElement | null = null
  let editing: { el: HTMLElement; key: string; type: ContentType; original: string } | null = null
  let barItem: HTMLElement | null = null
  let initialized = false

  // words shown on the page; the editor sends them in its language with 'init'
  let ui: OverlayStrings = {}
  const TYPE_DEFAULT: Record<string, string> = { text: 'Text', richText: 'Formatted text', image: 'Image', link: 'Link', list: 'List' }
  const fieldName = (seg: string) => {
    if (ui.fields?.[seg]) return ui.fields[seg]
    const w = seg.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ').trim()
    return w.charAt(0).toUpperCase() + w.slice(1)
  }
  /** Hover label: "Image · Background", or the site's own data-cms-label */
  const labelFor = (el: HTMLElement) => {
    const explicit = el.getAttribute(ATTR.label)
    if (explicit) return explicit
    const key = el.getAttribute(ATTR.key) ?? el.getAttribute(ATTR.list) ?? ''
    const type = el.getAttribute(ATTR.type) ?? 'list'
    const last = key.split('.').slice(-1)[0]
    return `${ui.types?.[type as ContentType] ?? TYPE_DEFAULT[type] ?? type} · ${fieldName(last)}`
  }
  const applyUiStrings = () => {
    const set = (sel: string, text?: string, attrsOnly = false) => {
      if (!text) return
      const node = shadow.querySelector<HTMLElement>(sel)
      if (!node) return
      if (!attrsOnly) node.textContent = text
      else (node.title = text), node.setAttribute('aria-label', text)
    }
    set('.bar .lbl', ui.item)
    set('[data-act="up"]', ui.moveUp, true)
    set('[data-act="down"]', ui.moveDown, true)
    set('[data-act="dup"]', ui.duplicate, true)
    set('[data-act="dup"] span', ui.duplicate)
    set('[data-act="del"]', ui.remove, true)
  }

  const place = (box: HTMLElement, tag: HTMLElement, el: HTMLElement | null) => {
    if (!el || !el.isConnected) {
      box.style.display = tag.style.display = 'none'
      return
    }
    const r = el.getBoundingClientRect()
    Object.assign(box.style, { display: 'block', left: `${r.left - 3}px`, top: `${r.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` })
    tag.textContent = labelFor(el)
    Object.assign(tag.style, { display: 'block', left: `${Math.max(2, r.left - 3)}px`, top: `${r.top > 24 ? r.top - 24 : r.bottom + 6}px` })
  }

  const placeBar = () => {
    if (!barItem || !barItem.isConnected) {
      bar.style.display = 'none'
      return
    }
    const r = barItem.getBoundingClientRect()
    bar.style.display = 'flex'
    const bw = bar.offsetWidth || 220
    Object.assign(bar.style, { left: `${Math.min(window.innerWidth - bw - 6, Math.max(6, r.right - bw))}px`, top: `${Math.max(6, r.top + 6)}px` })
  }

  let raf = 0
  const redraw = () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      place(hoverBox, hoverTag, hovered && hovered !== selected ? hovered : null)
      place(selBox, selTag, selected)
      placeBar()
    })
  }

  const inOverlay = (e: Event) => e.composedPath().includes(host)

  // ---------- value helpers ----------
  const currentValue = (el: HTMLElement): ContentValue | undefined => {
    const key = el.getAttribute(ATTR.key) ?? el.getAttribute(ATTR.list)
    return (key && store.value(key)) || readDomValue(el)
  }

  const change = (patch: ContentPatch) => {
    store.patch(patch)
    post({ source: 'cms-site', type: 'change', patch })
  }

  // ---------- inline editing ----------
  const beginInline = (el: HTMLElement, type: ContentType) => {
    const key = el.getAttribute(ATTR.key)!
    editing = { el, key, type, original: type === 'text' ? el.textContent ?? '' : el.innerHTML }
    el.setAttribute('contenteditable', type === 'text' ? 'plaintext-only' : 'true')
    // Firefox <125 lacks plaintext-only
    if (type === 'text' && el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true')
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }

  const endInline = (commit: boolean) => {
    if (!editing) return
    const { el, key, type, original } = editing
    editing = null
    el.removeAttribute('contenteditable')
    if (!commit) {
      if (type === 'text') el.textContent = original
      else el.innerHTML = original
      return
    }
    const value =
      type === 'text' ? (el.textContent ?? '').replace(/\n+$/, '') : sanitizeHtml(el.innerHTML)
    const before = type === 'text' ? original : sanitizeHtml(original)
    if (value !== before) change({ [key]: { type, value } as ContentValue })
  }

  // ---------- selection ----------
  const select = (el: HTMLElement | null, opts: { inline?: boolean; scroll?: boolean } = {}) => {
    if (editing && editing.el !== el) endInline(true)
    selected = el
    if (el) {
      const key = el.getAttribute(ATTR.key) ?? el.getAttribute(ATTR.list)!
      const type = (el.getAttribute(ATTR.type) ?? 'list') as ContentType
      const parents: { key: string; valueType: ContentType; label?: string }[] = []
      for (let a = el.parentElement?.closest<HTMLElement>(EDITABLE); a; a = a.parentElement?.closest<HTMLElement>(EDITABLE)) {
        parents.push({ key: a.getAttribute(ATTR.key)!, valueType: a.getAttribute(ATTR.type) as ContentType, label: a.getAttribute(ATTR.label) ?? undefined })
      }
      post({ source: 'cms-site', type: 'select', key, valueType: type, value: currentValue(el), label: el.getAttribute(ATTR.label) ?? undefined, parents })
      if (opts.scroll) el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      if (opts.inline !== false && (type === 'text' || type === 'richText') && editing?.el !== el) beginInline(el, type)
    }
    redraw()
  }

  // ---------- list operations ----------
  const listOf = (item: HTMLElement) => item.parentElement?.closest<HTMLElement>(`[${ATTR.list}]`) ?? null

  const listValue = (listEl: HTMLElement): ListValue => {
    const key = listEl.getAttribute(ATTR.list)!
    const v = store.value(key)
    if (v?.type === 'list') return v
    return { type: 'list', items: listItems(listEl).map((i) => ({ id: i.getAttribute(ATTR.item)! })) }
  }

  const listAction = (act: string) => {
    if (!barItem) return
    const listEl = listOf(barItem)
    if (!listEl) return
    const listKey = listEl.getAttribute(ATTR.list)!
    const id = barItem.getAttribute(ATTR.item)!
    const value = listValue(listEl)
    const items = [...value.items]
    const idx = items.findIndex((i) => i.id === id)
    if (idx < 0) return
    const patch: ContentPatch = {}
    if (act === 'up' && idx > 0) [items[idx - 1], items[idx]] = [items[idx], items[idx - 1]]
    else if (act === 'down' && idx < items.length - 1) [items[idx + 1], items[idx]] = [items[idx], items[idx + 1]]
    else if (act === 'del') {
      if (items.length <= 1 && !confirm('Remove the last item of this list?')) return
      items.splice(idx, 1)
      const prefix = `${listKey}.${id}.`
      for (const k of Object.keys(store.get())) if (k.startsWith(prefix)) patch[k] = null
      barItem = null
    } else if (act === 'dup') {
      const src = items[idx]
      const newId = `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
      items.splice(idx + 1, 0, { id: newId, base: src.base ?? src.id })
      // copy the source item's content: stored values + currently rendered values
      const from = `${listKey}.${id}.`
      const to = `${listKey}.${newId}.`
      for (const entry of discover(barItem)) if (entry.key.startsWith(from)) patch[to + entry.key.slice(from.length)] = entry.value
      for (const [k, v] of Object.entries(store.get())) if (k.startsWith(from)) patch[to + k.slice(from.length)] = v
    } else return
    patch[listKey] = { type: 'list', items }
    change(patch)
    setTimeout(redraw, 30)
  }

  bar.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest('button')?.getAttribute('data-act')
    if (act) listAction(act)
  })

  // ---------- events ----------
  /**
   * Topmost editable element under the pointer. Uses elementsFromPoint so decorative layers on top
   * of content (gradients, shades, shader canvases) don't block editing the image/text beneath.
   */
  const pick = (e: MouseEvent): HTMLElement | null => {
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      if (host.contains(el)) continue
      if ((el as HTMLElement).matches?.(EDITABLE)) return el as HTMLElement
    }
    return (e.target as HTMLElement).closest<HTMLElement>(EDITABLE)
  }

  const onOver = (e: MouseEvent) => {
    if (inOverlay(e)) return
    const t = e.target as HTMLElement
    hovered = pick(e)
    barItem = t.closest<HTMLElement>(`[${ATTR.item}]`) ?? selected?.closest<HTMLElement>(`[${ATTR.item}]`) ?? null
    redraw()
  }

  const onClick = (e: MouseEvent) => {
    if (inOverlay(e)) return
    const t = e.target as HTMLElement
    if (editing && editing.el.contains(t)) return // caret placement inside inline editor
    const el = pick(e)
    const anchor = t.closest('a')
    if (el || anchor) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (el) {
      // a text element nested inside a link button => edit the text; the link itself via the panel
      select(el)
    } else if (anchor) {
      const href = anchor.getAttribute('href')
      if (href && href.startsWith('/') && !href.startsWith('//')) post({ source: 'cms-site', type: 'navigate', path: href.split('#')[0] || '/' })
      select(null)
    } else select(null)
  }

  const onKey = (e: KeyboardEvent) => {
    if (editing) {
      if (e.key === 'Escape') {
        e.preventDefault()
        endInline(false)
      } else if (e.key === 'Enter' && editing.type === 'text' && !e.shiftKey) {
        e.preventDefault()
        endInline(true)
      }
      return
    }
    const mod = e.ctrlKey || e.metaKey
    if (mod && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      post({ source: 'cms-site', type: 'history', action: e.shiftKey ? 'redo' : 'undo' })
    } else if (mod && e.key.toLowerCase() === 'y') {
      e.preventDefault()
      post({ source: 'cms-site', type: 'history', action: 'redo' })
    } else if (e.key === 'Escape') select(null)
  }

  const onFocusOut = (e: FocusEvent) => {
    if (editing && e.target === editing.el) endInline(true)
  }

  // Paste as plain text into plain-text fields
  const onPaste = (e: ClipboardEvent) => {
    if (!editing || !editing.el.contains(e.target as Node)) return
    if (editing.type === 'text') {
      e.preventDefault()
      const text = e.clipboardData?.getData('text/plain') ?? ''
      document.execCommand('insertText', false, text.replace(/\s*\n\s*/g, ' '))
    } else {
      const html = e.clipboardData?.getData('text/html')
      if (html) {
        e.preventDefault()
        document.execCommand('insertHTML', false, sanitizeHtml(html))
      }
    }
  }

  // ---------- messages from the CMS ----------
  const announce = () => {
    post({ source: 'cms-site', type: 'discovered', entries: discover() })
  }

  const onMessage = (e: MessageEvent) => {
    if (e.source !== window.parent || !isEditorMessage(e.data)) return
    if (parentOrigin && e.origin !== parentOrigin) return
    const msg = e.data as EditorToSiteMessage
    switch (msg.type) {
      case 'init':
        initialized = true
        parentOrigin = e.origin
        if (msg.ui) {
          ui = msg.ui
          applyUiStrings()
        }
        store.set(msg.content)
        setTimeout(announce, 50)
        break
      case 'content':
        store.set(msg.content)
        break
      case 'patch':
        store.patch(msg.patch)
        break
      case 'focus': {
        const el = findByKey(msg.key)
        if (el) select(el, { inline: false, scroll: true })
        break
      }
      case 'deselect':
        select(null)
        break
    }
    setTimeout(redraw, 16)
  }

  // Re-announce when new editable elements appear (e.g. duplicated list items)
  let announceTimer: ReturnType<typeof setTimeout> | undefined
  const mo = new MutationObserver(() => {
    clearTimeout(announceTimer)
    announceTimer = setTimeout(() => {
      if (parentOrigin) announce()
      redraw()
    }, 300)
  })
  mo.observe(document.body, { childList: true, subtree: true })

  document.addEventListener('mousemove', onOver, true)
  document.addEventListener('click', onClick, true)
  document.addEventListener('keydown', onKey, true)
  document.addEventListener('focusout', onFocusOut, true)
  document.addEventListener('paste', onPaste, true)
  window.addEventListener('scroll', redraw, true)
  window.addEventListener('resize', redraw)
  window.addEventListener('message', onMessage)
  // Prevent form submissions while editing
  const onSubmit = (e: Event) => e.preventDefault()
  document.addEventListener('submit', onSubmit, true)

  // Handshake: repeat "hello" until the editor answers with "init" (the editor may still be hydrating).
  const sayHello = () => post({ source: 'cms-site', type: 'hello', path: opts.path ?? window.location.pathname, href: window.location.href })
  let helloTries = 0
  const helloTimer = setInterval(() => {
    if (initialized || ++helloTries > 120) clearInterval(helloTimer)
    else sayHello()
  }, 500)
  sayHello()

  return () => {
    started = false
    clearInterval(helloTimer)
    mo.disconnect()
    document.removeEventListener('mousemove', onOver, true)
    document.removeEventListener('click', onClick, true)
    document.removeEventListener('keydown', onKey, true)
    document.removeEventListener('focusout', onFocusOut, true)
    document.removeEventListener('paste', onPaste, true)
    document.removeEventListener('submit', onSubmit, true)
    window.removeEventListener('scroll', redraw, true)
    window.removeEventListener('resize', redraw)
    window.removeEventListener('message', onMessage)
    host.remove()
    pageStyle.remove()
  }
}

