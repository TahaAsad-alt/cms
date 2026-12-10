'use client'
/**
 * Form view for a page's content map: every key the site renders (auto-registered by the visual
 * editor) with its current or default value. Works without opening the site.
 * Layout: pill tabs per page section, label on the left, field on the right.
 */
import type { ContentMap, ContentValue, DiscoveredEntry, ImageValue } from '@cms/protocol'
import { useField, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useMemo, useState } from 'react'
import { imageFromMedia, MediaLibrary } from '../views/VisualEditor/MediaLibrary'
import '../views/VisualEditor/styles.css'

type Props = { path?: string; field?: { label?: string } }

const humanize = (s: string) =>
  s
    .replace(/[-_]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (c) => c.toUpperCase())

/** "home.hero.title" -> section "Hero"; "global.footer.links.x1.label" -> "Footer" */
const sectionOf = (key: string) => key.split('.')[1] ?? key
const fieldLabel = (e: DiscoveredEntry) => e.label || humanize(e.key.split('.').pop() || e.key)

export function ContentFields(props: Props) {
  const { value, setValue } = useField<ContentMap>({ path: props.path ?? 'content' })
  const site = useFormFields(([f]) => f.site?.value) as string | number | undefined
  const pagePath = useFormFields(([f]) => f.path?.value) as string | undefined
  const [entries, setEntries] = useState<DiscoveredEntry[]>([])
  const [filter, setFilter] = useState('')
  const [tab, setTab] = useState<string>('all')
  const [raw, setRaw] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [picking, setPicking] = useState<string | null>(null)
  const content = useMemo(() => value ?? {}, [value])

  useEffect(() => {
    if (!site || !pagePath) return
    fetch(`/api/registry?site=${site}&path=${encodeURIComponent(pagePath)}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setEntries(j.entries ?? []))
      .catch(() => {})
    fetch(`/api/sites/${site}?depth=0`, { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => setPreviewUrl(j.previewUrl ?? ''))
      .catch(() => {})
  }, [site, pagePath])

  const resolve = (u?: string) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : previewUrl ? previewUrl.replace(/\/$/, '') + (u.startsWith('/') ? u : '/' + u) : u)

  const all = useMemo(() => {
    const keys = new Map<string, DiscoveredEntry>()
    for (const e of entries) keys.set(e.key, e)
    for (const [k, v] of Object.entries(content)) if (!keys.has(k)) keys.set(k, { key: k, type: v.type, value: v })
    return [...keys.values()].filter((e) => e.type !== 'list')
  }, [entries, content])

  const sections = useMemo(() => [...new Set(all.map((e) => sectionOf(e.key)))], [all])
  const rows = all
    .filter((e) => tab === 'all' || sectionOf(e.key) === tab)
    .filter((e) => !filter || (e.key + (e.label ?? '') + JSON.stringify(content[e.key] ?? e.value)).toLowerCase().includes(filter.toLowerCase()))

  const set = (key: string, v: ContentValue | null) => {
    const next = { ...content }
    if (v === null) delete next[key]
    else next[key] = v
    setValue(next)
  }

  const grouped = new Map<string, DiscoveredEntry[]>()
  for (const r of rows) grouped.set(sectionOf(r.key), [...(grouped.get(sectionOf(r.key)) ?? []), r])
  const editedCount = Object.keys(content).length

  return (
    <div className="field-type cms-form">
      <div className="cms-form__bar">
        <h3>Page content</h3>
        <span className="cms-muted" style={{ fontSize: 13 }}>
          {editedCount} changed · {entries.length} editable on the page
        </span>
        <span style={{ flex: 1 }} />
        <input className="cms-input" style={{ width: 220 }} placeholder="Search text…" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" className="cms-btn" onClick={() => setRaw(!raw)}>
          {raw ? 'Form' : 'JSON'}
        </button>
      </div>

      {all.length === 0 && (
        <p className="cms-muted">Nothing registered yet. Open this page in the visual editor once and every editable element on it will show up here.</p>
      )}

      {raw ? (
        <textarea
          className="cms-input"
          style={{ minHeight: 400, fontFamily: 'ui-monospace, monospace', fontSize: 12 }}
          defaultValue={JSON.stringify(content, null, 2)}
          onBlur={(e) => {
            try {
              setValue(JSON.parse(e.target.value))
            } catch {
              alert('Invalid JSON')
            }
          }}
        />
      ) : (
        <>
          {sections.length > 1 && (
            <div className="cms-form__pills" role="tablist">
              {['all', ...sections].map((s) => (
                <button key={s} type="button" role="tab" aria-selected={tab === s} className={tab === s ? 'is-active' : ''} onClick={() => setTab(s)}>
                  {s === 'all' ? 'All sections' : humanize(s)}
                </button>
              ))}
            </div>
          )}
          {[...grouped.entries()].map(([section, items]) => (
            <section key={section} style={{ marginBottom: 28 }}>
              <h4 className="cms-form__section-title">{humanize(section)}</h4>
              {items.map((e) => (
                <Row key={e.key} entry={e} value={content[e.key]} onChange={(v) => set(e.key, v)} resolve={resolve} onPick={() => setPicking(e.key)} />
              ))}
            </section>
          ))}
        </>
      )}

      {picking && site && (
        <MediaLibrary
          siteId={site}
          onClose={() => setPicking(null)}
          onPick={(doc) => {
            const cur = (content[picking] ?? all.find((e) => e.key === picking)?.value) as ImageValue | undefined
            set(picking, imageFromMedia(doc, cur))
            setPicking(null)
          }}
        />
      )}
    </div>
  )
}

function Row({
  entry,
  value,
  onChange,
  resolve,
  onPick,
}: {
  entry: DiscoveredEntry
  value?: ContentValue
  onChange: (v: ContentValue | null) => void
  resolve: (u?: string) => string
  onPick: () => void
}) {
  const v = (value ?? entry.value) as ContentValue
  const edited = !!value
  const typeLabel = { text: 'Text', richText: 'Formatted text', image: 'Image', link: 'Link / button', list: 'List' }[v.type]
  return (
    <div className="cms-row">
      <div className="cms-row__label">
        <b>{fieldLabel(entry)}</b>
        <small>
          {typeLabel} · {entry.key}
        </small>
        {edited && (
          <button type="button" className="cms-row__reset" onClick={() => onChange(null)} title="Go back to the original from the site's code">
            Reset to original
          </button>
        )}
      </div>
      <div>
        {v.type === 'text' && (
          <textarea className="cms-input" rows={Math.min(6, Math.ceil(v.value.length / 80) || 1)} value={v.value} onChange={(e) => onChange({ type: 'text', value: e.target.value })} />
        )}
        {v.type === 'richText' && <textarea className="cms-input" rows={4} value={v.value} onChange={(e) => onChange({ type: 'richText', value: e.target.value })} />}
        {v.type === 'link' && (
          <div style={{ display: 'grid', gap: 8 }}>
            <div className="cms-field-grid">
              <input className="cms-input" placeholder="Button text" value={v.label ?? ''} onChange={(e) => onChange({ ...v, label: e.target.value })} />
              <input className="cms-input" placeholder="https://… or /page" value={v.href} onChange={(e) => onChange({ ...v, href: e.target.value })} />
            </div>
            <label className="cms-check-label">
              <input type="checkbox" checked={!!v.newTab} onChange={(e) => onChange({ ...v, newTab: e.target.checked })} /> Open in a new tab
            </label>
          </div>
        )}
        {v.type === 'image' && (
          <div style={{ display: 'grid', gap: 8 }}>
            <div className="cms-image-field">
              {v.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolve(v.src)} alt="" />
              ) : (
                <span className="cms-image-field__empty" />
              )}
              <div className="cms-image-field__meta">
                <b>{decodeURIComponent(v.src.split('/').pop() || 'No image')}</b>
                <span className="cms-muted">{v.width && v.height ? `${v.width} × ${v.height}` : 'From the site'}</span>
              </div>
              <button type="button" className="cms-btn" onClick={onPick}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                </svg>
                Replace
              </button>
            </div>
            <input className="cms-input" placeholder="Alt text: describe the image for screen readers" value={v.alt ?? ''} onChange={(e) => onChange({ ...v, alt: e.target.value })} />
          </div>
        )}
      </div>
    </div>
  )
}
