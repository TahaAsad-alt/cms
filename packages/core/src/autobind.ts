import type { ContentMap } from '@cms/protocol'
import { fetchContent, isEditMode, type CmsConfig } from './client'
import { applyContent } from './dom'
import { createStore, type ContentStore } from './store'

export type AutoBindOptions = CmsConfig & {
  path?: string
  root?: ParentNode
  /** Pre-fetched content (skip the network request) */
  content?: ContentMap
  editorOrigin?: string
}

/**
 * Plain-HTML / any-framework integration: fills every [data-cms-key] element with CMS content
 * and, when framed by the CMS visual editor, turns on in-page editing.
 */
export async function autoBind(opts: AutoBindOptions): Promise<ContentStore> {
  const root = opts.root ?? document
  const path = opts.path ?? window.location.pathname
  const store = createStore({})
  let editingEl: Element | null = null
  store.subscribe((content) => {
    editingEl = document.querySelector('[data-cms-key][contenteditable]')
    applyContent(root, content, editingEl)
  })
  if (isEditMode()) {
    const { startEditor } = await import('./editor/overlay')
    startEditor({ store, path, editorOrigin: opts.editorOrigin })
  } else {
    store.set(opts.content ?? (await fetchContent(opts, path)))
  }
  document.documentElement.classList.add('cms-ready')
  return store
}
