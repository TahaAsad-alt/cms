'use client'
import { isGlobalKey, type ContentMap, type ContentType, type ContentValue, type DiscoveredEntry } from '@cms/protocol'
import React, { useMemo, useState } from 'react'
import { Icon } from '../../components/admin/icons'

/**
 * The "Page content" outline: every editable element on the page as a tree that mirrors the page,
 * top to bottom:  Section → (group) → List → Item → Field.
 * Built only from the content keys (e.g. `home.champions.cards.genes.title`), so it works for any site.
 */

type Node = {
  id: string // full key prefix
  seg: string // last key segment
  entry?: DiscoveredEntry
  children: Map<string, Node>
  order: number // first position on the page
  isItem?: boolean // a child of a list
}

const NICE: Record<string, string> = {
  cta: 'Button',
  num: 'Number',
  img: 'Image',
  bg: 'Background',
  nav: 'Navigation',
  href: 'Link',
  body: 'Body text',
  lead: 'Intro',
  meta: 'Details',
}

/** `titleA` → "Title A", `film_thumb` → "Film thumb", `cta` → "Button" */
export function humanizeSeg(seg: string): string {
  const s = seg.replace(/\[(\d+)\]/g, ' $1')
  if (NICE[s]) return NICE[s]
  const words = s
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function previewValue(v?: ContentValue): string {
  if (!v) return ''
  switch (v.type) {
    case 'text':
      return v.value
    case 'richText':
      return v.value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    case 'link':
      return `${v.label ? v.label + ' → ' : ''}${v.href}`
    case 'image':
      return v.alt || v.src.split('/').pop() || ''
    case 'list':
      return `${v.items.length} item${v.items.length === 1 ? '' : 's'}`
  }
}

const TYPE_LABEL: Record<ContentType, string> = { text: 'Text', richText: 'Rich text', image: 'Image', link: 'Link', list: 'List' }

/** Field names that make a good title for a list item, best first. */
/** Friendly names per key prefix, set on the Site (`home.badideas` → "Bad Ideas podcast"). */
type Names = Record<string, string>

const TITLE_FIELDS = ['title', 'titleA', 'name', 'label', 'heading', 'tag', 'num', 'number']

function buildTree(entries: DiscoveredEntry[]) {
  const root: Node = { id: '', seg: '', children: new Map(), order: 0 }
  const listKeys = new Set(entries.filter((e) => e.type === 'list').map((e) => e.key))
  entries.forEach((e, i) => {
    const segs = e.key.split('.')
    // lists are announced before their contents; rank them by their contents instead
    const rank = e.type === 'list' ? Number.MAX_SAFE_INTEGER : i
    let node = root
    let prefix = ''
    for (let d = 0; d < segs.length; d++) {
      const seg = segs[d]
      // the first segment is the page scope (home / global); sections start at the second
      if (d === 0) {
        prefix = seg
        continue
      }
      prefix = `${prefix}.${seg}`
      // sections are keyed by scope too, so home.hero and global.hero stay apart
      const mapKey = d === 1 ? prefix : seg
      let child = node.children.get(mapKey)
      if (!child) {
        child = { id: prefix, seg, children: new Map(), order: rank, isItem: listKeys.has(node.id) }
        node.children.set(mapKey, child)
      }
      child.order = Math.min(child.order, rank)
      node = child
    }
    node.entry = e
  })
  return root
}

const leaves = (n: Node): DiscoveredEntry[] => [...(n.entry ? [n.entry] : []), ...[...n.children.values()].flatMap(leaves)]

/** Resolve the human path of a key, e.g. "Champions › Cards › “Genes…” › Title". */
export function describeKey(key: string, entries: DiscoveredEntry[], content: ContentMap, names: Names = {}): string[] {
  const tree = buildTree(entries)
  const all = key.split('.')
  const out: string[] = []
  let node: Node | undefined = tree
  for (let d = 1; d < all.length; d++) {
    const seg = all[d]
    node = node?.children.get(d === 1 ? `${all[0]}.${seg}` : seg)
    if (!node) {
      out.push(humanizeSeg(seg))
      continue
    }
    out.push(node.isItem ? itemTitle(node, content) : names[node.id] ?? humanizeSeg(seg))
  }
  return out
}

function itemTitle(n: Node, content: ContentMap) {
  const text = (f: string) => {
    const c = n.children.get(f)?.entry
    const v = c ? content[c.key] ?? c.value : undefined
    return v?.type === 'text' ? v.value.trim() : ''
  }
  // headings split over two keys (titleA + titleB) read as one title
  const split = [text('titleA'), text('titleB')].filter(Boolean).join(' ')
  if (split) return split.length > 42 ? split.slice(0, 40) + '…' : split
  for (const f of TITLE_FIELDS) {
    const c = n.children.get(f)
    const v = c?.entry ? content[c.entry.key] ?? c.entry.value : undefined
    const t = previewValue(v)
    if (t && v?.type !== 'image' && v?.type !== 'list') return t.length > 42 ? t.slice(0, 40) + '…' : t
  }
  return humanizeSeg(n.seg)
}

function sortedChildren(n: Node, content: ContentMap): Node[] {
  const kids = [...n.children.values()]
  const listValue = n.entry?.type === 'list' ? ((content[n.entry.key] ?? n.entry.value) as Extract<ContentValue, { type: 'list' }>) : undefined
  if (listValue) {
    // items follow the list's current order (reordering in the page reorders the tree)
    const pos = new Map(listValue.items.map((it, i) => [it.id, i]))
    return kids.sort((a, b) => (pos.get(a.seg) ?? 1e9) - (pos.get(b.seg) ?? 1e9) || a.order - b.order)
  }
  return kids.sort((a, b) => a.order - b.order)
}

export function ContentTree({
  entries,
  content,
  onFocus,
  names = {},
}: {
  entries: DiscoveredEntry[]
  content: ContentMap
  onFocus: (key: string) => void
  names?: Names
}) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const tree = useMemo(() => buildTree(entries), [entries])
  const edited = Object.keys(content).length
  const query = q.trim().toLowerCase()
  const sectionName = (key: string) => names[key.split('.').slice(0, 2).join('.')] ?? ''

  const matches = (e: DiscoveredEntry) =>
    !query || `${e.key} ${e.label ?? ''} ${sectionName(e.key)} ${previewValue(content[e.key] ?? e.value)}`.toLowerCase().includes(query)
  const visible = (n: Node): boolean => (n.entry ? matches(n.entry) : false) || [...n.children.values()].some(visible)
  const isOpen = (id: string) => !!query || open.has(id)
  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const sections = sortedChildren(tree, content).filter(visible)
  const allIds = () => {
    const ids: string[] = []
    const walk = (n: Node) => n.children.size && (ids.push(n.id), n.children.forEach(walk))
    tree.children.forEach(walk)
    return ids
  }

  const renderNode = (n: Node, depth: number): React.ReactNode => {
    if (!visible(n)) return null
    const kids = sortedChildren(n, content)
    const e = n.entry
    const changed = leaves(n).some((x) => content[x.key])

    // ---------- leaf field
    if (!kids.length && e) {
      const v = content[e.key] ?? e.value
      return (
        <button key={n.id} type="button" className="ct-field" style={{ '--d': depth } as React.CSSProperties} onClick={() => onFocus(e.key)} title={e.key}>
          <span className={`ve-badge ve-badge--${e.type}`}>{TYPE_LABEL[e.type]}</span>
          <span className="ct-field-text">
            <span className="ct-field-name">{e.label ?? humanizeSeg(n.seg)}</span>
            <span className="ct-field-value">{previewValue(v) || '—'}</span>
          </span>
          {content[e.key] && <span className="ve-dot" title="Changed" />}
        </button>
      )
    }

    // ---------- branch: section / group / list / list item
    const kind = depth === 0 ? 'section' : e?.type === 'list' ? 'list' : n.isItem ? 'item' : 'group'
    const title = n.isItem ? itemTitle(n, content) : names[n.id] ?? e?.label ?? humanizeSeg(n.seg)
    const count = e?.type === 'list' ? previewValue(content[e.key] ?? e.value) : `${leaves(n).length}`
    const index = n.isItem ? sortedChildrenIndex(n) : undefined
    return (
      <div key={n.id} className={`ct-node ct-node--${kind}`}>
        <div className="ct-row" style={{ '--d': depth } as React.CSSProperties}>
          <button type="button" className="ct-toggle" aria-expanded={isOpen(n.id)} onClick={() => toggle(n.id)}>
            <span className={`ct-chev${isOpen(n.id) ? ' is-open' : ''}`}>
              <Icon name="chevronRight" size={13} />
            </span>
            {index !== undefined && <span className="ct-index">{index}</span>}
            <span className="ct-title">{title}</span>
            {kind === 'section' && isGlobalKey(n.id + '.') && (
              <span className="ct-tag" title="Shared by every page">Site-wide</span>
            )}
            {kind === 'list' && <span className="ct-tag ct-tag--list">List</span>}
            <span className="ct-count">{count}</span>
            {changed && <span className="ve-dot" title="Has changes" />}
          </button>
          <button type="button" className="ct-locate" title="Show on page" aria-label={`Show ${title} on the page`} onClick={() => onFocus(e?.key ?? leaves(n)[0].key)}>
            <Icon name="search" size={13} />
          </button>
        </div>
        {isOpen(n.id) && <div className="ct-children">{kids.map((k) => renderNode(k, depth + 1))}</div>}
      </div>
    )

    function sortedChildrenIndex(item: Node) {
      // 1-based position of the item in its list
      const parentKey = item.id.slice(0, item.id.lastIndexOf('.'))
      const list = entries.find((x) => x.key === parentKey)
      const v = list ? ((content[list.key] ?? list.value) as Extract<ContentValue, { type: 'list' }>) : undefined
      const i = v?.items.findIndex((it) => it.id === item.seg) ?? -1
      return i >= 0 ? i + 1 : undefined
    }
  }

  return (
    <div className="ve-section">
      <h3 className="ve-title">Page content</h3>
      <p className="ve-hint">
        Everything editable on this page, in page order. Click an item to jump to it, or click it on the page. {entries.length} elements ·{' '}
        {edited} changed.
      </p>
      <input className="ve-search" placeholder="Search content…" value={q} onChange={(ev) => setQ(ev.target.value)} />
      {entries.length === 0 && <p className="ve-hint">Waiting for the site… make sure it uses the CMS SDK and allows being framed.</p>}
      {entries.length > 0 && (
        <div className="ct-tools">
          <button type="button" className="ve-link" onClick={() => setOpen(new Set(allIds()))}>
            Expand all
          </button>
          <button type="button" className="ve-link" onClick={() => setOpen(new Set())}>
            Collapse all
          </button>
        </div>
      )}
      <div className="ct-tree">{sections.map((s) => renderNode(s, 0))}</div>
      {query && !sections.length && <p className="ve-hint">Nothing matches “{q}”.</p>}
    </div>
  )
}
