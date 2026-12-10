'use client'
import {
  applyPatch,
  EDIT_PARAM,
  GLOBAL_PATH,
  isGlobalKey,
  isSiteMessage,
  sanitizeHtml,
  splitContent,
  type ContentMap,
  type ContentPatch,
  type ContentType,
  type ContentValue,
  type DiscoveredEntry,
  type EditorToSiteMessage,
  type ImageValue,
  type LinkValue,
} from '@cms/protocol'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../components/admin/icons'
import { Dropdown, InlinePrompt } from './Dropdown'
import { imageFromMedia, MediaLibrary, type MediaDoc } from './MediaLibrary'
import './styles.css'

export type SiteOption = { id: string | number; name: string; slug: string; previewUrl: string }
type PageDoc = { id: string | number; path: string; title?: string; content?: ContentMap; _status?: 'draft' | 'published' }
type Selection = { key: string; valueType: ContentType; value?: ContentValue; label?: string; parents?: { key: string; valueType: ContentType; label?: string }[] }
type Status = 'loading' | 'saved' | 'dirty' | 'saving' | 'error'

const DEVICES = { desktop: { w: 1440, label: 'Desktop' }, tablet: { w: 834, label: 'Tablet' }, mobile: { w: 390, label: 'Mobile' } } as const
type Device = keyof typeof DEVICES

async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: 'include', ...init, headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) } })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json?.errors?.[0]?.message ?? `Request failed (${res.status})`)
  return json as T
}

async function findPage(siteId: string | number, path: string): Promise<PageDoc | null> {
  const p = new URLSearchParams({
    'where[and][0][site][equals]': String(siteId),
    'where[and][1][path][equals]': path,
    draft: 'true',
    depth: '0',
    limit: '1',
  })
  const j = await api<{ docs: PageDoc[] }>(`/api/pages?${p}`)
  return j.docs[0] ?? null
}

async function writePage(siteId: string | number, path: string, doc: PageDoc | null, content: ContentMap, publish: boolean): Promise<PageDoc> {
  const q = `?draft=${publish ? 'false' : 'true'}&depth=0`
  const body: Record<string, unknown> = { content }
  if (publish) body._status = 'published'
  if (doc) return (await api<{ doc: PageDoc }>(`/api/pages/${doc.id}${q}`, { method: 'PATCH', body: JSON.stringify(body) })).doc
  return (
    await api<{ doc: PageDoc }>(`/api/pages${q}`, {
      method: 'POST',
      body: JSON.stringify({ ...body, site: siteId, path, _status: publish ? 'published' : 'draft' }),
    })
  ).doc
}

const humanize = (key: string) => key.split('.').slice(-1)[0].replace(/[-_]/g, ' ')

export function VisualEditorApp({ sites, initialSiteId, initialPath }: { sites: SiteOption[]; initialSiteId?: string; initialPath: string }) {
  const [siteId, setSiteId] = useState<string | number | undefined>(
    sites.find((s) => String(s.id) === initialSiteId || s.slug === initialSiteId)?.id ?? sites[0]?.id,
  )
  const site = sites.find((s) => String(s.id) === String(siteId))
  const siteOrigin = useMemo(() => {
    try {
      return site ? new URL(site.previewUrl).origin : ''
    } catch {
      return ''
    }
  }, [site])

  const [path, setPath] = useState(initialPath || '/')
  const [framePath, setFramePath] = useState(initialPath || '/')
  const [frameKey, setFrameKey] = useState(0)
  const [pages, setPages] = useState<PageDoc[]>([])
  const [content, setContentState] = useState<ContentMap>({})
  const [status, setStatus] = useState<Status>('loading')
  const [unpublished, setUnpublished] = useState(false)
  const [device, setDevice] = useState<Device>('desktop')
  const [selection, setSelection] = useState<Selection | null>(null)
  const [entries, setEntries] = useState<DiscoveredEntry[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [library, setLibrary] = useState<null | 'src' | 'mobileSrc'>(null)
  const [addingPage, setAddingPage] = useState(false)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const iframeRef = useRef<HTMLIFrameElement>(null)
  const contentRef = useRef<ContentMap>({})
  const savedRef = useRef('{}')
  const docsRef = useRef<{ page: PageDoc | null; global: PageDoc | null }>({ page: null, global: null })
  const loadedRef = useRef(false)
  const helloRef = useRef(false)
  const pathRef = useRef(path)
  const siteRef = useRef(siteId)
  const historyRef = useRef<{ past: ContentMap[]; future: ContentMap[]; lastKey?: string; lastAt: number }>({ past: [], future: [], lastAt: 0 })
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const saveChain = useRef<Promise<void>>(Promise.resolve())
  const registryHash = useRef('')

  pathRef.current = path
  siteRef.current = siteId

  const flash = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  const post = useCallback(
    (msg: EditorToSiteMessage) => {
      if (siteOrigin) iframeRef.current?.contentWindow?.postMessage(msg, siteOrigin)
    },
    [siteOrigin],
  )

  const syncHistoryFlags = () => {
    setCanUndo(historyRef.current.past.length > 0)
    setCanRedo(historyRef.current.future.length > 0)
  }

  // ---------------------------------------------------------------- persistence
  const saveNow = useCallback(() => {
    saveChain.current = saveChain.current.then(async () => {
      const sid = siteRef.current
      const p = pathRef.current
      const snapshot = JSON.stringify(contentRef.current)
      if (!sid) return
      if (snapshot === savedRef.current) {
        setStatus('saved')
        return
      }
      setStatus('saving')
      const next = splitContent(contentRef.current)
      const prev = splitContent(JSON.parse(savedRef.current))
      try {
        if (JSON.stringify(next.page) !== JSON.stringify(prev.page)) docsRef.current.page = await writePage(sid, p, docsRef.current.page, next.page, false)
        if (JSON.stringify(next.global) !== JSON.stringify(prev.global))
          docsRef.current.global = await writePage(sid, GLOBAL_PATH, docsRef.current.global, next.global, false)
        savedRef.current = snapshot
        setUnpublished(true)
        setStatus(JSON.stringify(contentRef.current) === snapshot ? 'saved' : 'dirty')
      } catch (err) {
        setStatus('error')
        flash(`Save failed: ${(err as Error).message}`)
      }
    })
    return saveChain.current
  }, [])

  const scheduleSave = useCallback(() => {
    setStatus('dirty')
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(saveNow, 700)
  }, [saveNow])

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current)
    await saveNow()
  }, [saveNow])

  /** Apply a change. `coalesce` merges rapid edits of the same field into one undo step. */
  const commit = useCallback(
    (patch: ContentPatch, opts: { fromFrame?: boolean; coalesce?: string } = {}) => {
      const h = historyRef.current
      const now = Date.now()
      if (!(opts.coalesce && h.lastKey === opts.coalesce && now - h.lastAt < 1200)) {
        h.past.push(contentRef.current)
        if (h.past.length > 200) h.past.shift()
      }
      h.lastKey = opts.coalesce
      h.lastAt = now
      h.future = []
      syncHistoryFlags()
      const next = applyPatch(contentRef.current, patch)
      contentRef.current = next
      setContentState(next)
      if (!opts.fromFrame) post({ source: 'cms-editor', type: 'patch', patch })
      scheduleSave()
    },
    [post, scheduleSave],
  )

  const replaceAll = useCallback(
    (next: ContentMap) => {
      contentRef.current = next
      setContentState(next)
      post({ source: 'cms-editor', type: 'content', content: next })
      scheduleSave()
    },
    [post, scheduleSave],
  )

  const undo = useCallback(() => {
    const h = historyRef.current
    const prev = h.past.pop()
    if (!prev) return
    h.future.push(contentRef.current)
    h.lastKey = undefined
    syncHistoryFlags()
    replaceAll(prev)
  }, [replaceAll])

  const redo = useCallback(() => {
    const h = historyRef.current
    const next = h.future.pop()
    if (!next) return
    h.past.push(contentRef.current)
    h.lastKey = undefined
    syncHistoryFlags()
    replaceAll(next)
  }, [replaceAll])

  // ---------------------------------------------------------------- loading
  const loadPages = useCallback(async (sid: string | number) => {
    const p = new URLSearchParams({ 'where[site][equals]': String(sid), limit: '300', depth: '0', draft: 'true', sort: 'path' })
    const j = await api<{ docs: PageDoc[] }>(`/api/pages?${p}`).catch(() => ({ docs: [] as PageDoc[] }))
    setPages(j.docs.filter((d) => d.path !== GLOBAL_PATH))
  }, [])

  useEffect(() => {
    if (siteId) loadPages(siteId)
  }, [siteId, loadPages])

  useEffect(() => {
    if (!siteId) return
    let cancelled = false
    loadedRef.current = false
    setStatus('loading')
    setSelection(null)
    ;(async () => {
      const [page, global] = await Promise.all([findPage(siteId, path), findPage(siteId, GLOBAL_PATH)])
      if (cancelled) return
      docsRef.current = { page, global }
      const merged: ContentMap = { ...(global?.content ?? {}), ...(page?.content ?? {}) }
      contentRef.current = merged
      savedRef.current = JSON.stringify(merged)
      historyRef.current = { past: [], future: [], lastAt: 0 }
      syncHistoryFlags()
      setContentState(merged)
      setUnpublished(page?._status === 'draft' || global?._status === 'draft')
      setStatus('saved')
      loadedRef.current = true
      if (helloRef.current) post({ source: 'cms-editor', type: 'init', content: merged })
      const url = new URL(window.location.href)
      url.searchParams.set('site', String(siteId))
      url.searchParams.set('path', path)
      window.history.replaceState(null, '', url)
    })().catch((err) => {
      setStatus('error')
      flash((err as Error).message)
    })
    return () => {
      cancelled = true
    }
  }, [siteId, path, post])

  const navigate = useCallback(
    async (nextPath: string) => {
      await flush()
      helloRef.current = false
      setEntries([])
      setPath(nextPath)
      setFramePath(nextPath)
      setFrameKey((k) => k + 1)
    },
    [flush],
  )

  // ---------------------------------------------------------------- auto-registration
  const registerEntries = useCallback((list: DiscoveredEntry[]) => {
    const sid = siteRef.current
    if (!sid) return
    const hash = JSON.stringify(list)
    if (hash === registryHash.current) return
    registryHash.current = hash
    const pageEntries = list.filter((e) => !isGlobalKey(e.key))
    const globalEntries = list.filter((e) => isGlobalKey(e.key))
    const send = (p: string, e: DiscoveredEntry[]) =>
      e.length && api('/api/registry', { method: 'POST', body: JSON.stringify({ site: sid, path: p, entries: e }) }).catch(() => {})
    send(pathRef.current, pageEntries)
    send(GLOBAL_PATH, globalEntries)
  }, [])

  // ---------------------------------------------------------------- messages from the site
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow || e.origin !== siteOrigin || !isSiteMessage(e.data)) return
      const msg = e.data
      switch (msg.type) {
        case 'hello':
          helloRef.current = true
          if (msg.path !== pathRef.current) setPath(msg.path)
          else if (loadedRef.current) post({ source: 'cms-editor', type: 'init', content: contentRef.current })
          break
        case 'discovered':
          setEntries(msg.entries)
          registerEntries(msg.entries)
          break
        case 'select':
          setSelection({ key: msg.key, valueType: msg.valueType, value: msg.value, label: msg.label, parents: msg.parents })
          break
        case 'change': {
          const keys = Object.keys(msg.patch)
          commit(msg.patch, { fromFrame: true, coalesce: keys.length === 1 ? keys[0] : undefined })
          break
        }
        case 'navigate':
          navigate(msg.path)
          break
        case 'history':
          if (msg.action === 'undo') undo()
          else redo()
          break
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [siteOrigin, post, commit, navigate, undo, redo, registerEntries])

  // keyboard shortcuts in the editor chrome
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input,textarea,[contenteditable="true"]')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
      } else if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        redo()
      } else if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault()
        flush()
      }
    }
    const onUnload = (e: BeforeUnloadEvent) => {
      if (JSON.stringify(contentRef.current) !== savedRef.current) {
        saveNow()
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('beforeunload', onUnload)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [undo, redo, flush, saveNow])

  // ---------------------------------------------------------------- publish
  const [publishing, setPublishing] = useState(false)
  const publish = async () => {
    if (!siteId) return
    setPublishing(true)
    try {
      await flush()
      const { page, global } = splitContent(contentRef.current)
      if (docsRef.current.page || Object.keys(page).length) docsRef.current.page = await writePage(siteId, path, docsRef.current.page, page, true)
      if (docsRef.current.global || Object.keys(global).length)
        docsRef.current.global = await writePage(siteId, GLOBAL_PATH, docsRef.current.global, global, true)
      setUnpublished(false)
      loadPages(siteId)
      flash('Published — the live site is updating')
    } catch (err) {
      flash(`Publish failed: ${(err as Error).message}`)
    } finally {
      setPublishing(false)
    }
  }

  // ---------------------------------------------------------------- stage scaling
  const stageRef = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState({ w: 1200, h: 800 })
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setStage({ w: entry.contentRect.width, h: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const frameW = DEVICES[device].w
  const scale = Math.min(1, (stage.w - 32) / frameW)
  const frameH = (stage.h - 24) / scale

  /** Site-relative asset paths (e.g. /assets/x.png) are previewed from the site's origin. */
  const resolveUrl = useCallback(
    (u?: string) => {
      if (!u) return ''
      try {
        return new URL(u, site?.previewUrl ?? window.location.origin).href
      } catch {
        return u
      }
    },
    [site],
  )

  const src = site ? `${site.previewUrl.replace(/\/$/, '')}${framePath}${framePath.includes('?') ? '&' : '?'}${EDIT_PARAM}=1` : ''

  // ---------------------------------------------------------------- selection helpers
  const entryByKey = useMemo(() => new Map(entries.map((e) => [e.key, e])), [entries])
  const valueOf = (key: string): ContentValue | undefined => content[key] ?? entryByKey.get(key)?.value ?? (selection?.key === key ? selection.value : undefined)
  const selected = selection ? valueOf(selection.key) : undefined

  const setSelected = (v: ContentValue, coalesce = true) => selection && commit({ [selection.key]: v }, { coalesce: coalesce ? selection.key : undefined })
  const resetSelected = () => {
    if (!selection) return
    commit({ [selection.key]: null })
    setFrameKey((k) => k + 1) // re-render the site so the in-code default shows again
    helloRef.current = false
  }

  const onPickMedia = (doc: MediaDoc) => {
    if (!selection || !library) return
    const cur = selected?.type === 'image' ? (selected as ImageValue) : undefined
    const next = imageFromMedia(doc, cur, library)
    commit({ [selection.key]: next })
    setLibrary(null)
  }

  if (!sites.length) {
    return (
      <div className="ve-empty">
        <h2>No sites yet</h2>
        <p>
          Create a site in <a href="/admin/collections/sites/create">Sites &amp; connections</a> with its preview URL, then come back.
        </p>
      </div>
    )
  }

  const statusText: Record<Status, string> = {
    loading: 'Loading…',
    saved: unpublished ? 'Draft saved · not published' : 'Published · up to date',
    dirty: 'Unsaved changes…',
    saving: 'Saving draft…',
    error: 'Save error',
  }

  return (
    <div className="ve">
      {/* ------------------------------------------------ top bar */}
      <header className="ve-top">
        <a className="ve-back" href="/admin" title="Back to dashboard" aria-label="Back to dashboard">
          <Icon name="back" size={18} />
        </a>
        <Dropdown
          label="Site"
          icon="globe"
          value={String(siteId)}
          options={sites.map((s) => ({ value: String(s.id), label: s.name }))}
          onChange={(v) => (flush(), setSiteId(v), setPath('/'), setFramePath('/'), setFrameKey((k) => k + 1))}
          width={200}
        />
        <Dropdown
          label="Pages"
          icon="pages"
          searchable
          value={path}
          options={[
            ...(!pages.some((p) => p.path === path) ? [{ value: path, label: path }] : []),
            ...pages.map((p) => ({
              value: p.path,
              label: p.path === GLOBAL_PATH ? 'Header & footer' : p.path,
              hint: p.title && p.title !== p.path ? p.title : undefined,
              badge: p._status === 'draft' ? 'Draft' : undefined,
            })),
          ].filter((o) => o.value !== GLOBAL_PATH)}
          onChange={navigate}
          footer={(close) =>
            addingPage ? (
              <InlinePrompt
                placeholder="/about"
                submitLabel="Open"
                onCancel={() => setAddingPage(false)}
                onSubmit={(p) => (setAddingPage(false), close(), navigate(p.startsWith('/') ? p : `/${p}`))}
              />
            ) : (
              <button type="button" className="ve-dd__action" onMouseDown={(e) => (e.preventDefault(), setAddingPage(true))}>
                <Icon name="plus" size={15} /> Open another page
              </button>
            )
          }
          width={220}
        />
        <div className="ve-devices" role="group" aria-label="Device">
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button key={d} className={d === device ? 'on' : ''} onClick={() => setDevice(d)} title={`${DEVICES[d].label} (${DEVICES[d].w}px)`}>
              <DeviceIcon d={d} />
            </button>
          ))}
        </div>
        <div className="ve-spacer" />
        <button className="ve-icon" onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          <Icon name="undo" size={18} />
        </button>
        <button className="ve-icon" onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z)">
          <Icon name="redo" size={18} />
        </button>
        <span className={`ve-status ve-status--${status}${unpublished && status === 'saved' ? ' ve-status--draft' : ''}`}>{statusText[status]}</span>
        <a className="ve-btn" href={site ? `${site.previewUrl.replace(/\/$/, '')}${path}` : '#'} target="_blank" rel="noreferrer">
          View live <Icon name="external" size={14} />
        </a>
        <button className="ve-btn ve-btn--primary" onClick={publish} disabled={publishing || status === 'loading' || (!unpublished && status === 'saved')}>
          {publishing ? 'Publishing…' : 'Publish'}
        </button>
      </header>

      {/* ------------------------------------------------ canvas */}
      <main className="ve-stage" ref={stageRef}>
        {src && (
          <div className="ve-frame-wrap" style={{ width: frameW * scale, height: frameH * scale }}>
            <iframe
              key={`${frameKey}-${String(siteId)}`}
              ref={iframeRef}
              src={src}
              title="Site preview"
              className="ve-frame"
              style={{ width: frameW, height: frameH, transform: `scale(${scale})` }}
            />
          </div>
        )}
        {toast && <div className="ve-toast">{toast}</div>}
      </main>

      {/* ------------------------------------------------ side panel */}
      <aside className="ve-panel">
        {selection && selected ? (
          <div className="ve-section">
            <div className="ve-panel-head">
              <button className="ve-link" onClick={() => (setSelection(null), post({ source: 'cms-editor', type: 'deselect' }))}>
                <Icon name="back" size={14} /> All content
              </button>
            </div>
            <h3 className="ve-title">{selection.label ?? humanize(selection.key)}</h3>
            <code className="ve-key">{selection.key}</code>
            {!!selection.parents?.length && (
              <div className="ve-parents">
                <span>Inside:</span>
                {selection.parents.map((pa) => (
                  <button key={pa.key} className="ve-chip" onClick={() => post({ source: 'cms-editor', type: 'focus', key: pa.key })} title={pa.key}>
                    {pa.valueType === 'link' ? 'Edit link' : pa.label ?? humanize(pa.key)} <Icon name="chevronRight" size={12} />
                  </button>
                ))}
              </div>
            )}
            <Editor value={selected} onChange={setSelected} openLibrary={setLibrary} resolveUrl={resolveUrl} />
            {content[selection.key] && (
              <button className="ve-link ve-danger" onClick={resetSelected}>
                Reset to original
              </button>
            )}
            {isGlobalKey(selection.key) && <p className="ve-hint">This is site-wide content — it changes on every page.</p>}
          </div>
        ) : (
          <Outline entries={entries} content={content} onFocus={(key) => post({ source: 'cms-editor', type: 'focus', key })} />
        )}
      </aside>

      {library && siteId && <MediaLibrary siteId={siteId} onClose={() => setLibrary(null)} onPick={onPickMedia} />}
    </div>
  )
}

// ==================================================================== panel editors
function Editor({
  value,
  onChange,
  openLibrary,
  resolveUrl,
}: {
  value: ContentValue
  onChange: (v: ContentValue, coalesce?: boolean) => void
  openLibrary: (t: 'src' | 'mobileSrc') => void
  resolveUrl: (u?: string) => string
}) {
  switch (value.type) {
    case 'text':
      return (
        <label className="ve-field">
          <span>Text</span>
          <textarea rows={Math.min(10, Math.max(2, Math.ceil(value.value.length / 34)))} value={value.value} onChange={(e) => onChange({ type: 'text', value: e.target.value })} />
          <small>Tip: you can also type directly on the page.</small>
        </label>
      )
    case 'richText':
      return <RichEditor value={value.value} onChange={(html) => onChange({ type: 'richText', value: html })} />
    case 'link':
      return <LinkEditor value={value} onChange={onChange} />
    case 'image':
      return (
        <div className="ve-image">
          <div className="ve-image-preview">{value.src ? <img src={resolveUrl(value.src)} alt="" /> : <span>No image</span>}</div>
          <button className="ve-btn ve-btn--primary ve-block" onClick={() => openLibrary('src')}>
            Replace image
          </button>
          <label className="ve-field">
            <span>Alt text (for accessibility & SEO)</span>
            <input value={value.alt ?? ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder="Describe the image" />
          </label>
          <label className="ve-field">
            <span>Image URL</span>
            <input value={value.src} onChange={(e) => onChange({ ...value, src: e.target.value, srcSet: undefined, mediaId: undefined })} />
          </label>
          <div className="ve-field">
            <span>Mobile image (optional)</span>
            {value.mobileSrc ? (
              <div className="ve-row">
                <img src={resolveUrl(value.mobileSrc)} alt="" className="ve-thumb" />
                <button className="ve-btn" onClick={() => openLibrary('mobileSrc')}>
                  Change
                </button>
                <button className="ve-link ve-danger" onClick={() => onChange({ ...value, mobileSrc: undefined, mobileMediaId: undefined }, false)}>
                  Remove
                </button>
              </div>
            ) : (
              <button className="ve-btn" onClick={() => openLibrary('mobileSrc')}>
                Set a different image for phones
              </button>
            )}
          </div>
        </div>
      )
    case 'list':
      return (
        <p className="ve-hint">
          This list has <b>{value.items.length}</b> items. Hover an item on the page to move, duplicate or remove it.
        </p>
      )
  }
}

function LinkEditor({ value, onChange }: { value: LinkValue; onChange: (v: ContentValue) => void }) {
  return (
    <>
      {value.label !== undefined && (
        <label className="ve-field">
          <span>Label</span>
          <input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        </label>
      )}
      <label className="ve-field">
        <span>Link to</span>
        <input value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} placeholder="/page, https://…, mailto:…" />
      </label>
      <label className="ve-check">
        <input type="checkbox" checked={!!value.newTab} onChange={(e) => onChange({ ...value, newTab: e.target.checked })} /> Open in a new tab
      </label>
    </>
  )
}

function RichEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value
  }, [value])
  const [linking, setLinking] = useState(false)
  const range = useRef<Range | null>(null)
  const saveRange = () => {
    const sel = window.getSelection()
    range.current = sel && sel.rangeCount && ref.current?.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null
  }
  const restoreRange = () => {
    ref.current?.focus()
    const sel = window.getSelection()
    if (range.current && sel) (sel.removeAllRanges(), sel.addRange(range.current))
  }
  const exec = (cmd: string, arg?: string) => {
    ref.current?.focus()
    document.execCommand(cmd, false, arg)
    if (ref.current) onChange(sanitizeHtml(ref.current.innerHTML))
  }
  return (
    <div className="ve-field">
      <span>Formatted text</span>
      <div className="ve-rt-bar" role="toolbar" aria-label="Formatting">
        {(
          [
            ['bold', 'bold', 'Bold'],
            ['italic', 'italic', 'Italic'],
            ['underline', 'underline', 'Underline'],
          ] as const
        ).map(([cmd, icon, title]) => (
          <button key={cmd} type="button" title={title} aria-label={title} onMouseDown={(e) => (e.preventDefault(), exec(cmd))}>
            <Icon name={icon} size={15} />
          </button>
        ))}
        <button type="button" title="Link" aria-label="Link" className={linking ? 'on' : ''} onMouseDown={(e) => (e.preventDefault(), saveRange(), setLinking(!linking))}>
          <Icon name="link" size={15} />
        </button>
        <button type="button" title="Clear formatting" aria-label="Clear formatting" onMouseDown={(e) => (e.preventDefault(), exec('removeFormat'), exec('unlink'))}>
          <Icon name="eraser" size={15} />
        </button>
      </div>
      {linking && (
        <InlinePrompt
          placeholder="https://… or /page"
          submitLabel="Add link"
          onCancel={() => setLinking(false)}
          onSubmit={(url) => {
            setLinking(false)
            restoreRange()
            exec('createLink', url)
          }}
        />
      )}
      <div ref={ref} className="ve-rt" contentEditable suppressContentEditableWarning onInput={(e) => onChange(sanitizeHtml((e.target as HTMLDivElement).innerHTML))} />
    </div>
  )
}

function Outline({ entries, content, onFocus }: { entries: DiscoveredEntry[]; content: ContentMap; onFocus: (key: string) => void }) {
  const [q, setQ] = useState('')
  const preview = (v?: ContentValue) => {
    if (!v) return ''
    switch (v.type) {
      case 'text':
        return v.value
      case 'richText':
        return v.value.replace(/<[^>]+>/g, '')
      case 'link':
        return `${v.label ?? ''} → ${v.href}`
      case 'image':
        return v.alt || v.src.split('/').pop() || ''
      case 'list':
        return `${v.items.length} items`
    }
  }
  const groups = new Map<string, DiscoveredEntry[]>()
  for (const e of entries) {
    const v = content[e.key] ?? e.value
    if (q && !`${e.key} ${preview(v)}`.toLowerCase().includes(q.toLowerCase())) continue
    const g = e.key.split('.').slice(0, 2).join(' › ')
    groups.set(g, [...(groups.get(g) ?? []), e])
  }
  const edited = Object.keys(content).length
  return (
    <div className="ve-section">
      <h3 className="ve-title">Page content</h3>
      <p className="ve-hint">
        Click anything on the page to edit it. {entries.length} editable elements · {edited} changed.
      </p>
      <input className="ve-search" placeholder="Search content…" value={q} onChange={(e) => setQ(e.target.value)} />
      {entries.length === 0 && <p className="ve-hint">Waiting for the site… make sure it uses the CMS SDK and allows being framed.</p>}
      {[...groups.entries()].map(([g, list]) => (
        <div key={g} className="ve-group">
          <div className="ve-group-title">{g}</div>
          {list.map((e) => {
            const v = content[e.key] ?? e.value
            return (
              <button key={e.key} className="ve-item" onClick={() => onFocus(e.key)}>
                <span className={`ve-badge ve-badge--${e.type}`}>{e.type === 'richText' ? 'rich' : e.type}</span>
                <span className="ve-item-text">{preview(v) || humanize(e.key)}</span>
                {content[e.key] && <span className="ve-dot" title="Changed" />}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function DeviceIcon({ d }: { d: Device }) {
  return <Icon name={d} size={18} />
}
