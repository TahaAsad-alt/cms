'use client'
/**
 * Websites → a site → "Section names". Replaces Payload's plain array UI with the site's real pages:
 * every page the visual editor has seen, with its sections listed underneath and a name box beside each.
 * Still stores the same `sectionNames` array ({ key, name } rows), so nothing else changes.
 */
import type { DiscoveredEntry } from '@cms/protocol'
import { GLOBAL_PATH } from '@cms/protocol'
import { useDocumentInfo, useForm } from '@payloadcms/ui'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../../i18n/client'
import { humanizeSeg } from '../../lib/contentTree'
import { pageName } from '../../lib/pageName'
import { Icon } from './icons'

type Row = { key: string; name: string }
type Section = { key: string; auto: string; count: number; order: number }
type PageGroup = { path: string; title: string; sections: Section[] }
type Props = { path?: string; schemaPath?: string }

/** "home.hero.title" -> "home.hero" */
const sectionOf = (key: string) => key.split('.').slice(0, 2).join('.')

export function SectionNames(props: Props) {
  const t = useT()
  const path = props.path ?? 'sectionNames'
  const schemaPath = props.schemaPath ?? path
  const { id } = useDocumentInfo()
  const { getDataByPath, dispatchFields, addFieldRow, removeFieldRow, setModified } = useForm()

  const [rows, setRows] = useState<Row[]>(() => ((getDataByPath<Row[]>(path) ?? []) as Row[]).map((r) => ({ key: r?.key ?? '', name: r?.name ?? '' })))
  const rowsRef = useRef(rows)
  const [registries, setRegistries] = useState<{ path: string; entries: DiscoveredEntry[] }[] | null>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const [draft, setDraft] = useState<Row>({ key: '', name: '' })

  useEffect(() => {
    if (!id) return setRegistries([])
    fetch(`/api/registries?where[site][equals]=${id}&depth=0&limit=500&sort=path`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setRegistries(((j.docs ?? []) as { path: string; entries: DiscoveredEntry[] }[]).map((d) => ({ path: d.path, entries: d.entries ?? [] }))))
      .catch(() => setRegistries([]))
  }, [id])

  /** Writes the full list back into Payload's form state (same array field, so saving works as before). */
  const commit = (next: Row[]) => {
    const prev = rowsRef.current
    const shared = Math.min(prev.length, next.length)
    for (let i = 0; i < shared; i++) {
      if (prev[i].key !== next[i].key) dispatchFields({ type: 'UPDATE', path: `${path}.${i}.key`, value: next[i].key })
      if (prev[i].name !== next[i].name) dispatchFields({ type: 'UPDATE', path: `${path}.${i}.name`, value: next[i].name })
    }
    for (let i = prev.length; i < next.length; i++) {
      addFieldRow({
        path,
        schemaPath,
        rowIndex: i,
        subFieldState: {
          key: { value: next[i].key, initialValue: undefined, valid: true },
          name: { value: next[i].name, initialValue: undefined, valid: true },
        },
      })
    }
    for (let i = prev.length - 1; i >= next.length; i--) removeFieldRow({ path, rowIndex: i })
    setModified(true)
    rowsRef.current = next
    setRows(next)
  }

  const nameFor = (key: string) => rows.find((r) => r.key === key)?.name ?? ''
  const setName = (key: string, name: string) => {
    const i = rows.findIndex((r) => r.key === key)
    if (i === -1) return name.trim() ? commit([...rows, { key, name }]) : undefined
    // an emptied box goes back to the automatic name: drop the row instead of saving a blank
    if (!name.trim()) return commit(rows.filter((_, j) => j !== i))
    commit(rows.map((r, j) => (j === i ? { ...r, name } : r)))
  }

  /** Pages with their sections, in page order; header & footer last. */
  const pages = useMemo<PageGroup[]>(() => {
    if (!registries) return []
    const byPath = new Map<string, Map<string, Section>>()
    const owner = new Map<string, string>()
    // site-wide sections belong to the header & footer group, wherever they were seen first
    const sorted = [...registries].sort((a, b) => Number(b.path === GLOBAL_PATH) - Number(a.path === GLOBAL_PATH))
    for (const reg of sorted) {
      reg.entries.forEach((e, i) => {
        if (!e?.key || !e.key.includes('.')) return
        const s = sectionOf(e.key)
        const target = s.startsWith('global.') && registries.some((r) => r.path === GLOBAL_PATH) ? GLOBAL_PATH : owner.get(s) ?? reg.path
        owner.set(s, target)
        if (!byPath.has(target)) byPath.set(target, new Map())
        const m = byPath.get(target)!
        const cur = m.get(s)
        if (cur) cur.count++
        else m.set(s, { key: s, auto: humanizeSeg(s.split('.')[1] ?? s, t.lang), count: 1, order: i })
      })
    }
    const rank = (p: string) => (p === '/' ? 0 : p === GLOBAL_PATH ? 2 : 1)
    return [...byPath.entries()]
      .map(([p, m]) => ({ path: p, title: pageName(p, t.lang), sections: [...m.values()].sort((a, b) => a.order - b.order) }))
      .sort((a, b) => rank(a.path) - rank(b.path) || a.path.localeCompare(b.path))
  }, [registries, t.lang])

  const knownSections = useMemo(() => new Set(pages.flatMap((p) => p.sections.map((s) => s.key))), [pages])
  const otherRows = rows.map((r, i) => ({ ...r, i })).filter((r) => !knownSections.has(r.key))
  const totalSections = knownSections.size
  const namedSections = rows.filter((r) => knownSections.has(r.key) && r.name.trim()).length

  const q = query.trim().toLowerCase()
  const matches = (s: Section, page: PageGroup) =>
    !q || [s.key, s.auto, nameFor(s.key), page.title, page.path].some((x) => x.toLowerCase().includes(q))
  const visiblePages = pages.map((p) => ({ ...p, shown: p.sections.filter((s) => matches(s, p)) })).filter((p) => p.shown.length)
  const isOpen = (p: string) => (q ? true : open[p] ?? pages.length <= 3)
  const setAll = (v: boolean) => setOpen(Object.fromEntries(pages.map((p) => [p.path, v])))

  const addOther = () => {
    const key = draft.key.trim()
    if (!key || !draft.name.trim()) return
    const i = rows.findIndex((r) => r.key === key)
    commit(i === -1 ? [...rows, { key, name: draft.name }] : rows.map((r, j) => (j === i ? { key, name: draft.name } : r)))
    setDraft({ key: '', name: '' })
  }

  return (
    <div className="field-type cms-names">
      <div className="cms-names__head">
        <div>
          <h3>{t('names.title')}</h3>
          <p className="cms-muted">{t('names.hint')}</p>
        </div>
      </div>

      <div className="cms-names__toolbar">
        <label className="cms-names__search">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('names.search')} />
          {query && (
            <button type="button" aria-label={t('names.clearSearch')} onClick={() => setQuery('')}>
              <Icon name="close" size={13} />
            </button>
          )}
        </label>
        {totalSections > 0 && (
          <>
            <span className="cms-names__progress" title={t('names.count', { c: namedSections, n: totalSections })}>
              <span style={{ width: `${(namedSections / totalSections) * 100}%` }} />
            </span>
            <span className="cms-muted cms-names__countText">{t('names.count', { c: namedSections, n: totalSections })}</span>
            <span style={{ flex: 1 }} />
            <button type="button" className="cms-names__link" onClick={() => setAll(true)}>{t('tree.expandAll')}</button>
            <button type="button" className="cms-names__link" onClick={() => setAll(false)}>{t('tree.collapseAll')}</button>
          </>
        )}
      </div>

      {registries === null && <p className="cms-muted cms-names__empty">{t('names.loading')}</p>}
      {registries !== null && pages.length === 0 && <p className="cms-muted cms-names__empty">{t('names.empty')}</p>}
      {q && pages.length > 0 && visiblePages.length === 0 && <p className="cms-muted cms-names__empty">{t('tree.noResults', { q: query })}</p>}

      <div className="cms-names__pages">
        {visiblePages.map((p) => {
          const expanded = isOpen(p.path)
          const named = p.sections.filter((s) => nameFor(s.key).trim()).length
          return (
            <section key={p.path} className={`cms-names__page${expanded ? ' is-open' : ''}`}>
              <button type="button" className="cms-names__pageHead" aria-expanded={expanded} onClick={() => setOpen({ ...open, [p.path]: !expanded })}>
                <span className="cms-names__chev"><Icon name="chevronRight" size={15} /></span>
                <span className="cms-names__pageIcon"><Icon name={p.path === GLOBAL_PATH ? 'globe' : p.path === '/' ? 'home' : 'pages'} size={16} /></span>
                <span className="cms-names__pageTitle">{p.title}</span>
                {p.path !== GLOBAL_PATH && <code className="cms-names__path">{p.path}</code>}
                <span style={{ flex: 1 }} />
                <span className={`cms-names__badge${named === p.sections.length ? ' is-done' : ''}`}>
                  {t('names.pageCount', { c: named, n: p.sections.length })}
                </span>
              </button>
              {expanded && (
                <ul className="cms-names__list">
                  {p.shown.map((s) => (
                    <SectionRow key={s.key} section={s} value={nameFor(s.key)} onChange={(v) => setName(s.key, v)} t={t} />
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>

      {(otherRows.length > 0 || registries !== null) && !q && (
        <details className="cms-names__other" open={otherRows.length > 0 || pages.length === 0}>
          <summary>
            {t('names.other')} {otherRows.length > 0 && <span className="cms-names__badge">{otherRows.length}</span>}
          </summary>
          <p className="cms-muted">{t('names.otherHint')}</p>
          {otherRows.map((r) => (
            <div key={r.i} className="cms-names__otherRow">
              <input className="cms-input cms-names__mono" value={r.key} placeholder={t('names.keyPh')}
                onChange={(e) => commit(rows.map((x, j) => (j === r.i ? { ...x, key: e.target.value } : x)))} />
              <input className="cms-input" value={r.name} placeholder={t('names.namePh')}
                onChange={(e) => commit(rows.map((x, j) => (j === r.i ? { ...x, name: e.target.value } : x)))} />
              <button type="button" className="cms-names__icon" title={t('names.remove')} aria-label={t('names.remove')}
                onClick={() => commit(rows.filter((_, j) => j !== r.i))}>
                <Icon name="trash" size={15} />
              </button>
            </div>
          ))}
          <div className="cms-names__otherRow is-new">
            <input className="cms-input cms-names__mono" value={draft.key} placeholder={t('names.keyPh')}
              onChange={(e) => setDraft({ ...draft, key: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addOther())} />
            <input className="cms-input" value={draft.name} placeholder={t('names.namePh')}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addOther())} />
            <button type="button" className="cms-names__add" disabled={!draft.key.trim() || !draft.name.trim()} onClick={addOther}>
              <Icon name="plus" size={14} /> {t('names.add')}
            </button>
          </div>
        </details>
      )}
    </div>
  )
}

function SectionRow({ section, value, onChange, t }: { section: Section; value: string; onChange: (v: string) => void; t: ReturnType<typeof useT> }) {
  const named = !!value.trim()
  return (
    <li className={`cms-names__row${named ? ' is-named' : ''}`}>
      <div className="cms-names__label">
        <span className="cms-names__auto">{section.auto}</span>
        <span className="cms-names__meta">
          <code>{section.key}</code> · {section.count === 1 ? t('tree.item') : t('tree.items', { n: section.count })}
        </span>
      </div>
      <div className="cms-names__inputWrap">
        <input
          className="cms-input"
          value={value}
          placeholder={section.auto}
          aria-label={t('names.nameFor', { s: section.auto })}
          onChange={(e) => onChange(e.target.value)}
        />
        {named && (
          <button type="button" className="cms-names__icon" title={t('names.clear')} aria-label={t('names.clear')} onClick={() => onChange('')}>
            <Icon name="undo" size={14} />
          </button>
        )}
      </div>
    </li>
  )
}
