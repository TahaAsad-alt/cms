'use client'
import { isGlobalKey, type ContentValue, type DiscoveredEntry } from '@cms/protocol'
import React, { useMemo, useState } from 'react'
import { buildTree, describeKey, humanizeSeg, itemTitle, leaves, previewValue, sortedChildren, type Names, type TreeNode } from '../../lib/contentTree'
import { useApp } from '../AppProvider'
import { Icon, Segmented, SearchBox, Spinner } from '../ui'
import { findNode, listOps } from './FieldEditors'
import type { PageEditor } from './usePageEditor'

const TYPE_ICON = { text: 'text', richText: 'text', image: 'image', link: 'link', list: 'list' } as const
type View = 'map' | 'tree'
const VIEW_KEY = 'cms-app:content-view'

/** How much of each kind a part of the page holds: texts, photos, links, cards. */
function kindsOf(n: TreeNode, content: PageEditor['content']) {
  const k = { texts: 0, images: 0, links: 0, cards: 0 }
  for (const e of leaves(n)) {
    if (e.type === 'text' || e.type === 'richText') k.texts++
    else if (e.type === 'image') k.images++
    else if (e.type === 'link') k.links++
    else if (e.type === 'list') k.cards += ((content[e.key] ?? e.value) as Extract<ContentValue, { type: 'list' }>).items.length
  }
  // fields inside cards are counted under the cards, not again as texts/photos
  return k
}

/**
 * The page as a list you can drill into: Sections → groups → lists → items → fields.
 * Tapping a field opens its editor in a sheet. Works without the preview, so it is quick on phones.
 */
export function ContentBrowser({
  ed,
  names,
  scope,
  resolveUrl,
  pageLabel,
  onShow,
}: {
  ed: PageEditor
  names?: Names
  scope: 'all' | 'global'
  resolveUrl: (u?: string) => string
  pageLabel?: string
  onShow?: (key: string) => void
}) {
  const { t } = useApp()
  const [stack, setStack] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [view, setViewState] = useState<View>(() => (typeof window !== 'undefined' && localStorage.getItem(VIEW_KEY) === 'tree' ? 'tree' : 'map'))
  const setView = (v: View) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {}
  }
  const tree = useMemo(() => buildTree(ed.entries), [ed.entries])
  const lang = t.lang
  const at = stack.length ? findNode(tree, stack[stack.length - 1]) : tree
  const inScope = (n: TreeNode) => scope === 'all' || isGlobalKey(n.id + '.')

  const titleOf = (n: TreeNode, depth: number) =>
    n.isItem ? itemTitle(n, ed.content, lang) : depth === 0 || !n.entry ? names?.[n.id] ?? n.entry?.label ?? humanizeSeg(n.seg, lang) : n.entry.label ?? humanizeSeg(n.seg, lang)

  const open = (e: DiscoveredEntry) => ed.setSelection({ key: e.key, valueType: e.type, value: ed.content[e.key] ?? e.value, label: e.label })

  if (!ed.entries.length) {
    return (
      <div className="pad">
        {ed.status === 'loading' || !ed.discovered ? <Spinner label={t('ed.waiting')} /> : <p className="muted center">{t('ed.noContent')}</p>}
      </div>
    )
  }

  // ---------- search: flat results with where they are
  const query = q.trim().toLowerCase()
  if (query) {
    const hits = ed.entries.filter((e) => {
      if (scope === 'global' && !isGlobalKey(e.key)) return false
      const v = ed.content[e.key] ?? e.value
      return `${e.label ?? ''} ${humanizeSeg(e.key.split('.').pop() ?? '', lang)} ${previewValue(v)} ${names?.[e.key.split('.').slice(0, 2).join('.')] ?? ''}`
        .toLowerCase()
        .includes(query)
    })
    return (
      <div className="browser">
        <SearchBox value={q} onChange={setQ} placeholder={t('ed.searchContent')} />
        {hits.length === 0 && <p className="muted center">{t('c.noResults', { q })}</p>}
        <div className="list">
          {hits.slice(0, 80).map((e) => (
            <FieldRow key={e.key} e={e} v={ed.content[e.key] ?? e.value} changed={!!ed.content[e.key]} onOpen={() => open(e)} where={describeKey(e.key, ed.entries, ed.content, names, lang).slice(0, -1).join(' › ')} resolveUrl={resolveUrl} />
          ))}
        </div>
      </div>
    )
  }

  // ---------- top level: the page as a map or a tree
  const depth = stack.length
  const order = new Map(ed.entries.map((e, i) => [e.key, i]))
  const firstKey = (n: TreeNode) => leaves(n).sort((a, b) => (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0))[0]?.key

  if (depth === 0) {
    const sections = at ? sortedChildren(at, ed.content).filter(inScope) : []
    return (
      <div className="browser">
        <SearchBox value={q} onChange={setQ} placeholder={t('ed.searchContent')} />
        <Segmented
          label={t('ed.viewLabel')}
          value={view}
          onChange={setView}
          options={[
            { value: 'map', label: t('ed.viewMap'), icon: 'pages' },
            { value: 'tree', label: t('ed.viewTree'), icon: 'list' },
          ]}
        />
        {view === 'map' ? (
          <PageMap
            sections={sections}
            ed={ed}
            pageLabel={pageLabel}
            titleOf={(n) => titleOf(n, 0)}
            resolveUrl={resolveUrl}
            onOpen={(n) => setStack([n.id])}
            onShow={onShow ? (n) => { const k = firstKey(n); if (k) onShow(k) } : undefined}
          />
        ) : (
          <PageTree
            sections={sections}
            ed={ed}
            pageLabel={pageLabel}
            titleOf={titleOf}
            onField={open}
            onShow={onShow ? (n) => { const k = firstKey(n); if (k) onShow(k) } : undefined}
          />
        )}
      </div>
    )
  }

  // ---------- drill-down
  const kids = at ? sortedChildren(at, ed.content).filter((n) => depth > 0 || inScope(n)) : []
  const listEntry = at?.entry?.type === 'list' ? at.entry : undefined
  const listValue = listEntry ? ((ed.content[listEntry.key] ?? listEntry.value) as Extract<ContentValue, { type: 'list' }>) : undefined

  return (
    <div className="browser">
      {depth === 0 ? (
        <SearchBox value={q} onChange={setQ} placeholder={t('ed.searchContent')} />
      ) : (
        <div className="drill-head">
          <button className="icon-btn" onClick={() => setStack((s) => s.slice(0, -1))} aria-label={t('c.back')}>
            <Icon name="back" size={20} />
          </button>
          <div className="drill-crumbs">
            {stack.map((id, i) => {
              const n = findNode(tree, id)
              return (
                <React.Fragment key={id}>
                  {i > 0 && <Icon name="chevronRight" size={11} />}
                  <button className={i === stack.length - 1 ? 'on' : ''} onClick={() => setStack((s) => s.slice(0, i + 1))}>
                    {n ? titleOf(n, i) : id}
                  </button>
                </React.Fragment>
              )
            })}
          </div>
        </div>
      )}

      {listEntry && listValue && (
        <div className="list-bar">
          <span>
            <Icon name="list" size={16} /> {listValue.items.length === 1 ? t('ed.item') : t('ed.items', { n: listValue.items.length })}
          </span>
          <button className="btn btn--small" onClick={() => open(listEntry)}>
            <Icon name="edit" size={15} /> {t('f.edit')}
          </button>
          <button className="btn btn--small" onClick={() => listValue.items.length && listOps(ed, listEntry.key, listValue).duplicate(listValue.items[listValue.items.length - 1].id)}>
            <Icon name="plus" size={15} /> {t('f.add')}
          </button>
        </div>
      )}

      <div className={depth === 0 ? 'cards' : 'list'}>
        {kids.map((n) => {
          const isLeaf = !n.children.size && n.entry
          if (isLeaf && n.entry) {
            const e = n.entry
            return <FieldRow key={n.id} e={e} v={ed.content[e.key] ?? e.value} changed={!!ed.content[e.key]} onOpen={() => open(e)} resolveUrl={resolveUrl} />
          }
          const all = leaves(n)
          const changed = all.some((x) => ed.content[x.key])
          const isList = n.entry?.type === 'list'
          const lv = isList ? ((ed.content[n.entry!.key] ?? n.entry!.value) as Extract<ContentValue, { type: 'list' }>) : undefined
          const thumb = all.find((x) => x.type === 'image')
          const thumbV = thumb ? ((ed.content[thumb.key] ?? thumb.value) as Extract<ContentValue, { type: 'image' }>) : undefined
          const count = lv ? (lv.items.length === 1 ? t('ed.item') : t('ed.items', { n: lv.items.length })) : t('ed.fields', { n: all.filter((x) => x.type !== 'list').length })
          const index = n.isItem && listValue ? listValue.items.findIndex((x) => x.id === n.seg) + 1 : 0
          return (
            <button key={n.id} className={depth === 0 ? 'card section-card' : 'row'} onClick={() => setStack((s) => [...s, n.id])}>
              {depth === 0 ? (
                <>
                  <span className="section-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {thumbV?.src ? <img src={resolveUrl(thumbV.src)} alt="" loading="lazy" onError={(ev) => ((ev.currentTarget as HTMLImageElement).style.visibility = 'hidden')} /> : <Icon name={isGlobalKey(n.id + '.') ? 'globe' : 'pages'} size={20} />}
                  </span>
                  <span className="row-main">
                    <b>{titleOf(n, depth)}</b>
                    <small>
                      {isGlobalKey(n.id + '.') && <span className="tag">{t('ed.siteWide')}</span>} {count}
                    </small>
                  </span>
                </>
              ) : (
                <>
                  <span className="row-icon">{index ? <span className="item-num">{index}</span> : <Icon name={isList ? 'list' : 'pages'} size={17} />}</span>
                  <span className="row-main">
                    <b>{titleOf(n, depth)}</b>
                    <small>{count}</small>
                  </span>
                </>
              )}
              {changed && <span className="dot" title={t('ed.changed')} />}
              <Icon name="chevronRight" size={16} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function FieldRow({ e, v, changed, onOpen, where, resolveUrl }: { e: DiscoveredEntry; v: ContentValue; changed: boolean; onOpen: () => void; where?: string; resolveUrl: (u?: string) => string }) {
  const { t } = useApp()
  const name = e.label ?? humanizeSeg(e.key.split('.').pop() ?? '', t.lang)
  return (
    <button className="row field-row" onClick={onOpen}>
      <span className="row-icon">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {v?.type === 'image' && v.src ? <img src={resolveUrl(v.src)} alt="" loading="lazy" onError={(ev) => ((ev.currentTarget as HTMLImageElement).style.visibility = 'hidden')} /> : <Icon name={TYPE_ICON[e.type]} size={17} />}
      </span>
      <span className="row-main">
        {where && <small className="row-where">{where}</small>}
        <b>{name}</b>
        <small className="row-value">{(v?.type === 'list' ? (v.items.length === 1 ? t('ed.item') : t('ed.items', { n: v.items.length })) : previewValue(v)) || '—'}</small>
      </span>
      {changed && <span className="dot" title={t('ed.changed')} />}
      <Icon name="chevronRight" size={16} />
    </button>
  )
}

/** Small chips: how many texts, photos, links and cards a part holds. */
function KindChips({ n, ed }: { n: TreeNode; ed: PageEditor }) {
  const { t } = useApp()
  const k = kindsOf(n, ed.content)
  const chips: [number, 'text' | 'image' | 'link' | 'list', string][] = [
    [k.texts, 'text', t('ed.kTexts')],
    [k.images, 'image', t('ed.kImages')],
    [k.links, 'link', t('ed.kLinks')],
    [k.cards, 'list', t('ed.kCards')],
  ]
  return (
    <span className="kind-chips">
      {chips
        .filter(([c]) => c > 0)
        .map(([c, icon, label]) => (
          <span key={icon} className="kind-chip" title={label} aria-label={`${c} ${label}`}>
            <Icon name={icon} size={12} />
            {c}
          </span>
        ))}
    </span>
  )
}

/** The page drawn top to bottom: numbered sections on a line, like a site map. */
function PageMap({
  sections,
  ed,
  pageLabel,
  titleOf,
  resolveUrl,
  onOpen,
  onShow,
}: {
  sections: TreeNode[]
  ed: PageEditor
  pageLabel?: string
  titleOf: (n: TreeNode) => string
  resolveUrl: (u?: string) => string
  onOpen: (n: TreeNode) => void
  onShow?: (n: TreeNode) => void
}) {
  const { t } = useApp()
  return (
    <div className="pmap">
      <div className="pmap-head">
        <span className="pmap-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        <b>{pageLabel}</b>
        <small>{t('ed.sectionsCount', { n: sections.length })}</small>
      </div>
      <p className="pmap-hint">{t('ed.mapHint')}</p>
      <div className="pmap-edge">{t('ed.topOfPage')}</div>
      <ol className="pmap-list">
        {sections.map((n, i) => {
          const num = sections.slice(0, i + 1).filter((x) => !isGlobalKey(x.id + '.')).length
          const all = leaves(n)
          const changed = all.some((x) => ed.content[x.key])
          const global = isGlobalKey(n.id + '.')
          const thumb = all.find((x) => x.type === 'image')
          const thumbV = thumb ? ((ed.content[thumb.key] ?? thumb.value) as Extract<ContentValue, { type: 'image' }>) : undefined
          return (
            <li key={n.id} className={`pmap-item${global ? ' pmap-item--global' : ''}`}>
              <span className="pmap-num" aria-hidden>
                {global ? <Icon name="globe" size={14} /> : num}
              </span>
              <div className="pmap-card">
                <button className="pmap-open" onClick={() => onOpen(n)}>
                  <span className="section-thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {thumbV?.src ? <img src={resolveUrl(thumbV.src)} alt="" loading="lazy" onError={(ev) => ((ev.currentTarget as HTMLImageElement).style.visibility = 'hidden')} /> : <Icon name={global ? 'globe' : 'pages'} size={20} />}
                  </span>
                  <span className="row-main">
                    <b>{titleOf(n)}</b>
                    <small>{global && <span className="tag">{t('ed.siteWide')}</span>}</small>
                    <KindChips n={n} ed={ed} />
                  </span>
                  {changed && <span className="dot" title={t('ed.changed')} />}
                  <Icon name="chevronRight" size={16} />
                </button>
                {onShow && (
                  <button className="icon-btn pmap-eye" onClick={() => onShow(n)} aria-label={t('f.showOnPage')} title={t('f.showOnPage')}>
                    <Icon name="eye" size={18} />
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <div className="pmap-edge">{t('ed.bottomOfPage')}</div>
    </div>
  )
}

/** Everything on the page as an outline that opens and closes: Page › sections › groups › cards › items. */
function PageTree({
  sections,
  ed,
  pageLabel,
  titleOf,
  onField,
  onShow,
}: {
  sections: TreeNode[]
  ed: PageEditor
  pageLabel?: string
  titleOf: (n: TreeNode, depth: number) => string
  onField: (e: DiscoveredEntry) => void
  onShow?: (n: TreeNode) => void
}) {
  const { t } = useApp()
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set())
  const toggle = (id: string) =>
    setOpenIds((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  const allIds = () => {
    const ids: string[] = []
    const walk = (n: TreeNode) => {
      if (n.children.size) {
        ids.push(n.id)
        n.children.forEach(walk)
      }
    }
    sections.forEach(walk)
    return ids
  }

  const renderNode = (n: TreeNode, depth: number, index: number, parentList?: Extract<ContentValue, { type: 'list' }>): React.ReactNode => {
    const isLeaf = !n.children.size && n.entry
    if (isLeaf && n.entry) {
      const e = n.entry
      const v = ed.content[e.key] ?? e.value
      return (
        <li key={n.id}>
          <button className="ptree-row ptree-leaf" onClick={() => onField(e)}>
            <span className="ptree-caret" aria-hidden />
            <span className={`ptree-icon ptree-icon--${e.type}`}>
              <Icon name={TYPE_ICON[e.type]} size={14} />
            </span>
            <span className="ptree-name">{e.label ?? humanizeSeg(e.key.split('.').pop() ?? '', t.lang)}</span>
            <span className="ptree-value">{previewValue(v) || '—'}</span>
            {ed.content[e.key] && <span className="dot" title={t('ed.changed')} />}
          </button>
        </li>
      )
    }
    const isOpen = openIds.has(n.id)
    const isList = n.entry?.type === 'list'
    const lv = isList ? ((ed.content[n.entry!.key] ?? n.entry!.value) as Extract<ContentValue, { type: 'list' }>) : undefined
    const changed = leaves(n).some((x) => ed.content[x.key])
    const global = depth === 0 && isGlobalKey(n.id + '.')
    const itemNo = n.isItem && parentList ? parentList.items.findIndex((x) => x.id === n.seg) + 1 : 0
    const kids = sortedChildren(n, ed.content)
    return (
      <li key={n.id}>
        <div className={`ptree-row${depth === 0 ? ' ptree-section' : ''}`}>
          <button className="ptree-toggle" onClick={() => toggle(n.id)} aria-expanded={isOpen}>
            <span className={`ptree-caret${isOpen ? ' open' : ''}`} aria-hidden>
              <Icon name="chevronRight" size={14} />
            </span>
            {depth === 0 ? (
              <span className={`ptree-badge${global ? ' ptree-badge--global' : ''}`} title={global ? t('ed.siteWide') : undefined}>{global ? <Icon name="globe" size={12} /> : sections.slice(0, index + 1).filter((x) => !isGlobalKey(x.id + '.')).length}</span>
            ) : itemNo ? (
              <span className="item-num">{itemNo}</span>
            ) : (
              <span className="ptree-icon">
                <Icon name={isList ? 'list' : 'pages'} size={14} />
              </span>
            )}
            <span className="ptree-name">{titleOf(n, depth)}</span>
            {lv ? <span className="ptree-count">{lv.items.length === 1 ? t('ed.item') : t('ed.items', { n: lv.items.length })}</span> : depth === 0 ? <KindChips n={n} ed={ed} /> : null}
            {changed && <span className="dot" title={t('ed.changed')} />}
          </button>
          {isList && n.entry && (
            <button className="btn btn--small ptree-act" onClick={() => onField(n.entry!)}>
              <Icon name="edit" size={14} /> {t('ed.editList')}
            </button>
          )}
          {depth === 0 && onShow && (
            <button className="icon-btn ptree-act" onClick={() => onShow(n)} aria-label={t('f.showOnPage')} title={t('f.showOnPage')}>
              <Icon name="eye" size={16} />
            </button>
          )}
        </div>
        {isOpen && <ul className="ptree-children">{kids.map((c, i) => renderNode(c, depth + 1, i, lv))}</ul>}
      </li>
    )
  }

  return (
    <div className="ptree">
      <div className="ptree-bar">
        <p className="pmap-hint">{t('ed.treeHint')}</p>
        <button className="btn btn--small" onClick={() => setOpenIds(new Set(allIds()))}>
          {t('ed.expandAll')}
        </button>
        <button className="btn btn--small" onClick={() => setOpenIds(new Set())}>
          {t('ed.collapseAll')}
        </button>
      </div>
      <div className="ptree-box">
        <div className="ptree-root">
          <Icon name="home" size={16} />
          <b>{pageLabel}</b>
          <small>{t('ed.sectionsCount', { n: sections.length })}</small>
        </div>
        <ul className="ptree-children ptree-top">{sections.map((n, i) => renderNode(n, 0, i))}</ul>
      </div>
      {sections.some((n) => isGlobalKey(n.id + '.')) && (
        <p className="ptree-legend">
          <span className="ptree-badge ptree-badge--global">
            <Icon name="globe" size={12} />
          </span>
          {t('ed.siteWide')}
        </p>
      )}
    </div>
  )
}
