'use client'
import { isGlobalKey, type ContentMap, type ContentValue, type DiscoveredEntry } from '@cms/protocol'
import React, { useMemo, useState } from 'react'
import { Icon } from '../../components/admin/icons'
import { useT } from '../../i18n/client'
import { buildTree, humanizeSeg, itemTitle, leaves, previewValue, sortedChildren, type Names, type TreeNode as Node } from '../../lib/contentTree'

/**
 * The "Page content" outline: every editable element on the page as a tree that mirrors the page,
 * top to bottom:  Section → (group) → List → Item → Field. Tree logic lives in lib/contentTree.
 */
export { describeKey, fieldWords, humanizeSeg, previewValue } from '../../lib/contentTree'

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
  const t = useT()
  const lang = t.lang
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Set<string>>(() => new Set())
  const tree = useMemo(() => buildTree(entries), [entries])
  const edited = Object.keys(content).length
  const query = q.trim().toLowerCase()
  const sectionName = (key: string) => names[key.split('.').slice(0, 2).join('.')] ?? ''

  const matches = (e: DiscoveredEntry) =>
    !query || `${e.key} ${e.label ?? ''} ${sectionName(e.key)} ${humanizeSeg(e.key.split('.').pop() ?? '', lang)} ${previewValue(content[e.key] ?? e.value)}`.toLowerCase().includes(query)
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
          <span className={`ve-badge ve-badge--${e.type}`}>{t(`type.${e.type}`)}</span>
          <span className="ct-field-text">
            <span className="ct-field-name">{e.label ?? humanizeSeg(n.seg, lang)}</span>
            <span className="ct-field-value">{previewValue(v, t) || '—'}</span>
          </span>
          {content[e.key] && <span className="ve-dot" title={t('tree.changed')} />}
        </button>
      )
    }

    // ---------- branch: section / group / list / list item
    const kind = depth === 0 ? 'section' : e?.type === 'list' ? 'list' : n.isItem ? 'item' : 'group'
    const title = n.isItem ? itemTitle(n, content, lang) : names[n.id] ?? e?.label ?? humanizeSeg(n.seg, lang)
    const count = e?.type === 'list' ? previewValue(content[e.key] ?? e.value, t) : `${leaves(n).length}`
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
              <span className="ct-tag" title={t('tree.siteWideTip')}>{t('ve.siteWide')}</span>
            )}
            {kind === 'list' && <span className="ct-tag ct-tag--list">{t('type.list')}</span>}
            <span className="ct-count">{count}</span>
            {changed && <span className="ve-dot" title={t('tree.hasChanges')} />}
          </button>
          <button type="button" className="ct-locate" title={t('tree.showOnPage')} aria-label={`${t('tree.showOnPage')}: ${title}`} onClick={() => onFocus(e?.key ?? leaves(n)[0].key)}>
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
      <h3 className="ve-title">{t('tree.title')}</h3>
      <p className="ve-hint">
        {t('tree.hint')} <b>{t('tree.count', { n: entries.length, c: edited })}</b>
      </p>
      <input className="ve-search" placeholder={t('tree.search')} value={q} onChange={(ev) => setQ(ev.target.value)} />
      {entries.length === 0 && <p className="ve-hint">{t('tree.waiting')}</p>}
      {entries.length > 0 && (
        <div className="ct-tools">
          <button type="button" className="ve-link" onClick={() => setOpen(new Set(allIds()))}>
            {t('tree.expandAll')}
          </button>
          <button type="button" className="ve-link" onClick={() => setOpen(new Set())}>
            {t('tree.collapseAll')}
          </button>
        </div>
      )}
      <div className="ct-tree">{sections.map((s) => renderNode(s, 0))}</div>
      {query && !sections.length && <p className="ve-hint">{t('tree.noResults', { q })}</p>}
    </div>
  )
}
