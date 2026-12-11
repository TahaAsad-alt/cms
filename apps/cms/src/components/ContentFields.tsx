'use client'
/**
 * Form view for a page's content map: every key the site renders (auto-registered by the visual
 * editor) with its current or default value. Works without opening the site.
 * Layout: pill tabs per page section, label on the left, field on the right.
 * Editors see plain names only; admins also get the content keys and a raw JSON view.
 */
import type { ContentMap, ContentValue, DiscoveredEntry, ImageValue } from '@cms/protocol'
import { useAuth, useField, useFormFields } from '@payloadcms/ui'
import React, { useEffect, useMemo, useState } from 'react'
import { useT } from '../i18n/client'
import { humanizeSeg } from '../views/VisualEditor/ContentTree'
import { imageFromMedia, MediaLibrary } from '../views/VisualEditor/MediaLibrary'
import { RichEditor } from '../views/VisualEditor/RichEditor'
import '../views/VisualEditor/styles.css'

type Props = { path?: string; field?: { label?: string } }

/** "home.hero.title" -> section "home.hero"; "global.footer.links.x1.label" -> "global.footer" */
const sectionOf = (key: string) => key.split('.').slice(0, 2).join('.')

export function ContentFields(props: Props) {
  const t = useT()
  const { user } = useAuth<{ role?: string }>()
  const isAdmin = user?.role === 'admin'
  const { value, setValue } = useField<ContentMap>({ path: props.path ?? 'content' })
  const site = useFormFields(([f]) => f.site?.value) as string | number | undefined
  const pagePath = useFormFields(([f]) => f.path?.value) as string | undefined
  const [entries, setEntries] = useState<DiscoveredEntry[]>([])
  const [filter, setFilter] = useState('')
  const [tab, setTab] = useState<string>('all')
  const [raw, setRaw] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [names, setNames] = useState<Record<string, string>>({})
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
      .then((j) => {
        setPreviewUrl(j.previewUrl ?? '')
        setNames(Object.fromEntries(((j.sectionNames ?? []) as { key: string; name: string }[]).map((r) => [r.key, r.name])))
      })
      .catch(() => {})
  }, [site, pagePath])

  const resolve = (u?: string) => (!u ? '' : /^(https?:|data:|blob:)/.test(u) ? u : previewUrl ? previewUrl.replace(/\/$/, '') + (u.startsWith('/') ? u : '/' + u) : u)
  const sectionName = (s: string) => names[s] ?? humanizeSeg(s.split('.')[1] ?? s, t.lang)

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
        <h3>{t('form.title')}</h3>
        <span className="cms-muted" style={{ fontSize: 13 }}>
          {t('form.count', { c: editedCount, n: entries.length })}
        </span>
        <span style={{ flex: 1 }} />
        <input className="cms-input" style={{ width: 220 }} placeholder={t('form.search')} value={filter} onChange={(e) => setFilter(e.target.value)} />
        {isAdmin && (
          <button type="button" className="cms-btn" onClick={() => setRaw(!raw)}>
            {raw ? t('form.form') : t('form.json')}
          </button>
        )}
      </div>

      {all.length === 0 && <p className="cms-muted">{t('form.empty')}</p>}

      {raw && isAdmin ? (
        <textarea
          className="cms-input"
          style={{ minHeight: 400, fontFamily: 'ui-monospace, monospace', fontSize: 12 }}
          defaultValue={JSON.stringify(content, null, 2)}
          onBlur={(e) => {
            try {
              setValue(JSON.parse(e.target.value))
            } catch {
              alert(t('form.invalidJson'))
            }
          }}
        />
      ) : (
        <>
          {sections.length > 1 && (
            <div className="cms-form__pills" role="tablist">
              {['all', ...sections].map((s) => (
                <button key={s} type="button" role="tab" aria-selected={tab === s} className={tab === s ? 'is-active' : ''} onClick={() => setTab(s)}>
                  {s === 'all' ? t('form.allSections') : sectionName(s)}
                </button>
              ))}
            </div>
          )}
          {[...grouped.entries()].map(([section, items]) => (
            <section key={section} style={{ marginBottom: 28 }}>
              <h4 className="cms-form__section-title">{sectionName(section)}</h4>
              {items.map((e) => (
                <Row
                  key={e.key}
                  entry={e}
                  value={content[e.key]}
                  onChange={(v) => set(e.key, v)}
                  resolve={resolve}
                  onPick={() => setPicking(e.key)}
                  showKey={isAdmin}
                />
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

/** "home.champions.cards.genes.title" -> "Genes › Title" (the item and the field, without the section) */
function fieldLabel(e: DiscoveredEntry, lang: string) {
  if (e.label) return e.label
  const parts = e.key.split('.').slice(2)
  const field = humanizeSeg(parts.pop() ?? e.key, lang)
  // list items: show which item it is (cards.genes.title -> "Genes › Title")
  const item = parts.length >= 2 ? humanizeSeg(parts[parts.length - 1], lang) : ''
  return item ? `${item} › ${field}` : field
}

function Row({
  entry,
  value,
  onChange,
  resolve,
  onPick,
  showKey,
}: {
  entry: DiscoveredEntry
  value?: ContentValue
  onChange: (v: ContentValue | null) => void
  resolve: (u?: string) => string
  onPick: () => void
  showKey?: boolean
}) {
  const t = useT()
  const v = (value ?? entry.value) as ContentValue
  const edited = !!value
  return (
    <div className="cms-row">
      <div className="cms-row__label">
        <b>{fieldLabel(entry, t.lang)}</b>
        <small>
          {t(`type.${v.type}`)}
          {showKey ? ` · ${entry.key}` : ''}
        </small>
        {edited && (
          <button type="button" className="cms-row__reset" onClick={() => onChange(null)} title={t('form.resetTip')}>
            {t('form.reset')}
          </button>
        )}
      </div>
      <div>
        {v.type === 'text' && (
          <textarea className="cms-input" rows={Math.min(6, Math.ceil(v.value.length / 80) || 1)} value={v.value} onChange={(e) => onChange({ type: 'text', value: e.target.value })} />
        )}
        {v.type === 'richText' && <RichEditor label="" value={v.value} onChange={(html) => onChange({ type: 'richText', value: html })} />}
        {v.type === 'link' && (
          <div style={{ display: 'grid', gap: 8 }}>
            <div className="cms-field-grid">
              <input className="cms-input" placeholder={t('ve.linkLabel')} value={v.label ?? ''} onChange={(e) => onChange({ ...v, label: e.target.value })} />
              <input className="cms-input" placeholder={t('ve.linkToPlaceholder')} value={v.href} onChange={(e) => onChange({ ...v, href: e.target.value })} />
            </div>
            <label className="cms-check-label">
              <input type="checkbox" checked={!!v.newTab} onChange={(e) => onChange({ ...v, newTab: e.target.checked })} /> {t('ve.newTab')}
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
                <b>{decodeURIComponent(v.src.split('/').pop() || t('form.noImage'))}</b>
                <span className="cms-muted">{v.width && v.height ? `${v.width} × ${v.height}` : t('form.fromSite')}</span>
              </div>
              <button type="button" className="cms-btn" onClick={onPick}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                </svg>
                {t('form.replace')}
              </button>
            </div>
            <input className="cms-input" placeholder={`${t('ve.alt')}: ${t('ve.altPlaceholder')}`} value={v.alt ?? ''} onChange={(e) => onChange({ ...v, alt: e.target.value })} />
          </div>
        )}
      </div>
    </div>
  )
}
