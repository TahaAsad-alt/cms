'use client'
import {
  applyPatch,
  GLOBAL_PATH,
  isGlobalKey,
  isSiteMessage,
  splitContent,
  type ContentMap,
  type ContentPatch,
  type ContentType,
  type ContentValue,
  type DiscoveredEntry,
  type EditorToSiteMessage,
  type OverlayStrings,
} from '@cms/protocol'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, findDraft, findPublished, getRegistry, postRegistry, writePage, type PageDoc, type Site } from '../api'

export type EditorStatus = 'loading' | 'saved' | 'dirty' | 'saving' | 'error' | 'offline'
export type Selection = { key: string; valueType: ContentType; value?: ContentValue; label?: string; fromFrame?: boolean }

/** JSON with sorted keys, so two maps with the same content compare equal. */
export const stable = (m: ContentMap) =>
  JSON.stringify(
    Object.keys(m)
      .sort()
      .map((k) => [k, m[k]]),
  )

const backupKey = (siteId: Site['id'], path: string) => `cms-app:unsaved:${siteId}:${path}`

/**
 * Everything the page editor screen needs: loads the page (and the site-wide header/footer content),
 * keeps a live connection to the website preview, saves changes as drafts while you type (with retries,
 * an on-device backup and offline support), undo/redo, publish, discard and restore.
 */
export function usePageEditor({
  site,
  path,
  onNavigate,
  onSaveError,
  overlayUi,
}: {
  site?: Site
  path: string
  onNavigate?: (path: string) => void
  onSaveError?: (msg: string) => void
  overlayUi?: OverlayStrings
}) {
  const siteId = site?.id
  const [content, setContentState] = useState<ContentMap>({})
  const [published, setPublished] = useState<ContentMap>({})
  const [entries, setEntries] = useState<DiscoveredEntry[]>([])
  const [discovered, setDiscovered] = useState(false)
  const [status, setStatus] = useState<EditorStatus>('loading')
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [conflict, setConflict] = useState(false)
  const [localBackup, setLocalBackup] = useState<ContentMap | null>(null)
  const [docs, setDocs] = useState<{ page: PageDoc | null; global: PageDoc | null }>({ page: null, global: null })
  const [loadError, setLoadError] = useState<string | null>(null)

  const contentRef = useRef<ContentMap>({})
  const savedRef = useRef('[]')
  const docsRef = useRef<{ page: PageDoc | null; global: PageDoc | null }>({ page: null, global: null })
  const historyRef = useRef<{ past: ContentMap[]; future: ContentMap[]; lastKey?: string; lastAt: number }>({ past: [], future: [], lastAt: 0 })
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const retryDelay = useRef(3000)
  const saveChain = useRef<Promise<void>>(Promise.resolve())
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const helloRef = useRef(false)
  const loadedRef = useRef(false)
  const registryHash = useRef('')
  const discoveredRef = useRef(false)
  const uiRef = useRef(overlayUi)
  uiRef.current = overlayUi
  const errRef = useRef(onSaveError)
  errRef.current = onSaveError
  const navRef = useRef(onNavigate)
  navRef.current = onNavigate

  const siteOrigin = useMemo(() => {
    try {
      return site ? new URL(site.previewUrl).origin : ''
    } catch {
      return ''
    }
  }, [site])

  const post = useCallback(
    (msg: EditorToSiteMessage) => {
      if (siteOrigin) iframeRef.current?.contentWindow?.postMessage(msg, siteOrigin)
    },
    [siteOrigin],
  )

  const syncFlags = () => {
    setCanUndo(historyRef.current.past.length > 0)
    setCanRedo(historyRef.current.future.length > 0)
  }

  // ---------------------------------------------------------------- saving
  const saveNow = useCallback((): Promise<void> => {
    saveChain.current = saveChain.current.then(async () => {
      if (!siteId) return
      clearTimeout(retryTimer.current)
      const snapshot = stable(contentRef.current)
      if (snapshot === savedRef.current) {
        setStatus('saved')
        return
      }
      if (!navigator.onLine) {
        setStatus('offline')
        return
      }
      setStatus('saving')
      const next = splitContent(contentRef.current)
      const prevMap = Object.fromEntries(JSON.parse(savedRef.current) as [string, ContentValue][])
      const prev = splitContent(prevMap)
      const sent = { ...contentRef.current }
      try {
        if (stable(next.page) !== stable(prev.page)) docsRef.current.page = await writePage(siteId, path, docsRef.current.page, next.page, false)
        if (stable(next.global) !== stable(prev.global)) docsRef.current.global = await writePage(siteId, GLOBAL_PATH, docsRef.current.global, next.global, false)
        savedRef.current = stable(sent)
        setDocs({ ...docsRef.current })
        retryDelay.current = 3000
        const done = stable(contentRef.current) === savedRef.current
        setStatus(done ? 'saved' : 'dirty')
        if (done) localStorage.removeItem(backupKey(siteId, path))
      } catch (err) {
        const e = err as ApiError
        if (e.status === 0) {
          setStatus('offline')
          return
        }
        setStatus('error')
        errRef.current?.(e.message)
        // keep trying with a growing pause (3s, 6s, 12s … up to a minute)
        retryTimer.current = setTimeout(() => saveNow(), retryDelay.current)
        retryDelay.current = Math.min(60000, retryDelay.current * 2)
      }
    })
    return saveChain.current
  }, [siteId, path])

  const scheduleSave = useCallback(() => {
    setStatus((s) => (s === 'offline' ? s : 'dirty'))
    if (siteId) localStorage.setItem(backupKey(siteId, path), JSON.stringify({ at: Date.now(), content: contentRef.current }))
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(saveNow, 800)
  }, [saveNow, siteId, path])

  const flush = useCallback(async () => {
    clearTimeout(saveTimer.current)
    await saveNow()
  }, [saveNow])

  // save as soon as the connection comes back
  useEffect(() => {
    const on = () => saveNow()
    window.addEventListener('online', on)
    return () => window.removeEventListener('online', on)
  }, [saveNow])

  // ---------------------------------------------------------------- changing content
  const setAll = useCallback(
    (next: ContentMap, notifyFrame = true) => {
      contentRef.current = next
      setContentState(next)
      if (notifyFrame) post({ source: 'cms-editor', type: 'content', content: next })
    },
    [post],
  )

  /** Apply a change. `coalesce` merges quick edits of the same field into one undo step. */
  const commit = useCallback(
    (patch: ContentPatch, opts: { fromFrame?: boolean; coalesce?: string } = {}) => {
      const h = historyRef.current
      const now = Date.now()
      if (!(opts.coalesce && h.lastKey === opts.coalesce && now - h.lastAt < 1500)) {
        h.past.push(contentRef.current)
        if (h.past.length > 200) h.past.shift()
      }
      h.lastKey = opts.coalesce
      h.lastAt = now
      h.future = []
      syncFlags()
      const next = applyPatch(contentRef.current, patch)
      contentRef.current = next
      setContentState(next)
      if (!opts.fromFrame) post({ source: 'cms-editor', type: 'patch', patch })
      scheduleSave()
    },
    [post, scheduleSave],
  )

  /** Replace everything in one undoable step (restore a version, discard changes). */
  const replaceAll = useCallback(
    (next: ContentMap) => {
      historyRef.current.past.push(contentRef.current)
      historyRef.current.future = []
      historyRef.current.lastKey = undefined
      syncFlags()
      setAll(next)
      scheduleSave()
    },
    [setAll, scheduleSave],
  )

  const undo = useCallback(() => {
    const h = historyRef.current
    const prev = h.past.pop()
    if (!prev) return
    h.future.push(contentRef.current)
    h.lastKey = undefined
    syncFlags()
    setAll(prev)
    scheduleSave()
  }, [setAll, scheduleSave])

  const redo = useCallback(() => {
    const h = historyRef.current
    const next = h.future.pop()
    if (!next) return
    h.past.push(contentRef.current)
    h.lastKey = undefined
    syncFlags()
    setAll(next)
    scheduleSave()
  }, [setAll, scheduleSave])

  // ---------------------------------------------------------------- loading
  const load = useCallback(
    async (opts: { keepHistory?: boolean } = {}) => {
      if (!siteId) return
      loadedRef.current = false
      setStatus('loading')
      setLoadError(null)
      try {
        const [page, global, regPage, regGlobal] = await Promise.all([
          findDraft(siteId, path),
          findDraft(siteId, GLOBAL_PATH),
          getRegistry(siteId, path),
          getRegistry(siteId, GLOBAL_PATH),
        ])
        const [pubPage, pubGlobal] = await Promise.all([page ? findPublished(page.id) : null, global ? findPublished(global.id) : null])
        docsRef.current = { page, global }
        setDocs({ page, global })
        const merged: ContentMap = { ...(global?.content ?? {}), ...(page?.content ?? {}) }
        setPublished({ ...(pubGlobal?.content ?? {}), ...(pubPage?.content ?? {}) })
        savedRef.current = stable(merged)
        if (!opts.keepHistory) historyRef.current = { past: [], future: [], lastAt: 0 }
        syncFlags()
        setAll(merged, false)
        if (!discoveredRef.current) setEntries([...regGlobal, ...regPage])
        setStatus('saved')
        setConflict(false)
        loadedRef.current = true
        if (helloRef.current) post({ source: 'cms-editor', type: 'init', content: merged, ui: uiRef.current })
        // unsaved changes left on this device (app closed while offline, crash…)
        const raw = localStorage.getItem(backupKey(siteId, path))
        if (raw) {
          const b = JSON.parse(raw) as { content: ContentMap }
          if (stable(b.content) !== stable(merged)) setLocalBackup(b.content)
          else localStorage.removeItem(backupKey(siteId, path))
        }
      } catch (err) {
        setLoadError((err as Error).message)
        setStatus('error')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [siteId, path, post, setAll],
  )

  useEffect(() => {
    helloRef.current = false
    discoveredRef.current = false
    setDiscovered(false)
    setEntries([])
    setSelection(null)
    setLocalBackup(null)
    load()
  }, [load])

  const keepBackup = useCallback(() => {
    if (!localBackup) return
    replaceAll(localBackup)
    setLocalBackup(null)
  }, [localBackup, replaceAll])

  const dropBackup = useCallback(() => {
    if (siteId) localStorage.removeItem(backupKey(siteId, path))
    setLocalBackup(null)
  }, [siteId, path])

  // ---------------------------------------------------------------- someone else editing?
  useEffect(() => {
    if (!siteId) return
    const check = async () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine || !loadedRef.current) return
      const [page, global] = await Promise.all([findDraft(siteId, path), findDraft(siteId, GLOBAL_PATH)]).catch(() => [undefined, undefined])
      if (page === undefined) return
      const changed = (a: PageDoc | null | undefined, b: PageDoc | null) => (a?.updatedAt ?? '') !== (b?.updatedAt ?? '')
      if (!changed(page, docsRef.current.page) && !changed(global, docsRef.current.global)) return
      // our own save may still be on its way back
      if (stable(contentRef.current) !== savedRef.current) setConflict(true)
      else load({ keepHistory: true })
    }
    const iv = setInterval(check, 45000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(iv)
      document.removeEventListener('visibilitychange', check)
    }
  }, [siteId, path, load])

  // ---------------------------------------------------------------- the website preview (iframe)
  const registerEntries = useCallback(
    (list: DiscoveredEntry[]) => {
      if (!siteId) return
      const hash = JSON.stringify(list)
      if (hash === registryHash.current) return
      registryHash.current = hash
      const pageEntries = list.filter((e) => !isGlobalKey(e.key))
      const globalEntries = list.filter((e) => isGlobalKey(e.key))
      if (pageEntries.length) postRegistry(siteId, path, pageEntries)
      if (globalEntries.length) postRegistry(siteId, GLOBAL_PATH, globalEntries)
    },
    [siteId, path],
  )

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow || e.origin !== siteOrigin || !isSiteMessage(e.data)) return
      const msg = e.data
      switch (msg.type) {
        case 'hello':
          helloRef.current = true
          if (loadedRef.current) post({ source: 'cms-editor', type: 'init', content: contentRef.current, ui: uiRef.current })
          break
        case 'discovered':
          setEntries(msg.entries)
          discoveredRef.current = true
          setDiscovered(true)
          registerEntries(msg.entries)
          break
        case 'select':
          setSelection({ key: msg.key, valueType: msg.valueType, value: msg.value, label: msg.label, fromFrame: true })
          break
        case 'change': {
          const keys = Object.keys(msg.patch)
          commit(msg.patch, { fromFrame: true, coalesce: keys.length === 1 ? keys[0] : undefined })
          break
        }
        case 'navigate':
          navRef.current?.(msg.path)
          break
        case 'history':
          if (msg.action === 'undo') undo()
          else redo()
          break
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [siteOrigin, post, commit, undo, redo, registerEntries])

  /** Reload the preview frame (e.g. after "use the original": the site re-renders its default). */
  const [frameKey, setFrameKey] = useState(0)
  const reloadFrame = useCallback(() => {
    helloRef.current = false
    setFrameKey((k) => k + 1)
  }, [])

  // ---------------------------------------------------------------- publish & discard
  const [publishing, setPublishing] = useState(false)
  const publish = useCallback(async () => {
    if (!siteId) return
    setPublishing(true)
    try {
      await flush()
      const { page, global } = splitContent(contentRef.current)
      const pub = splitContent(published)
      if (docsRef.current.page || Object.keys(page).length) {
        if (!docsRef.current.page || stable(page) !== stable(pub.page) || docsRef.current.page._status !== 'published')
          docsRef.current.page = await writePage(siteId, path, docsRef.current.page, page, true)
      }
      if (docsRef.current.global || Object.keys(global).length) {
        if (!docsRef.current.global || stable(global) !== stable(pub.global) || docsRef.current.global._status !== 'published')
          docsRef.current.global = await writePage(siteId, GLOBAL_PATH, docsRef.current.global, global, true)
      }
      setDocs({ ...docsRef.current })
      setPublished({ ...contentRef.current })
      savedRef.current = stable(contentRef.current)
      setStatus('saved')
    } finally {
      setPublishing(false)
    }
  }, [siteId, path, flush, published])

  const discard = useCallback(() => {
    replaceAll({ ...published })
    reloadFrame()
  }, [published, replaceAll, reloadFrame])

  const unpublished = useMemo(() => stable(content) !== stable(published), [content, published])

  // keyboard shortcuts on computers
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,[contenteditable="true"]')) return
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'z') (e.preventDefault(), e.shiftKey ? redo() : undo())
      else if (mod && e.key.toLowerCase() === 'y') (e.preventDefault(), redo())
      else if (mod && e.key.toLowerCase() === 's') (e.preventDefault(), flush())
    }
    const onHide = () => {
      if (stable(contentRef.current) !== savedRef.current) saveNow()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [undo, redo, flush, saveNow])

  return {
    siteOrigin,
    iframeRef,
    frameKey,
    reloadFrame,
    post,
    content,
    published,
    entries,
    discovered,
    status,
    unpublished,
    docs,
    loadError,
    canUndo,
    canRedo,
    undo,
    redo,
    commit,
    replaceAll,
    flush,
    publish,
    publishing,
    discard,
    reload: () => load(),
    selection,
    setSelection,
    conflict,
    localBackup,
    keepBackup,
    dropBackup,
  }
}

export type PageEditor = ReturnType<typeof usePageEditor>
