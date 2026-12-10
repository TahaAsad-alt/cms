'use client'
import type { ImageValue } from '@cms/protocol'
import React, { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/admin/icons'

export type MediaDoc = {
  id: string | number
  url: string
  alt?: string | null
  filename?: string
  width?: number | null
  height?: number | null
  sizes?: Record<string, { url?: string | null; width?: number | null } | undefined>
}

/** Turn an uploaded media doc into an image content value (absolute URLs + responsive srcSet). */
export function imageFromMedia(doc: MediaDoc, cur: ImageValue | undefined, slot: 'src' | 'mobileSrc' = 'src'): ImageValue {
  const base: ImageValue = cur ?? { type: 'image', src: '' }
  const abs = (u?: string | null) => (!u ? '' : /^https?:/.test(u) ? u : `${window.location.origin}${u}`)
  if (slot === 'mobileSrc') return { ...base, mobileSrc: abs(doc.url), mobileMediaId: doc.id }
  const sizes = Object.values(doc.sizes ?? {}).filter((s) => s?.url && s.width) as { url: string; width: number }[]
  const srcSet = [...sizes.map((s) => `${abs(s.url)} ${s.width}w`), doc.width ? `${abs(doc.url)} ${doc.width}w` : ''].filter(Boolean).join(', ')
  return {
    ...base,
    type: 'image',
    src: abs(doc.url),
    mediaId: doc.id,
    width: doc.width ?? undefined,
    height: doc.height ?? undefined,
    srcSet: srcSet || undefined,
    alt: base.alt || doc.alt || '',
  }
}

export function MediaLibrary({ siteId, onPick, onClose }: { siteId: string | number; onPick: (m: MediaDoc) => void; onClose: () => void }) {
  const [docs, setDocs] = useState<MediaDoc[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [q, setQ] = useState('')
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    const p = new URLSearchParams({
      limit: '80',
      depth: '0',
      sort: '-createdAt',
      'where[or][0][site][equals]': String(siteId),
      'where[or][1][site][exists]': 'false',
    })
    if (q) p.set('where[and][0][filename][like]', q)
    const res = await fetch(`/api/media?${p}`, { credentials: 'include' })
    const j = await res.json().catch(() => ({ docs: [] }))
    setDocs(j.docs ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteId, q])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading(true)
    setError(null)
    let last: MediaDoc | null = null
    for (const file of Array.from(files)) {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('_payload', JSON.stringify({ alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), site: siteId }))
      const res = await fetch('/api/media', { method: 'POST', body: fd, credentials: 'include' })
      const j = await res.json().catch(() => ({}))
      if (!res.ok) setError(j?.errors?.[0]?.message ?? 'Upload failed')
      else last = j.doc
    }
    setUploading(false)
    if (files.length === 1 && last) onPick(last)
    else load()
  }

  return (
    <div className="ve-modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        className="ve-modal-box"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          upload(e.dataTransfer.files)
        }}
      >
        <div className="ve-modal-head">
          <h3>Media library</h3>
          <input className="ve-search" placeholder="Search by file name…" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="ve-btn ve-btn--primary" onClick={() => fileRef.current?.click()} disabled={uploading}>
            <Icon name="upload" size={15} /> {uploading ? 'Uploading…' : 'Upload'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => upload(e.target.files)} />
          <button className="ve-icon" onClick={onClose} title="Close" aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {error && <p className="ve-error">{error}</p>}
        <p className="ve-hint">Drop images here to upload, or pick one below.</p>
        <div className="ve-grid">
          {loading && <p className="ve-hint">Loading…</p>}
          {!loading && docs.length === 0 && <p className="ve-hint">No images yet — upload one.</p>}
          {docs.map((d) => (
            <button key={String(d.id)} className="ve-tile" onClick={() => onPick(d)} title={d.filename}>
              <img src={d.sizes?.sm?.url || d.url} alt={d.alt ?? ''} loading="lazy" />
              <span>{d.filename}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
