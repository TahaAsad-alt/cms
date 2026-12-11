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
  type OverlayStrings,
} from '@cms/protocol'
import { useAuth } from '@payloadcms/ui'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { pageName } from '../../lib/pageName'
import { useT } from '../../i18n/client'
import { Icon } from '../../components/admin/icons'
import { ContentTree, describeKey, fieldWords, humanizeSeg } from './ContentTree'
import { Dropdown, InlinePrompt } from './Dropdown'
import { RichEditor } from './RichEditor'
import { imageFromMedia, MediaLibrary, type MediaDoc } from './MediaLibrary'
import './styles.css'

export type SiteOption = { id: string | number; name: string; slug: string; previewUrl: string; sectionNames?: Record<string, string> }
type PageDoc = { id: string | number; path: string; title?: string; content?: ContentMap; _status?: 'draft' | 'published' }
type Selection = { key: string; valueType: ContentType; value?: ContentValue; label?: string; parents?: { key: string; valueType: ContentType; label?: string }[] }
type Status = 'loading' | 'saved' | 'dirty' | 'saving' | 'error'

const DEVICES = { desktop: { w: 1440 }, tablet: { w: 834 }, mobile: { w: 390 } } as const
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


export function VisualEditorApp({ sites, initialSiteId, initialPath }: { sites: SiteOption[]; initialSiteId?: string; initialPath: string }) {
  const t = useT()
  const { user } = useAuth<{ role?: string }>()
  const isAdmin = user?.role === 'admin'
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

  // words the overlay shows on the page, in the editor's language
  const overlayUi = useMemo<OverlayStrings>(
    () => ({
      item: t('overlay.item'),
      moveUp: t('overlay.moveUp'),
      moveDown: t('overlay.moveDown'),
      duplicate: t('overlay.duplicate'),
      remove: t('common.remove'),
      types: { text: t('type.text'), richText: t('type.richText'), image: t('type.image'), link: t('type.link'), list: t('type.list') },
      fields: fieldWords(t.lang),
    }),
    [t],
  )
  const overlayUiRef = useRef(overlayUi)
  overlayUiRef.current = overlayUi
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
        flash(t('ve.saveFailed', { msg: (err as Error).message }))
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
      if (helloRef.current) post({ source: 'cms-editor', type: 'init', content: merged, ui: overlayUiRef.current })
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
          else if (loadedRef.current) post({ source: 'cms-editor', type: 'init', content: contentRef.current, ui: overlayUiRef.current })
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
      flash(t('ve.published'))
    } catch (err) {
      flash(t('ve.publishFailed', { msg: (err as Error).message }))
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
        <h2>{t('ve.noSites')}</h2>
        <p>{t('ve.noSitesHint')}</p>
      </div>
    )
  }

  const statusText: Record<Status, string> = {
    loading: t('ve.status.loading'),
    saved: unpublished ? t('ve.status.draft') : t('ve.status.live'),
    dirty: t('ve.status.dirty'),
    saving: t('ve.status.saving'),
    error: t('ve.status.error'),
  }

  return (
    <div className="ve">
      {/* ------------------------------------------------ top bar */}
      <header className="ve-top">
        <a className="ve-back" href="/admin" title={t('ve.back')} aria-label={t('ve.back')}>
          <Icon name="back" size={18} />
        </a>
        <Dropdown
          label={t('ve.site')}
          icon="globe"
          value={String(siteId)}
          options={sites.map((s) => ({ value: String(s.id), label: s.name }))}
          onChange={(v) => (flush(), setSiteId(v), setPath('/'), setFramePath('/'), setFrameKey((k) => k + 1))}
          width={200}
        />
        <Dropdown
          label={t('ve.page')}
          icon="pages"
          searchable
          value={path}
          options={[
            ...(!pages.some((p) => p.path === path) ? [{ value: path, label: pageName(path, t.lang), hint: path }] : []),
            ...pages.map((p) => ({
              value: p.path,
              label: p.title && p.title !== p.path ? p.title : pageName(p.path, t.lang),
              hint: p.path,
              badge: p._status === 'draft' ? t('ve.draftBadge') : undefined,
            })),
          ].filter((o) => o.value !== GLOBAL_PATH)}
          onChange={navigate}
          footer={(close) =>
            addingPage ? (
              <InlinePrompt
                placeholder={t('ve.otherPagePlaceholder')}
                submitLabel={t('common.open')}
                onCancel={() => setAddingPage(false)}
                onSubmit={(p) => (setAddingPage(false), close(), navigate(p.startsWith('/') ? p : `/${p}`))}
              />
            ) : (
              <button type="button" className="ve-dd__action" onMouseDown={(e) => (e.preventDefault(), setAddingPage(true))}>
                <Icon name="plus" size={15} /> {t('ve.otherPage')}
              </button>
            )
          }
          width={220}
        />
        <div className="ve-devices" role="group" aria-label={t('ve.devices')}>
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button key={d} className={d === device ? 'on' : ''} onClick={() => setDevice(d)} title={t(`ve.${d}`)} aria-label={t(`ve.${d}`)}>
              <DeviceIcon d={d} />
            </button>
          ))}
        </div>
        <div className="ve-spacer" />
        <button className="ve-icon" onClick={undo} disabled={!canUndo} title={t('ve.undo')} aria-label={t('ve.undo')}>
          <Icon name="undo" size={18} />
        </button>
        <button className="ve-icon" onClick={redo} disabled={!canRedo} title={t('ve.redo')} aria-label={t('ve.redo')}>
          <Icon name="redo" size={18} />
        </button>
        <span className={`ve-status ve-status--${status}${unpublished && status === 'saved' ? ' ve-status--draft' : ''}`}>{statusText[status]}</span>
        <a className="ve-btn" href={site ? `${site.previewUrl.replace(/\/$/, '')}${path}` : '#'} target="_blank" rel="noreferrer">
          {t('ve.viewLive')} <Icon name="external" size={14} />
        </a>
        <button className="ve-btn ve-btn--primary" onClick={publish} disabled={publishing || status === 'loading' || (!unpublished && status === 'saved')}>
          {publishing ? t('ve.publishing') : t('ve.publish')}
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
              title={t('ve.preview')}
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
                <Icon name="back" size={14} /> {t('ve.allContent')}
              </button>
            </div>
            <nav className="ct-crumbs" aria-label={t('ve.where')}>
              <span className="ct-crumb-scope">{isGlobalKey(selection.key) ? t('ve.siteWide') : t('ve.thisPage')}</span>
              {describeKey(selection.key, entries, content, site?.sectionNames, t.lang)
                .slice(0, -1)
                .map((c, i) => (
                  <React.Fragment key={i}>
                    <Icon name="chevronRight" size={11} />
                    <span>{c}</span>
                  </React.Fragment>
                ))}
            </nav>
            <h3 className="ve-title">{selection.label ?? humanizeSeg(selection.key.split('.').pop() ?? '', t.lang)}</h3>
            {isAdmin && <code className="ve-key">{selection.key}</code>}
            {!!selection.parents?.length && (
              <div className="ve-parents">
                <span>{t('ve.partOf')}</span>
                {selection.parents.map((pa) => (
                  <button key={pa.key} className="ve-chip" onClick={() => post({ source: 'cms-editor', type: 'focus', key: pa.key })} title={isAdmin ? pa.key : undefined}>
                    {pa.valueType === 'link' ? t('ve.editLink') : pa.label ?? humanizeSeg(pa.key.split('.').pop() ?? '', t.lang)} <Icon name="chevronRight" size={12} />
                  </button>
                ))}
              </div>
            )}
            <Editor value={selected} onChange={setSelected} openLibrary={setLibrary} resolveUrl={resolveUrl} advanced={isAdmin} />
            {content[selection.key] && (
              <button className="ve-link ve-danger" onClick={resetSelected}>
                {t('ve.reset')}
              </button>
            )}
            {isGlobalKey(selection.key) && <p className="ve-hint">{t('ve.siteWideHint')}</p>}
          </div>
        ) : (
          <ContentTree entries={entries} content={content} names={site?.sectionNames} onFocus={(key) => post({ source: 'cms-editor', type: 'focus', key })} />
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
  advanced,
}: {
  value: ContentValue
  onChange: (v: ContentValue, coalesce?: boolean) => void
  openLibrary: (t: 'src' | 'mobileSrc') => void
  resolveUrl: (u?: string) => string
  /** admins also see technical fields (the raw image address) */
  advanced?: boolean
}) {
  const t = useT()
  switch (value.type) {
    case 'text':
      return (
        <label className="ve-field">
          <span>{t('ve.text')}</span>
          <textarea rows={Math.min(10, Math.max(2, Math.ceil(value.value.length / 34)))} value={value.value} onChange={(e) => onChange({ type: 'text', value: e.target.value })} />
          <small>{t('ve.textTip')}</small>
        </label>
      )
    case 'richText':
      return <RichEditor value={value.value} onChange={(html) => onChange({ type: 'richText', value: html })} />
    case 'link':
      return <LinkEditor value={value} onChange={onChange} />
    case 'image':
      return (
        <div className="ve-image">
          <div className="ve-image-preview">{value.src ? <img src={resolveUrl(value.src)} alt="" /> : <span>{t('ve.noImage')}</span>}</div>
          <button className="ve-btn ve-btn--primary ve-block" onClick={() => openLibrary('src')}>
            {t('ve.replaceImage')}
          </button>
          <label className="ve-field">
            <span>{t('ve.alt')}</span>
            <input value={value.alt ?? ''} onChange={(e) => onChange({ ...value, alt: e.target.value })} placeholder={t('ve.altPlaceholder')} />
            <small>{t('ve.altHint')}</small>
          </label>
          {advanced && (
            <label className="ve-field">
              <span>{t('ve.imageUrl')}</span>
              <input value={value.src} onChange={(e) => onChange({ ...value, src: e.target.value, srcSet: undefined, mediaId: undefined })} />
            </label>
          )}
          <div className="ve-field">
            <span>{t('ve.mobileImage')}</span>
            {value.mobileSrc ? (
              <div className="ve-row">
                <img src={resolveUrl(value.mobileSrc)} alt="" className="ve-thumb" />
                <button className="ve-btn" onClick={() => openLibrary('mobileSrc')}>
                  {t('common.change')}
                </button>
                <button className="ve-link ve-danger" onClick={() => onChange({ ...value, mobileSrc: undefined, mobileMediaId: undefined }, false)}>
                  {t('common.remove')}
                </button>
              </div>
            ) : (
              <button className="ve-btn" onClick={() => openLibrary('mobileSrc')}>
                {t('ve.setMobile')}
              </button>
            )}
          </div>
        </div>
      )
    case 'list':
      return (
        <p className="ve-hint">{t('ve.listInfo', { n: value.items.length })}</p>
      )
  }
}

function LinkEditor({ value, onChange }: { value: LinkValue; onChange: (v: ContentValue) => void }) {
  const t = useT()
  return (
    <>
      {value.label !== undefined && (
        <label className="ve-field">
          <span>{t('ve.linkLabel')}</span>
          <input value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} />
        </label>
      )}
      <label className="ve-field">
        <span>{t('ve.linkTo')}</span>
        <input value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} placeholder={t('ve.linkToPlaceholder')} />
      </label>
      <label className="ve-check">
        <input type="checkbox" checked={!!value.newTab} onChange={(e) => onChange({ ...value, newTab: e.target.checked })} /> {t('ve.newTab')}
      </label>
    </>
  )
}

function DeviceIcon({ d }: { d: Device }) {
  return <Icon name={d} size={18} />
}
