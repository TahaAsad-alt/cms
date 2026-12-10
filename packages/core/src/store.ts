import { applyPatch, type ContentMap, type ContentPatch, type ContentValue } from '@cms/protocol'

export type Listener = (content: ContentMap) => void

export interface ContentStore {
  get(): ContentMap
  value<T extends ContentValue = ContentValue>(key: string): T | undefined
  set(content: ContentMap): void
  patch(patch: ContentPatch): void
  subscribe(fn: Listener): () => void
}

export function createStore(initial: ContentMap = {}): ContentStore {
  let content = initial
  const listeners = new Set<Listener>()
  const emit = () => listeners.forEach((l) => l(content))
  return {
    get: () => content,
    value: <T extends ContentValue>(key: string) => content[key] as T | undefined,
    set(next) {
      content = next
      emit()
    },
    patch(p) {
      content = applyPatch(content, p)
      emit()
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
  }
}
