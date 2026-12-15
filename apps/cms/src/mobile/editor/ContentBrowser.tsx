'use client'
import { isGlobalKey, type ContentValue, type DiscoveredEntry } from '@cms/protocol'
import React, { useMemo, useState } from 'react'
import { buildTree, describeKey, humanizeSeg, itemTitle, leaves, previewValue, sortedChildren, type Names, type TreeNode } from '../../lib/contentTree'
import { useApp } from '../AppProvider'
import { Icon, SearchBox, Spinner } from '../ui'
import { findNode, listOps } from './FieldEditors'
import type { PageEditor } from './usePageEditor'

const TYPE_ICON = { text: 'text', richText: 'text', image: 'image', link: 'link', list: 'list' } as const

/**
 * The page as a list you can drill into: Sections → groups → lists → items → fields.
 * Tapping a field opens its editor in a sheet. Works without the preview, so it is quick on phones.
 */
export function ContentBrowser({ ed, names, scope, resolveUrl }: { ed: PageEditor; names?: Names; scope: 'all' | 'global'; resolveUrl: (u?: string) => string }) {
  const { t } = useApp()
  const [stack, setStack] = useState<string[]>([])
  const [q, setQ] = useState('')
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

  // ---------- drill-down
  const depth = stack.length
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
