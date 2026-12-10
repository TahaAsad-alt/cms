'use client'
import { createStore, isEditMode, type ContentStore } from '@cms/core'
import type { ContentMap, ContentValue } from '@cms/protocol'
import React, { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'

type Ctx = { store: ContentStore; editing: boolean }
const CmsContext = createContext<Ctx | null>(null)

export type CmsProviderProps = {
  /** Published content fetched on the server (getCmsContent) */
  content?: ContentMap
  /** Restrict which CMS origin may drive the visual editor */
  editorOrigin?: string
  path?: string
  children: React.ReactNode
}

export function CmsProvider({ content = {}, editorOrigin, path, children }: CmsProviderProps) {
  const [store] = useState(() => createStore(content))
  const [editing, setEditing] = useState(false)
  const first = useRef(true)

  // keep in sync with fresh server content (after revalidation), unless editing a draft
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!editing) store.set(content)
  }, [content, editing, store])

  useEffect(() => {
    if (!isEditMode()) return
    setEditing(true)
    let stop: (() => void) | undefined
    let cancelled = false
    import('@cms/core/editor').then(({ startEditor }) => {
      if (!cancelled) stop = startEditor({ store, editorOrigin, path })
    })
    return () => {
      cancelled = true
      stop?.()
    }
  }, [store, editorOrigin, path])

  return <CmsContext.Provider value={{ store, editing }}>{children}</CmsContext.Provider>
}

function useCtx(): Ctx {
  const ctx = useContext(CmsContext)
  if (!ctx) throw new Error('CMS components must be rendered inside <CmsProvider>')
  return ctx
}

/** Whole content map (re-renders on any change). */
export function useCmsContent(): ContentMap {
  const { store } = useCtx()
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

/** A single value by key (re-renders only when that value changes). */
export function useCmsValue<T extends ContentValue = ContentValue>(key: string): T | undefined {
  const { store } = useCtx()
  const get = () => store.value<T>(key)
  return useSyncExternalStore(store.subscribe, get, get)
}

export function useCmsEditing(): boolean {
  return useCtx().editing
}
