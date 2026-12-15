'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { listMedia, uploadMedia, type MediaDoc, type Site } from './api'
import { useApp } from './AppProvider'
import { altFromName, MAX_UPLOAD, optimiseImage } from './image'
import { Icon, SearchBox, Sheet, Spinner } from './ui'

/** Upload photos one after the other, shrinking big ones first. Reports progress in a toast-like line. */
export function useUploader(siteId?: Site['id']) {
  const { t, toast } = useApp()
  const [progress, setProgress] = useState<string | null>(null)

  const upload = useCallback(
    async (files: FileList | File[] | null): Promise<MediaDoc[]> => {
      const list = Array.from(files ?? [])
      if (!list.length || !siteId) return []
      const done: MediaDoc[] = []
      for (let i = 0; i < list.length; i++) {
        const file = list[i]
        if (!file.type.startsWith('image/') && !/\.(jpe?g|png|gif|webp|svg|heic|heif|avif)$/i.test(file.name)) {
          toast(t('p.notImage', { name: file.name }), 'error')
          continue
        }
        setProgress(list.length > 1 ? t('p.uploading', { i: i + 1, n: list.length }) : t('p.optimising'))
        try {
          const { blob, name } = await optimiseImage(file)
          if (blob.size > MAX_UPLOAD) {
            toast(t('p.tooBig'), 'error')
            continue
          }
          if (list.length === 1) setProgress(t('p.uploading', { i: 1, n: 1 }))
          done.push(await uploadMedia(blob, name, siteId, altFromName(file.name)))
        } catch (e) {
          toast(t('p.uploadFailed', { msg: (e as Error).message }), 'error')
        }
      }
      setProgress(null)
      if (done.length) toast(t('p.uploaded', { n: done.length }))
      return done
    },
    [siteId, t, toast],
  )

  return { upload, progress }
}

/** Hidden file inputs for "upload" and "take photo" (opens the camera straight away on phones). */
export function useFilePickers(onFiles: (f: FileList | null) => void) {
  const fileRef = useRef<HTMLInputElement>(null)
  const camRef = useRef<HTMLInputElement>(null)
  const inputs = (
    <>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
    </>
  )
  return { inputs, pickFiles: () => fileRef.current?.click(), takePhoto: () => camRef.current?.click() }
}

export const thumbOf = (d: MediaDoc) => d.sizes?.sm?.url || d.url

/** Choose a photo for an image on the page: your library, or a new upload / camera shot. */
export function PhotoPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (m: MediaDoc) => void }) {
  const { site, t } = useApp()
  const [docs, setDocs] = useState<MediaDoc[] | null>(null)
  const [q, setQ] = useState('')
  const { upload, progress } = useUploader(site?.id)
  const onFiles = async (f: FileList | null) => {
    const up = await upload(f)
    if (up.length === 1) onPick(up[0])
    else if (up.length) setDocs((d) => [...up, ...(d ?? [])])
  }
  const { inputs, pickFiles, takePhoto } = useFilePickers(onFiles)

  useEffect(() => {
    if (!open || !site) return
    let live = true
    setDocs(null)
    listMedia(site.id, q)
      .then((d) => live && setDocs(d))
      .catch(() => live && setDocs([]))
    return () => {
      live = false
    }
  }, [open, site, q])

  return (
    <Sheet open={open} onClose={onClose} title={t('p.choose')} tall>
      {inputs}
      <div className="picker-actions">
        <button className="btn btn--primary" onClick={takePhoto} disabled={!!progress}>
          <Icon name="camera" size={18} /> {t('p.camera')}
        </button>
        <button className="btn" onClick={pickFiles} disabled={!!progress}>
          <Icon name="upload" size={18} /> {t('p.upload')}
        </button>
      </div>
      {progress && <p className="progress-line">{progress}</p>}
      <SearchBox value={q} onChange={setQ} placeholder={t('p.search')} />
      {!docs ? (
        <Spinner />
      ) : docs.length === 0 ? (
        <p className="muted center">{q ? t('c.noResults', { q }) : t('p.empty')}</p>
      ) : (
        <div className="photo-grid">
          {docs.map((d) => (
            <button key={String(d.id)} className="photo-tile" onClick={() => onPick(d)} title={d.alt || d.filename}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={thumbOf(d)} alt={d.alt ?? ''} loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <p className="muted small">{t('p.optimiseNote')}</p>
    </Sheet>
  )
}
